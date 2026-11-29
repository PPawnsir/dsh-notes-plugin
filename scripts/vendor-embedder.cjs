// Vendor the exact pure-wasm embedder runtime selected by the repository lockfile.
// No network, package-manager execution, native addon, or consumer node_modules fallback.
'use strict'

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const ROOT = path.resolve(__dirname, '..')
const PACKAGE_ROOT = path.join(ROOT, 'packages', 'dsh-notes-plugin')
const VENDOR_DIR = path.join(PACKAGE_ROOT, 'vendor')
const MANIFEST_NAME = 'manifest.json'
const LOCK = JSON.parse(fs.readFileSync(path.join(ROOT, 'package-lock.json'), 'utf8'))

const MIT_LICENSE = `MIT License

Copyright (c) Microsoft Corporation. All rights reserved.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`

function posix(p) { return p.split(path.sep).join('/') }
function digest(buf) { return crypto.createHash('sha256').update(buf).digest('hex') }
function fail(message) { throw new Error('[vendor-embedder] ' + message) }
function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')) }

function packageInfo(name) {
  const sourceDir = path.join(ROOT, 'node_modules', ...name.split('/'))
  const packageJson = path.join(sourceDir, 'package.json')
  const lockKey = 'node_modules/' + name
  const locked = LOCK.packages && LOCK.packages[lockKey]
  if (!locked) fail('package-lock.json 缺 ' + lockKey)
  const actual = readJson(packageJson)
  if (actual.name !== name || actual.version !== locked.version) {
    fail(name + ' 实体/锁文件版本漂移：' + actual.version + ' vs ' + locked.version)
  }
  return { name, version: actual.version, license: actual.license, sourceDir, locked }
}

function buildPlan() {
  const infos = new Map()
  for (const name of ['@huggingface/transformers', 'onnxruntime-web', 'onnxruntime-common']) infos.set(name, packageInfo(name))
  const artifacts = []
  const addFile = (info, rel) => {
    const sourcePath = path.join(info.sourceDir, ...rel.split('/'))
    if (!fs.statSync(sourcePath).isFile()) fail('非文件工件：' + sourcePath)
    const data = fs.readFileSync(sourcePath)
    artifacts.push({
      path: posix(path.join('node_modules', info.name, ...rel.split('/'))),
      source: posix(path.relative(ROOT, sourcePath)), bytes: data.length, sha256: digest(data), data,
    })
  }
  addFile(infos.get('@huggingface/transformers'), 'package.json')
  addFile(infos.get('@huggingface/transformers'), 'LICENSE')
  addFile(infos.get('@huggingface/transformers'), 'dist/transformers.web.js')
  for (const rel of ['package.json', 'dist/ort.node.min.mjs', 'dist/ort-wasm-simd-threaded.mjs', 'dist/ort-wasm-simd-threaded.wasm']) {
    addFile(infos.get('onnxruntime-web'), rel)
  }
  const common = infos.get('onnxruntime-common')
  addFile(common, 'package.json')
  addFile(common, 'dist/esm/package.json')
  const commonEsm = fs.readdirSync(path.join(common.sourceDir, 'dist', 'esm'))
    .filter((name) => name.endsWith('.js')).sort()
  if (!commonEsm.includes('index.js')) fail('onnxruntime-common ESM 入口缺失')
  for (const name of commonEsm) addFile(common, 'dist/esm/' + name)
  // The published ORT packages declare MIT and carry Microsoft source headers but omit LICENSE.
  // Vendor the canonical MIT text locally so the release is self-contained and auditable.
  for (const name of ['onnxruntime-web', 'onnxruntime-common']) {
    const data = Buffer.from(MIT_LICENSE, 'utf8')
    artifacts.push({
      path: 'node_modules/' + name + '/LICENSE', source: null,
      provenance: 'package.json license=MIT + Microsoft source headers; canonical MIT text',
      bytes: data.length, sha256: digest(data), data,
    })
  }
  artifacts.sort((a, b) => a.path.localeCompare(b.path))
  const packages = Array.from(infos.values()).map((info) => ({
    name: info.name, version: info.version, license: info.license,
    source: 'package-lock.json#' + 'node_modules/' + info.name,
    resolved: info.locked.resolved || null, integrity: info.locked.integrity || null,
    licenseFile: 'node_modules/' + info.name + '/LICENSE',
  }))
  const manifest = {
    schemaVersion: 1,
    generatedBy: 'scripts/vendor-embedder.cjs',
    lockfile: 'package-lock.json',
    runtime: {
      transformers: 'node_modules/@huggingface/transformers/dist/transformers.web.js',
      ort: 'node_modules/onnxruntime-web/dist/ort.node.min.mjs',
      wasmDirectory: 'node_modules/onnxruntime-web/dist/',
      wasmModule: 'node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs',
      wasmBinary: 'node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm',
    },
    packages,
    fileCount: artifacts.length,
    totalBytes: artifacts.reduce((sum, item) => sum + item.bytes, 0),
    files: artifacts.map((item) => {
      const row = { path: item.path, source: item.source, bytes: item.bytes, sha256: item.sha256 }
      if (item.provenance) row.provenance = item.provenance
      return row
    }),
  }
  return { artifacts, manifest, manifestText: JSON.stringify(manifest, null, 2) + '\n' }
}

