// Isolated consumer smoke for the vendored pure-wasm host embedder (task-mx1893wu-1).
// The fixture has no npm install and no consumer @huggingface/transformers/onnxruntime-* packages.
// Only the built index.mjs, package metadata and package-internal vendor tree are copied.
// Legacy notes: the old fixture deliberately said 故意不带 overrides, declared npm dependencies,
// installed native packages, checked 0.0.0-stub and required on-disk .node files. That pre-vendor fixture is retired.
import { cpSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { homedir, tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'

const SRC_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const RELEASE_PKG = join(SRC_ROOT, 'packages', 'dsh-notes-plugin')
const FIXTURE_BASE = process.env.DSH_SMOKE_CONSUMER_DIR || tmpdir()
const RUNS = Math.max(1, parseInt(process.env.DSH_SMOKE_RUNS || '5', 10) || 5)
const CACHE_DIR = process.env.DSH_SMOKE_CACHE_DIR || join(homedir(), '.dsh', 'notes', 'models')
const require = createRequire(import.meta.url)
const vendor = require('./vendor-embedder.cjs').assertVendorEmbedder()

mkdirSync(FIXTURE_BASE, { recursive: true })
const CONSUMER = mkdtempSync(join(FIXTURE_BASE, 'dsh-notes-embed-consumer-'))
const INSTALLED_PKG = join(CONSUMER, 'node_modules', 'dsh-notes-plugin')
mkdirSync(INSTALLED_PKG, { recursive: true })
copyFileSync(join(RELEASE_PKG, 'package.json'), join(INSTALLED_PKG, 'package.json'))
copyFileSync(join(RELEASE_PKG, 'index.mjs'), join(INSTALLED_PKG, 'index.mjs'))
cpSync(join(RELEASE_PKG, 'vendor'), join(INSTALLED_PKG, 'vendor'), { recursive: true })
writeFileSync(join(CONSUMER, 'package.json'), JSON.stringify({
  name: 'dsh-notes-embed-consumer-fixture', private: true, version: '0.0.0', type: 'module',
}, null, 2) + '\n')

for (const external of ['@huggingface', 'onnxruntime-web', 'onnxruntime-common', 'onnxruntime-node', 'sharp']) {
  if (existsSync(join(CONSUMER, 'node_modules', external))) throw new Error('[consumer] 外部依赖未隔离：' + external)
}
const nativeOffenders = []
function scanNative(dir) {
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, ent.name)
    if (ent.isDirectory()) { if (ent.name === '@img') nativeOffenders.push(p); else scanNative(p) }
    else if (/\.node$/i.test(ent.name)) nativeOffenders.push(p)
  }
}
scanNative(CONSUMER)
if (nativeOffenders.length) throw new Error('[consumer] 夹具含原生文件：' + nativeOffenders.join('; '))
console.log('[consumer] 隔离夹具=' + CONSUMER + '  跑数=' + RUNS + '  外部嵌入依赖=0  .node/@img=0')
console.log('[consumer] vendor 工件=' + vendor.files + '  实体文件(含清单)=' + vendor.physicalFiles + '  实测总字节=' + vendor.physicalBytes)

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
console.log('[smoke] vendor 消费者真实 embedding  node=' + process.version + ' ' + process.platform + '/' + process.arch)
console.log('[smoke] HOST_PKG_DIR=' + HOST_PKG_DIR)

// Execute the actual built release index.mjs embedder block, not a copied inference configuration.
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
// Deliberately no process.exit(0): a clean natural exit is part of the regression gate.
`

const CHILD_PATH = join(CONSUMER, 'smoke-embed.mjs')
writeFileSync(CHILD_PATH, CHILD, 'utf8')
let failed = 0
for (let run = 1; run <= RUNS; run++) {
  const started = Date.now()
  let code = 0
  let out = ''
  try {
    out = execFileSync(process.execPath, [CHILD_PATH], {
      cwd: CONSUMER,
      env: { ...process.env, DSH_SMOKE_HOST_PKG_DIR: INSTALLED_PKG, DSH_SMOKE_CACHE_DIR: CACHE_DIR },
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 600000,
    })
  } catch (e) {
    code = e.status == null ? 'signal:' + e.signal : e.status
    out = String(e.stdout || '') + String(e.stderr || '')
  }
  const okMark = out.includes('SMOKE OK')
  const zeroNative = out.includes('原生模块加载清单: （零）')
  const realVector = out.includes('dim=512') && /L2范数=1\.0[0-9]{4}/.test(out)
  const pass = code === 0 && okMark && zeroNative && realVector
  if (!pass) failed++
  console.log('[consumer] 跑 ' + run + '/' + RUNS + ': exit=' + code + ' SMOKE_OK=' + okMark
    + ' 零原生=' + zeroNative + ' 真实向量=' + realVector + '  ' + (Date.now() - started) + 'ms  → ' + (pass ? 'PASS' : 'FAIL'))
  const evidence = out.split('\n').filter((line) => line.includes('真实嵌入完成') || line.includes('原生模块加载清单'))
  for (const line of evidence) console.log('  ' + line)
  if (!pass) console.log('----- 输出尾部 -----\n' + out.split('\n').slice(-35).join('\n') + '\n--------------------')
}
if (failed) {
  console.error('[consumer] FATAL: ' + failed + '/' + RUNS + ' 跑失败；夹具保留供排查：' + CONSUMER)
  process.exitCode = 1
} else {
  rmSync(CONSUMER, { recursive: true, force: true })
  console.log('[consumer] CONSUMER OK  ' + RUNS + '/' + RUNS + ' 跑全绿（包内 vendor + 真实 embedding + 零原生 + 自然 exit 0）')
}
