import test from 'node:test'
import assert from 'node:assert/strict'
import { seed, decode } from '../src/store.ts'
test('fixture covers each market and separates private inventories', () => {
  const s = seed()
  assert.equal(s.role, 'guest')
  for (const game of ['stb', 'go-up'])
    assert.ok(s.items.filter((i) => i.status === 'listed' && i.game === game).length >= 3)
  for (const role of ['seller', 'buyer'])
    assert.ok(s.items.some((i) => i.owner === role && i.status === 'inventory'))
  assert.deepEqual(decode(JSON.stringify(s)), s)
  assert.equal(decode('{"role":"buyer","items":[{}]}'), null)
  assert.equal(decode('invalid'), null)
})
test('each fresh market has the observed sale, trade and trusted feed sizes', () => {
  const { items } = seed()
  for (const [game, sale, trade, trusted] of [
    ['stb', 256, 47, 33],
    ['go-up', 15, 3, 0],
  ]) {
    const listed = items.filter((i) => i.game === game && i.status === 'listed')
    assert.equal(listed.filter((i) => i.mode !== 'trade').length, sale)
    assert.equal(listed.filter((i) => i.mode === 'trade').length, trade)
    assert.equal(listed.filter((i) => i.trusted).length, trusted)
  }
  assert.equal(new Set(items.map((i) => i.id)).size, items.length)
})
test('catalog metadata covers the observed picker window for each game for each game', async () => {
  const { inventoryCatalog } = await import('../src/inventoryCatalog.ts')
  for (const game of ['stb', 'go-up']) {
    const rows = inventoryCatalog(game)
    assert.ok(rows.length >= 120)
    assert.ok(rows.every((i) => i.game === game && i.name && Number.isFinite(i.income)))
  }
  const first = inventoryCatalog('stb')[0]
  assert.equal(first.name, 'Skibidi Toilet')
  assert.equal(first.income, 350e6)
  assert.equal(first.art, 9)
})
test('storage accepts local thumbnails only and respects the photo limit', () => {
  const s = seed(),
    image = 'data:image/webp;base64,YWJj'
  s.items[0].photos = [image]
  assert.deepEqual(decode(JSON.stringify(s)), s)
  for (const photos of [['https://remote.invalid/pic.jpg'], Array(9).fill(image)]) {
    s.items[0].photos = photos
    assert.equal(decode(JSON.stringify(s)), null)
  }
})
