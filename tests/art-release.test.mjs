import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const bundled = new URL('../public/art/hd/', import.meta.url)
const masters = new URL('../scripts/art-masters/', import.meta.url)

test('the featured shark and each game’s Strawberry Elephant ship their approved illustration', async () => {
  for (const path of ['stb/tralalero-tralala.webp', 'stb/strawberry-elephant.webp', 'goup/strawberry-elephant.webp']) {
    const [served, master] = await Promise.all([bundled, masters].map(base => readFile(new URL(path, base))))
    assert.ok(served.equals(master), path)
  }
})

test('bundled giveaway illustrations match the restoration receipt', async () => {
  const receipt = JSON.parse(await readFile(new URL('../scripts/giveaway-art-sources.json', import.meta.url), 'utf8'))
  for (const { relativePath, restoredSha256 } of receipt.rows) {
    const bytes = await readFile(new URL(relativePath, bundled))
    assert.equal(createHash('sha256').update(bytes).digest('hex'), restoredSha256, relativePath)
  }
})