function listFiles(base, rel = '') {
  const dir = path.join(base, ...rel.split('/'))
  const out = []
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const child = rel ? rel + '/' + ent.name : ent.name
    if (ent.isDirectory()) {
      if (ent.name === '@img') fail('vendor 不得包含 @img：' + child)
      out.push(...listFiles(base, child))
    } else if (ent.isFile()) {
      if (/\.node$/i.test(ent.name)) fail('vendor 不得包含原生 .node：' + child)
      out.push(child)
    } else fail('vendor 只允许普通目录/文件：' + child)
  }
  return out.sort()
}

function summary(plan) {
  return {
    files: plan.manifest.fileCount,
    bytes: plan.manifest.totalBytes,
    physicalFiles: plan.manifest.fileCount + 1,
    physicalBytes: plan.manifest.totalBytes + Buffer.byteLength(plan.manifestText, 'utf8'),
    packages: plan.manifest.packages.map((p) => p.name + '@' + p.version),
  }
}

function assertVendorEmbedder() {
  const plan = buildPlan()
  const manifestPath = path.join(VENDOR_DIR, MANIFEST_NAME)
  if (!fs.existsSync(manifestPath)) fail('缺 vendor/manifest.json；请运行同步')
  const manifestText = fs.readFileSync(manifestPath, 'utf8')
  if (manifestText !== plan.manifestText) fail('manifest.json 与锁定来源/工件计划不一致')
  let actual
  try { actual = readJson(manifestPath) } catch (e) { fail('manifest.json 非法：' + e.message) }
  if (actual.schemaVersion !== 1 || actual.fileCount !== plan.artifacts.length) fail('manifest schema/fileCount 非法')
  const expectedFiles = plan.artifacts.map((item) => item.path).concat(MANIFEST_NAME).sort()
  const actualFiles = listFiles(VENDOR_DIR)
  if (JSON.stringify(actualFiles) !== JSON.stringify(expectedFiles)) {
    fail('vendor 文件集合漂移：缺/多文件（实际 ' + actualFiles.length + '，期望 ' + expectedFiles.length + '）')
  }
  for (const item of plan.artifacts) {
    const dest = path.join(VENDOR_DIR, ...item.path.split('/'))
    const data = fs.readFileSync(dest)
    if (data.length !== item.bytes || digest(data) !== item.sha256 || !data.equals(item.data)) {
      fail('SHA-256/字节校验失败：vendor/' + item.path)
    }
  }
  for (const key of ['transformers', 'ort', 'wasmModule', 'wasmBinary']) {
    if (!expectedFiles.includes(plan.manifest.runtime[key])) fail('runtime.' + key + ' 未指向已登记工件')
  }
  return summary(plan)
}

function syncVendorEmbedder() {
  const plan = buildPlan()
  const staging = VENDOR_DIR + '.tmp-' + process.pid
  if (VENDOR_DIR !== path.join(PACKAGE_ROOT, 'vendor') || path.dirname(staging) !== PACKAGE_ROOT) {
    fail('拒绝清理未审定路径：' + VENDOR_DIR)
  }
  fs.rmSync(staging, { recursive: true, force: true })
  fs.mkdirSync(staging, { recursive: true })
  try {
    for (const item of plan.artifacts) {
      const dest = path.join(staging, ...item.path.split('/'))
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.writeFileSync(dest, item.data)
    }
    fs.writeFileSync(path.join(staging, MANIFEST_NAME), plan.manifestText, 'utf8')
    fs.rmSync(VENDOR_DIR, { recursive: true, force: true })
    fs.renameSync(staging, VENDOR_DIR)
  } catch (e) {
    fs.rmSync(staging, { recursive: true, force: true })
    throw e
  }
  return assertVendorEmbedder()
}

module.exports = { syncVendorEmbedder, assertVendorEmbedder, VENDOR_DIR }

if (require.main === module) {
  try {
    const result = syncVendorEmbedder()
    console.log('[vendor-embedder] VENDOR OK  工件=' + result.files + '  实体文件(含清单)=' + result.physicalFiles
      + '  工件字节=' + result.bytes + '  实测总字节(含清单)=' + result.physicalBytes)
    console.log('[vendor-embedder] ' + result.packages.join('  '))
    console.log('[vendor-embedder] 输出=' + VENDOR_DIR)
  } catch (e) {
    console.error(e && e.stack || e)
    process.exitCode = 1
  }
}
