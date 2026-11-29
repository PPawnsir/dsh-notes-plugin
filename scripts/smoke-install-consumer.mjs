// smoke-install-consumer.mjs —— task-mx1893wu-2 零审批真实安装冒烟（手动跑，不进 CI）
//
// 验收面（源卡断言清单 ②③④⑤ 的安装纵切实证）：
//   ① 真实发布 tarball：npm pack（files 携带 vendor/node_modules 纯 wasm 工件，实测含 32 工件）。
//   ② 全新临时消费者根执行真实 `pnpm add <tarball>`：不写 pnpm-workspace.yaml、不传任何 allowBuilds/审批参数；
//      硬断安装成功（exit 0）+ 输出零「Ignored build scripts / approve-builds / pending build」待审批标记。
//      peer 语义：react 与 @deepseek-ai/dsh 由 DSH 宿主自带（真实 profile 内两者恒在场），发布包已按
//      peerDependenciesMeta optional 声明——包管理器不再把宿主栈整个拉进独立消费者（pnpm auto-install-peers
//      默认开，会把 @deepseek-ai/dsh 的 koffi/node-pty 等原生构建面拖进来，那是宿主自身的审批面，不属于插件）。
//   ③ 消费者依赖树零 .node 文件、零 @img 目录、零 onnxruntime-node/sharp 包（含 .pnpm 深层）；
//      安装目录零 dependencies/overrides、vendor/manifest.json 在位、无 stubs 残留。
//   ④ 从 pnpm 实际安装后的插件目录运行真实语义 embedding：dim=512、L2≈1、零原生模块加载、进程自然退出 exit 0
//      （模型走既有懒加载/缓存/镜像链——本冒烟不自动开启语义检索，仅直接调 _vectorBgeEmbed 复用缓存）。
//   ⑤ 对照实证（README「npm 旧包体 vs vendor 新包体」数据源）：另起全新消费者 `pnpm add dsh-notes-plugin@<已发布版>`
//      ——断旧包体安装确实被构建脚本审批阻断（ERR_PNPM_IGNORED_BUILDS：onnxruntime-node/sharp/protobufjs）
//      且树内出现 onnxruntime-node/sharp/@img/.node，记录两侧 tarball/安装树体积对比。
//
// 运行：node scripts/smoke-install-consumer.mjs
// 环境变量：DSH_SMOKE_INSTALL_DIR 覆盖临时根（缺省 os.tmpdir）；DSH_SMOKE_CACHE_DIR 覆盖模型缓存
//   DSH_SMOKE_CACHE_DIR 覆盖模型缓存（缺省 ~/.dsh/notes/models——与生产同缓存，冷机首跑会走镜像链下载）；
//   DSH_SMOKE_OLD_SPEC 覆盖对照旧包版本（缺省 npm 已发布 dsh-notes-plugin@0.6.9）。
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { homedir, tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'

const SRC_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const RELEASE_PKG = join(SRC_ROOT, 'packages', 'dsh-notes-plugin')
const BASE_DIR = process.env.DSH_SMOKE_INSTALL_DIR || tmpdir()
const CACHE_DIR = process.env.DSH_SMOKE_CACHE_DIR || join(homedir(), '.dsh', 'notes', 'models')
const OLD_SPEC = process.env.DSH_SMOKE_OLD_SPEC || 'dsh-notes-plugin@0.6.9'
const require = createRequire(import.meta.url)
const vendor = require('./vendor-embedder.cjs').assertVendorEmbedder()

// pnpm/npm 在 Windows 是 .cmd/.ps1 垫片 → shell:true；参数含空格/引号时手工包引号
function sh(command, args, cwd, timeoutMs) {
  const line = [command, ...args.map((a) => (/[\s"']/.test(a) ? '"' + a.replace(/"/g, '\\"') + '"' : a))].join(' ')
  const r = spawnSync(line, { cwd, shell: true, encoding: 'utf8', timeout: timeoutMs, maxBuffer: 1024 * 1024 * 64, env: process.env })
  return { code: r.status, out: String(r.stdout || ''), err: String(r.stderr || '') }
}
function tail(text, lines) {
  const all = String(text || '').split(/\r?\n/).filter((l) => l.trim())
  return all.slice(-(lines || 30)).join('\n')
}
const APPROVAL_MARKERS = [/Ignored build scripts/i, /approve-builds/i, /pending build/i, /allow-?build/i]
function approvalHits(text) {
  return APPROVAL_MARKERS.filter((m) => m.test(text)).map((m) => String(m))
}
function scanTree(root) {
  const found = { nodeFiles: [], imgDirs: [], ortNodeDirs: [], sharpDirs: [] }
  const walk = (dir) => {
    let entries
    try { entries = readdirSync(dir, { withFileTypes: true }) } catch (e) { return }
    for (const ent of entries) {
      const p = join(dir, ent.name)
      if (ent.isDirectory()) {
        if (ent.name === '@img') found.imgDirs.push(p)
        else if (ent.name === 'onnxruntime-node') found.ortNodeDirs.push(p)
        else if (ent.name === 'sharp') found.sharpDirs.push(p)
        walk(p)
      } else if (ent.isFile() && /\.node$/i.test(ent.name)) found.nodeFiles.push(p)
    }
  }
  walk(root)
  return found
}
function dirBytes(root) {
  let total = 0
  const walk = (dir) => {
    let entries
    try { entries = readdirSync(dir, { withFileTypes: true }) } catch (e) { return }
    for (const ent of entries) {
      const p = join(dir, ent.name)
      if (ent.isDirectory()) walk(p)
      else if (ent.isFile()) { try { total += statSync(p).size } catch (e) {} }
    }
  }
  walk(root)
  return total
}
const fmtMB = (bytes) => (bytes / 1048576).toFixed(1) + 'MB'
let failed = false
function fail(message) { failed = true; throw new Error('[install-smoke] FATAL: ' + message) }

let STAGE = '', CONSUMER = '', OLD_CONSUMER = ''
try {

mkdirSync(BASE_DIR, { recursive: true })
STAGE = mkdtempSync(join(BASE_DIR, 'dsh-notes-pack-'))
CONSUMER = mkdtempSync(join(BASE_DIR, 'dsh-notes-install-consumer-'))
OLD_CONSUMER = mkdtempSync(join(BASE_DIR, 'dsh-notes-install-old-'))
console.log('[install] 临时根=' + BASE_DIR + '  pnpm/node=' + sh('pnpm', ['--version'], SRC_ROOT, 30000).out.trim() + ' / ' + process.version)

// ---- 0. 发布包依赖面预检（安装前锁定：零运行时依赖 = 零审批的构造性来源）----
const pubPkg = JSON.parse(readFileSync(join(RELEASE_PKG, 'package.json'), 'utf8'))
if (pubPkg.dependencies && Object.keys(pubPkg.dependencies).length) fail('发布包仍有运行时 dependencies：' + JSON.stringify(pubPkg.dependencies))
if (pubPkg.overrides) fail('发布包仍有 overrides：' + JSON.stringify(pubPkg.overrides))
if (!pubPkg.files || pubPkg.files.indexOf('vendor') < 0) fail('发布包 files 未携带 vendor')
if (pubPkg.files && pubPkg.files.indexOf('stubs') >= 0) fail('发布包 files 仍含 stubs')
for (const peerName of ['react', '@deepseek-ai/dsh']) {
  if (!pubPkg.peerDependenciesMeta || !pubPkg.peerDependenciesMeta[peerName] || pubPkg.peerDependenciesMeta[peerName].optional !== true) {
    fail('发布包 peerDependenciesMeta 未按 optional 声明宿主 peer ' + peerName + '（防 pnpm auto-install-peers 拖入宿主原生栈；DSH 宿主恒自备）')
  }
}
console.log('[install] 发布包依赖面预检 OK：dependencies={}  overrides 无  files 含 vendor 无 stubs  peers optional')

// ---- 1. 真实 npm pack ----
const pack = sh('npm', ['pack', '--pack-destination', STAGE], RELEASE_PKG, 300000)
if (pack.code !== 0) fail('npm pack 失败（exit=' + pack.code + '）：\n' + tail(pack.out + pack.err))
const tgzName = String(pack.out || '').trim().split(/\r?\n/).filter(Boolean).pop()
const tarball = join(STAGE, tgzName || '')
if (!tgzName || !existsSync(tarball)) fail('npm pack 未产出 tarball（解析名=' + JSON.stringify(tgzName) + '）')
const tarballBytes = statSync(tarball).size
console.log('[install] 真实 tarball=' + tgzName + '  ' + tarballBytes + 'B（' + fmtMB(tarballBytes) + '）')

// ---- 2. 全新消费者真实 pnpm add（无 workspace yaml、无审批参数）----
writeFileSync(join(CONSUMER, 'package.json'), JSON.stringify({ name: 'dsh-notes-install-smoke', private: true, version: '0.0.0' }, null, 2) + '\n')
const tarballUrl = 'file:///' + tarball.replace(/\\/g, '/')
console.log('[install] pnpm add ' + tarballUrl + '（消费者=' + CONSUMER + '；不写 pnpm-workspace.yaml、不传 allowBuilds/审批参数）')
const add = sh('pnpm', ['add', tarballUrl], CONSUMER, 300000)
console.log('[install] pnpm add 输出尾部：\n' + tail(add.out + add.err, 14))
if (add.code !== 0) fail('pnpm add 失败（exit=' + add.code + '）——零审批安装红线被破')
const hits = approvalHits(add.out + add.err)
if (hits.length) fail('pnpm add 出现构建审批面标记（' + hits.join(', ') + '）——零 pendingBuilds/零 ignored-builds 红线被破')
if (existsSync(join(CONSUMER, 'pnpm-workspace.yaml'))) fail('消费者根出现 pnpm-workspace.yaml（本冒烟绝不写工作区文件；pnpm 仅在有 ignored builds 时才自动写 allowBuilds 模板）')
const consumerManifest = JSON.parse(readFileSync(join(CONSUMER, 'package.json'), 'utf8'))
if (!consumerManifest.dependencies || !consumerManifest.dependencies['dsh-notes-plugin']) fail('消费者 package.json 未记录 dsh-notes-plugin 依赖（真实 add 证据缺失）')

// ---- 3. 消费者树断言：零原生/零审批包 + 安装目录布局 ----
const NM = join(CONSUMER, 'node_modules')
const newTree = scanTree(NM)
if (newTree.nodeFiles.length || newTree.imgDirs.length || newTree.ortNodeDirs.length || newTree.sharpDirs.length) {
  fail('新包消费者树含原生/桩包：.node=' + newTree.nodeFiles.length + ' @img=' + newTree.imgDirs.length + ' onnxruntime-node=' + newTree.ortNodeDirs.length + ' sharp=' + newTree.sharpDirs.length)
}
const pnpmDirEntries = readdirSync(join(NM, '.pnpm')).filter((n) => n !== 'node_modules' && !/\.(yaml|json|txt)$/.test(n))
for (const entry of pnpmDirEntries) {
  if (!/^dsh-notes-plugin@/.test(entry)) fail('消费者 .pnpm 混入外部包（期望仅插件自身）：' + entry)
}
const INSTALLED = realpathSync(join(NM, 'dsh-notes-plugin'))
if (!existsSync(join(INSTALLED, 'vendor', 'manifest.json'))) fail('安装目录缺 vendor/manifest.json：' + INSTALLED)
if (existsSync(join(INSTALLED, 'stubs'))) fail('安装目录仍含 stubs 残留：' + INSTALLED)
const installedPkg = JSON.parse(readFileSync(join(INSTALLED, 'package.json'), 'utf8'))
if (installedPkg.dependencies && Object.keys(installedPkg.dependencies).length) fail('安装后包体仍有 dependencies：' + JSON.stringify(installedPkg.dependencies))
if (installedPkg.overrides) fail('安装后包体仍有 overrides')
const vendorFilesOnDisk = readdirSync(join(INSTALLED, 'vendor', 'node_modules'), { recursive: true }).length
const newTreeBytes = dirBytes(NM)
console.log('[install] 新包树全绿：.pnpm 仅插件自身（' + pnpmDirEntries.length + ' 条）  .node/@img/onnxruntime-node/sharp=0'
  + '  vendor 工件树在位  安装树=' + fmtMB(newTreeBytes) + '  安装目录=' + INSTALLED)

// ---- 4. 从实际安装目录运行真实语义 embedding（提取安装包 index.mjs 的 host-embedder 标记块）----
const CHILD = String.raw`
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const HOST_PKG_DIR = process.env.DSH_SMOKE_HOST_PKG_DIR
const BGE_MODEL_CACHE_DIR = process.env.DSH_SMOKE_CACHE_DIR
function fatal(message) { console.error('[smoke] FATAL: ' + message); process.exit(1) }
if (!HOST_PKG_DIR || !BGE_MODEL_CACHE_DIR) fatal('缺 HOST_PKG_DIR/CACHE_DIR')
const watchdog = setTimeout(() => { console.error('[smoke] FATAL: 看门狗超时'); process.exit(2) }, 600000)
const t0 = Date.now()
console.log('[smoke] pnpm 安装目录真实 embedding  node=' + process.version + ' ' + process.platform + '/' + process.arch)
console.log('[smoke] HOST_PKG_DIR=' + HOST_PKG_DIR)

// 执行 pnpm 实际安装下来的 index.mjs 里的 host-embedder 块（非仓库副本——消费布局证据）
const indexSource = readFileSync(join(HOST_PKG_DIR, 'index.mjs'), 'utf8').replace(/\r\n/g, '\n')
const begin = indexSource.indexOf('==== host-embedder BEGIN ====')
const end = indexSource.indexOf('==== host-embedder END ====')
if (begin < 0 || end <= begin) fatal('index.mjs 缺 host-embedder 标记块')
let block = indexSource.slice(indexSource.indexOf('\n', begin) + 1, end)
block = block.split('\n').map((line) => line.startsWith('    ') ? line.slice(4) : line).join('\n')
const factory = new Function('HOST_PKG_DIR', 'BGE_MODEL_CACHE_DIR',
  block + '\n;return { _vectorBgeEmbed, _bgeVendorUrl, BGE_MODEL_ID, VECTOR_EMBED_BATCH_MAX, BGE_MODEL_MIRRORS }')
const emb = factory(HOST_PKG_DIR, BGE_MODEL_CACHE_DIR)
const expectedVendor = pathToFileURL(join(HOST_PKG_DIR, 'vendor')).href + '/'
const transformerUrl = await emb._bgeVendorUrl('node_modules/@huggingface/transformers/dist/transformers.web.js')
const ortUrl = await emb._bgeVendorUrl('node_modules/onnxruntime-web/dist/ort.node.min.mjs')
if (!transformerUrl.startsWith(expectedVendor) || !ortUrl.startsWith(expectedVendor)) fatal('运行时 URL 逃逸包内 vendor')
console.log('[smoke] transformers=' + transformerUrl)
console.log('[smoke] ORT=' + ortUrl)
console.log('[smoke] 模型=' + emb.BGE_MODEL_ID + '  批上限=' + emb.VECTOR_EMBED_BATCH_MAX + '  镜像链=' + emb.BGE_MODEL_MIRRORS.map((m) => m.id).join('→'))

if (typeof globalThis.__DSH_NOTES_BGE_INFER__ === 'function') fatal('禁止假推理缝，本冒烟必须真实推理')
const t1 = Date.now()
const vectors = await emb._vectorBgeEmbed(['部署相关的约定'])
if (!Array.isArray(vectors) || vectors.length !== 1 || !Array.isArray(vectors[0])) fatal('嵌入返回形状非法')
const vector = vectors[0]
const dim = vector.length
const norm = Math.sqrt(vector.reduce((sum, x) => sum + x * x, 0))
if (dim !== 512) fatal('dim=' + dim + '（期望 512）')
if (!vector.every(Number.isFinite)) fatal('向量含非有限数')
if (Math.abs(norm - 1) > 0.01) fatal('L2 范数=' + norm + '（期望 ≈1）')
console.log('[smoke] 真实嵌入完成（含模型加载） ' + (Date.now() - t1) + 'ms  dim=' + dim + '  L2范数=' + norm.toFixed(6))
const t2 = Date.now()
const hot = await emb._vectorBgeEmbed(['语义检索在宿主进程内跑'])
if (!hot[0] || hot[0].length !== 512) fatal('热路径维度非法')
console.log('[smoke] 热嵌入 ' + (Date.now() - t2) + 'ms  dim=' + hot[0].length)

let native = []
try {
  native = (process.report.getReport().sharedObjects || []).filter((p) => /\.node$/i.test(p) || /onnxruntime|sharp/i.test(p))
} catch (e) { fatal('process.report 不可用，无法证明零原生：' + e.message) }
console.log('[smoke] 原生模块加载清单: ' + (native.length ? native.join(', ') : '（零）'))
if (native.length) fatal('原生模块加载非零')
console.log('[smoke] SMOKE OK  全程 ' + (Date.now() - t0) + 'ms——自然退出')
clearTimeout(watchdog)
// 刻意不写显式成功退出码：自然退出本身是 0xC0000005 崩溃回归闸的一部分（同 smoke-embed 先例）
`
const CHILD_PATH = join(CONSUMER, 'smoke-install-embed.mjs')
writeFileSync(CHILD_PATH, CHILD, 'utf8')
const embedRun = spawnSync(process.execPath, [CHILD_PATH], {
  cwd: CONSUMER,
  env: { ...process.env, DSH_SMOKE_HOST_PKG_DIR: INSTALLED, DSH_SMOKE_CACHE_DIR: CACHE_DIR },
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 600000,
})
const embedOut = String(embedRun.stdout || '') + String(embedRun.stderr || '')
console.log('[install] 安装目录 embedding 输出：\n' + embedOut.trim())
if (embedRun.status !== 0) fail('安装目录 embedding 非零退出（status=' + embedRun.status + '）')
for (const anchor of ['SMOKE OK', 'dim=512', '原生模块加载清单: （零）']) {
  if (embedOut.indexOf(anchor) < 0) fail('安装目录 embedding 输出缺标记：' + anchor)
}
if (!/L2范数=1\.0[0-9]{4}/.test(embedOut)) fail('安装目录 embedding 输出缺 L2≈1 证据')

// ---- 5. 对照实证：npm 已发布旧包体（依赖面在树 + 构建脚本审批阻断）----
writeFileSync(join(OLD_CONSUMER, 'package.json'), JSON.stringify({ name: 'dsh-notes-install-old-smoke', private: true, version: '0.0.0' }, null, 2) + '\n')
console.log('[install] 对照安装：pnpm add ' + OLD_SPEC + '（npm 已发布旧包体，消费者=' + OLD_CONSUMER + '）')
const oldAdd = sh('pnpm', ['add', OLD_SPEC], OLD_CONSUMER, 600000)
const oldCombined = oldAdd.out + oldAdd.err
console.log('[install] 旧包 pnpm add 输出尾部：\n' + tail(oldCombined, 14))
if (oldAdd.code === 0) fail('旧包对照安装意外成功——审批阻断证据面失效（pnpm 行为变化？需复核 README 对比口径）')
const oldHits = approvalHits(oldCombined)
if (!oldHits.length) fail('旧包对照未出现构建脚本审批提示（期望 Ignored build scripts / approve-builds）——对照证据面失效')
const oldTree = scanTree(join(OLD_CONSUMER, 'node_modules'))
const oldCounts = { onnxruntimeNode: oldTree.ortNodeDirs.length, sharp: oldTree.sharpDirs.length, img: oldTree.imgDirs.length, nodeFiles: oldTree.nodeFiles.length }
console.log('[install] 旧包对照证据：exit=' + oldAdd.code + ' 审批标记=' + oldHits.join(',') + '  树内 onnxruntime-node=' + oldCounts.onnxruntimeNode
  + ' sharp=' + oldCounts.sharp + ' @img=' + oldCounts.img + ' .node=' + oldCounts.nodeFiles)
if (!oldCounts.onnxruntimeNode || !oldCounts.sharp || !oldCounts.img || !oldCounts.nodeFiles) {
  fail('旧包对照树未同时出现 onnxruntime-node/sharp/@img/.node（实测=' + JSON.stringify(oldCounts) + '）——原生面证据不足')
}
const oldTreeBytes = dirBytes(join(OLD_CONSUMER, 'node_modules'))
// npm registry 元数据（同 spec 实时查询——README 对比口径的唯一数据源，禁手抄）
const view = sh('npm', ['view', OLD_SPEC, 'dist.unpackedSize', 'dist.fileCount', '--json'], OLD_CONSUMER, 120000)
let oldMeta = { unpackedSize: null, fileCount: null }
try {
  const raw = JSON.parse(String(view.out || '').trim())
  const meta = Array.isArray(raw) ? raw[0] : raw
  oldMeta = {
    unpackedSize: meta['dist.unpackedSize'] != null ? meta['dist.unpackedSize'] : (meta.unpackedSize != null ? meta.unpackedSize : null),
    fileCount: meta['dist.fileCount'] != null ? meta['dist.fileCount'] : (meta.fileCount != null ? meta.fileCount : null),
  }
} catch (e) { fail('npm view ' + OLD_SPEC + ' 元数据解析失败：' + tail(view.out + view.err, 5)) }
if (oldMeta.unpackedSize == null || oldMeta.fileCount == null) fail('npm view ' + OLD_SPEC + ' 元数据缺 unpackedSize/fileCount：' + tail(view.out + view.err, 5))
console.log('[install] 新旧包体实测对比：新 tarball ' + tarballBytes + 'B（' + fmtMB(tarballBytes) + '，含 vendor ' + vendor.files + ' 工件/' + vendor.bytes + 'B）'
  + ' vs npm 已发布 ' + OLD_SPEC + '（registry unpacked ' + oldMeta.unpackedSize + 'B/' + oldMeta.fileCount + ' 文件）')
console.log('[install] 新旧安装树实测对比：新=' + fmtMB(newTreeBytes) + '（仅插件自身，零审批） vs 旧=' + fmtMB(oldTreeBytes)
  + '（含 onnxruntime-node/sharp/@img/.node 原生树，安装被审批阻断 exit=' + oldAdd.code + '）')
console.log('[install] INSTALL SMOKE OK  真实 tarball + 零审批 pnpm add + 零原生树 + 安装目录真 embedding + 旧包对照取证')

rmSync(CONSUMER, { recursive: true, force: true })
rmSync(OLD_CONSUMER, { recursive: true, force: true })
rmSync(STAGE, { recursive: true, force: true })
} catch (e) {
  console.error(String(e && e.message || e))
  console.error('[install-smoke] FATAL: 失败——临时消费者/对照/打包目录保留供排查：\n  新包消费者=' + CONSUMER + '\n  旧包对照=' + OLD_CONSUMER + '\n  tarball=' + STAGE)
  process.exitCode = 1
}
if (!failed) console.log('[install-smoke] 临时目录已清理（成功路径）')

