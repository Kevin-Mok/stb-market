// Restore a local catalog using the pinned Ubuntu Real-ESRGAN release and ImageMagick with WebP support.
import assert from 'node:assert/strict'
import { refineBatch } from './refine-catalog-art.mjs'
import { sourcePixelSize } from './art-grid.mjs'
import { execFile } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { copyFile, mkdir, mkdtemp, readFile, rename, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(execFile)
const plain = process.argv.includes('--plain')
const log = (icon, message) => console.log((plain ? '' : icon + ' ') + message)
const args = process.argv.slice(2).filter(arg => arg !== '--plain')
const [cache, install = process.env.REALESRGAN_DIR] = args
if (!cache || !install) throw new Error('Usage: node scripts/upscale-catalog-art.mjs LOCAL_CACHE_DIRECTORY REAL_ESRGAN_DIRECTORY [--plain]')
const output = fileURLToPath(new URL('../public/art/hd/', import.meta.url))
const engine = resolve(install)
const model = 'realesrgan-x4plus-anime'
// Keep the catalog’s lossless delivery format for these catalog assets.
const losslessRenders = new Set([
  'goup-m/184/rainbow.webp', 'goup/astropo-rospo.webp', 'goup/pandanini-cloudini.webp', 'stb/la-superior-combinacion.webp',
])
const executable = join(engine, 'realesrgan-ncnn-vulkan')
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')

// Official release dated 2022-04-24, realesrgan-ncnn-vulkan-20220424-ubuntu.zip.
// Archive SHA-256 e5aa6eb131234b87c0c51f82b89390f5e3e642b7b70f2b9bbe95b6a285a40c96.
for (const [file, hash] of [
  ['realesrgan-ncnn-vulkan', '22c2296a39b40cc43ac92615c827ab6d4b60b7142e8cee59f718e3f8e2cdbda9'],
  ['models/' + model + '.bin', 'fe01c269cfd10cdef8e018ab66ebe750cf79c7af4d1f9c16c737e1295229bacc'],
  ['models/realesr-animevideov3-x4.bin', '548a36f9c3f4ab8da56cd3b13badf23968bee207b396dad14d04b830e5f2ab2d'],
  ['models/realesr-animevideov3-x4.param', '850a248e7c14c27e5bd8cf7265113a9441036a7db63963bb8aa5169d788a435e'],
  ['models/' + model + '.param', '2b8fb6e0ae4d2d85704ca08c119a2f5ea40add4f2ecd512eb7f4cd44b6127ed4'],
]) assert.equal(sha256(await readFile(join(engine, file))), hash, 'Unexpected Real-ESRGAN dependency: ' + file)

const receipt = JSON.parse(await readFile(join(cache, 'manifest.json'), 'utf8'))
const images = new Map()
for (const row of receipt.rows) {
  const { relativePath: path } = row
  assert.ok(/^(?:[a-z0-9_-]+\/)+[a-z0-9_-]+\.webp$/.test(path), 'Invalid relative artwork path')
  assert.ok(row.status === 'decoded' && row.width === row.height && row.width > 0 && row.width <= 1080, path)
  assert.match(row.sha256, /^[a-f0-9]{64}$/)
  if (images.has(path)) assert.equal(images.get(path).sha256, row.sha256, path)
  images.set(path, row)
}
assert.ok(images.size > 0 && images.size === receipt.summary.decodedPaths, 'Incomplete catalog receipt')

let converter = 'magick'
try { await run(converter, ['-version']) }
catch (error) { if (error.code !== 'ENOENT') throw error; converter = 'convert' }
const convert = args => run(converter, ['-limit', 'thread', '1', ...args])
const resize = ['-filter', 'Lanczos', '-resize', '1080x1080']

const infer = (input, restored, network) => run(executable, ['-i', input, '-o', restored,
  '-m', join(engine, 'models'), '-n', network, '-g', '0', '-s', '4', '-t', '128', '-j', '1:1:2', '-f', 'png'])

async function restoreBatch(rows, stage) {
  const input = join(stage, 'input'), restored = join(stage, 'restored')
  await mkdir(input)
  await mkdir(restored)
  const widths = [], keepOpacity = []
  for (const [index, row] of rows.entries()) {
    const source = resolve(cache, row.relativePath)
    assert.equal(sha256(await readFile(source)), row.sha256, 'Source changed: ' + row.relativePath)
    const {stdout:rgba} = await run(converter, [source, '-depth', '8', 'rgba:-'], {encoding:'buffer', maxBuffer:8 * 1024 * 1024})
    let visible = 0, translucent = 0
    for (let i = 3; i < rgba.length; i += 4) {
      if (rgba[i] <= 16) continue
      visible++
      if (rgba[i] < 240) translucent++
    }
    // Soft alpha describes the luminous body of ghosts and glows, not just their contour.
    keepOpacity.push(translucent > visible * 0.4)
    const width = row.width / sourcePixelSize(rgba, row.width)
    widths.push(width)
    const native = join(stage, index + '-native.png')
    await convert([source, '-filter', 'Box', '-resize', width + 'x' + width, native])
    if (!keepOpacity[index]) {
      await convert([native, '-alpha', 'extract', '-depth', '8', 'PNG24:' + join(input, index + '-alpha.png')])
    }
    // Extend nearby foreground colors under transparent edges before RGB-only inference.
    await convert([native, '-channel', 'RGBA', '-blur', '0x3', '+channel', '-alpha', 'off',
      native, '-compose', 'Over', '-composite', '-alpha', 'off', '-depth', '8', 'PNG24:' + join(input, index + '.png')])
  }
  await infer(input, restored, model)
  const intermediate = []
  for (const [index, row] of rows.entries()) {
    const file = index + '.png'
    const target = join(output, row.relativePath)
    const firstPass = join(stage, index + '-first.webp')
    const width = widths[index]
    const mask = keepOpacity[index] ? [resolve(cache, row.relativePath), '-alpha', 'extract', ...resize] : [
      join(input, index + '-alpha.png'), '-channel', 'R', '-separate', '+channel', ...resize,
      '(', join(restored, index + '-alpha.png'), '-colorspace', 'gray', ...resize, ')',
      '-define', 'compose:args=62,38', '-compose', 'Blend', '-composite', '-level', '1%,99%',
    ]
    // Use the restored high-frequency detail and anchor the broad shading to the original.
    await convert([join(input, file), '-write', 'mpr:source', '+delete',
      join(restored, file), '-write', 'mpr:detail', '+delete',
      'mpr:source', ...resize, '(', 'mpr:detail', ...resize, ')',
      '-define', 'compose:args=82,18', '-compose', 'Blend', '-composite',
      '(', '(', 'mpr:source', '-blur', '0x1.2', ')',
      '(', 'mpr:detail', '-filter', 'Lanczos', '-resize', width + 'x' + width, '-blur', '0x1.2', ')',
      '-define', 'compose:args=0,-0.55,0.55,0.5', '-compose', 'Mathematics', '-composite', ...resize, ')',
      '-define', 'compose:args=0,1,1,-0.5', '-compose', 'Mathematics', '-composite',
      '(', ...mask, ')', '-compose', 'CopyOpacity', '-composite',
      '-strip', '-quality', '92', '-define', 'webp:alpha-quality=100', '-define', 'webp:method=4', firstPass])
    intermediate.push({ source: firstPass, target, softAlpha: keepOpacity[index], lossless: losslessRenders.has(row.relativePath) })
  }
  await refineBatch(intermediate, stage, convert, infer)
}

const masters = new Set(['stb/strawberry-elephant.webp', 'stb/tralalero-tralala.webp', 'goup/strawberry-elephant.webp'])
let complete = 0
for (const masterPath of masters) {
  if (!images.has(masterPath)) continue
  const source = await readFile(resolve(cache, masterPath))
  assert.equal(sha256(source), images.get(masterPath).sha256, 'Source changed: ' + masterPath)
  const master = fileURLToPath(new URL('./art-masters/' + masterPath, import.meta.url))
  const { stdout } = await convert([master, '-format', '%m %wx%h', 'info:'])
  assert.equal(stdout, 'WEBP 1080x1080', masterPath)
  const target = join(output, masterPath)
  const temp = target + '.' + randomUUID() + '.webp'
  await mkdir(dirname(target), { recursive: true })
  try {
    await copyFile(master, temp)
    await rename(temp, target)
  } finally { await rm(temp, { force: true }) }
  complete++
}
const rows = [...images.values()].filter(row => !masters.has(row.relativePath))
if (complete) log('🎨', complete + ' authored illustrations copied.')
if (rows.length) log('🖼️', 'Restoring ' + rows.length + ' images using two Real-ESRGAN passes.')
const progress = setInterval(() => log('⌛', complete + ' / ' + images.size + ' WebP files saved'), 5000)
try {
  // Limit intermediate PNG storage while loading the network once for an entire group.
  for (let start = 0; start < rows.length; start += 24) {
    const batch = rows.slice(start, start + 24)
    const stage = await mkdtemp(join(tmpdir(), 'catalog-restoration-'))
    try { await restoreBatch(batch, stage) }
    finally { await rm(stage, {recursive:true, force:true}) }
    complete += batch.length
  }
  log('✅', complete + ' verified WebP files saved to public/art/hd/.')
} finally { clearInterval(progress) }
