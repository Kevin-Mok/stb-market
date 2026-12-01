// Rebuild the public derivatives from a local catalog cache using ImageMagick with WebP support.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm } from 'node:fs/promises'
import { availableParallelism } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(execFile)
const plain = process.argv.includes('--plain')
const log = (icon, message) => console.log((plain ? '' : icon + ' ') + message)
const [cache] = process.argv.slice(2).filter(arg => arg !== '--plain')
if (!cache) throw new Error('Usage: node scripts/upscale-catalog-art.mjs LOCAL_CACHE_DIRECTORY [--plain]')
const output = fileURLToPath(new URL('../public/art/hd/', import.meta.url))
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

async function upscale(row) {
  const source = resolve(cache, row.relativePath)
  const target = join(output, row.relativePath)
  const bytes = await readFile(source)
  assert.equal(createHash('sha256').update(bytes).digest('hex'), row.sha256, 'Source changed: ' + row.relativePath)
  await mkdir(dirname(target), { recursive:true })
  const temp = target + '.' + randomUUID() + '.webp'
  try {
    // Linear-light Lanczos preserves the framing; WebP's alpha plane uses full precision.
    await run(converter, ['-limit', 'thread', '1', source, '-colorspace', 'RGB', '-filter', 'Lanczos',
      '-resize', '1080x1080', '-colorspace', 'sRGB', '-strip', '-quality', '92',
      '-define', 'webp:alpha-quality=100', '-define', 'webp:method=4', temp])
    const { stdout } = await run(converter, [temp, '-format', '%m %wx%h', 'info:'])
    assert.equal(stdout, 'WEBP 1080x1080', row.relativePath)
    await rename(temp, target)
  } finally {
    await rm(temp, { force:true })
  }
}

const pending = images.values()
let complete = 0
log('🖼️', 'Upscaling ' + images.size + ' catalog images to 1080 × 1080 WebP.')
const progress = setInterval(() => log('⌛', complete + ' / ' + images.size + ' images saved'), 5000)
try {
  await Promise.all(Array.from({ length:Math.min(4, availableParallelism()) }, async () => {
    for (const row of pending) {
      await upscale(row)
      complete++
    }
  }))
  log('✅', complete + ' verified WebP files saved to public/art/hd/.')
} finally {
  clearInterval(progress)
}
