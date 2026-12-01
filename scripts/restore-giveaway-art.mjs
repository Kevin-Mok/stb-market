// Rebuild only the extra Day 1 images identified by the public calendar.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const plain = process.argv.includes('--plain')
const engine = process.argv.slice(2).find(arg => arg !== '--plain') || process.env.REALESRGAN_DIR
if (!engine) throw new Error('Supply the pinned Real-ESRGAN directory or set REALESRGAN_DIR.')
const log = message => console.log((plain ? '' : '🎁 ') + message)
const sha256 = data => createHash('sha256').update(data).digest('hex')
const { origin, rows } = JSON.parse(await readFile(new URL('./giveaway-art-sources.json', import.meta.url), 'utf8'))
const cache = await mkdtemp(join(tmpdir(), 'day-one-prizes-'))
try {
  for (const [i, row] of rows.entries()) {
    log(`Checking prize source ${i + 1} / ${rows.length}`)
    const response = await fetch(new URL(row.source, origin), { signal: AbortSignal.timeout(30000) })
    assert.ok(response.ok, `${row.source} returned ${response.status}`)
    const data = Buffer.from(await response.arrayBuffer())
    assert.equal(sha256(data), row.sha256, `Prize source changed: ${row.source}`)
    const target = join(cache, row.relativePath)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, data)
  }
  const receipt = { summary: { decodedPaths: rows.length }, rows: rows.map(row => ({ ...row, status: 'decoded' })) }
  await writeFile(join(cache, 'manifest.json'), JSON.stringify(receipt))
  const generator = fileURLToPath(new URL('./upscale-catalog-art.mjs', import.meta.url))
  execFileSync(process.execPath, [generator, cache, engine, ...(plain ? ['--plain'] : [])], { stdio: 'inherit' })
  log(`${rows.length} Day 1 prize images restored.`)
} finally { await rm(cache, { recursive: true, force: true }) }
