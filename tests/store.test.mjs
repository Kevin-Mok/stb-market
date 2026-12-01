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
test('the original marketplace catalog retains its sale, trade and trusted fixture counts', () => {
  const { items } = seed()
  for (const [game, sale, trade, trusted] of [
    ['stb', 256, 47, 33],
    ['go-up', 15, 3, 0],
  ]) {
    const listed = items.filter((i) => !i.id.startsWith('offer-') && i.game === game && i.status === 'listed')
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

test('fresh demo listings use a varied game-specific catalog and preserve their identity after reload', async () => {
  const { catalogArtUrl } = await import('../src/catalogArt.ts')
  const state = seed(true)
  for (const [game, minimumVariety] of [['stb', 190], ['go-up', 12]]) {
    const listed = state.items.filter(item => item.game === game && item.status === 'listed')
    assert.ok(listed.every(item => item.name === item.catalogName && catalogArtUrl(game, item.catalogName)))
    assert.ok(new Set(listed.map(item => item.catalogName)).size >= minimumVariety)
  }
  assert.deepEqual(decode(JSON.stringify(state)), state)
})

test('old demo listing identity upgrades preserve private rows and referenced listings', () => {
  const state = seed(true)
  const asLegacy = (id, name, art) => {
    const { catalogName, ...other } = state.items.find(item => item.id === id)
    return { ...other, name, art }
  }
  const newOffer = state.items.find(item => item.id === 'stb-sale-14')
  const legacy = asLegacy(newOffer.id, 'Dragonini Ananasini', 13)
  const named = asLegacy('stb-sale-15', 'My nickname', 14)
  const customer = { ...legacy, id: 'inv-local', photos: ['data:image/webp;base64,YWJj'] }
  const saved = asLegacy('stb-sale-16', 'Tralalero Tralala', 0)
  const sold = { ...asLegacy('stb-sale-17', 'Strawberry Elephant', 1), status: 'sold' }
  const inChat = asLegacy('stb-sale-18', 'Ballerina Cappuccina', 2)
  const inSale = asLegacy('stb-sale-19', 'Cacto Hipopotamo', 3)
  const edited = { ...asLegacy('stb-sale-20', 'Jetzilla', 8), price: 1234 }
  const messages = [{ id: 'message', from: 'buyer', to: 'seller', itemId: inChat.id, text: 'Interested' }]
  const sales = [{ ...state.sales[0], itemIds: [inSale.id] }]
  const source = { ...state, role: 'buyer', items: [legacy, named, customer, saved, sold, inChat, inSale, edited],
    messages, sales, saved: { buyer: [saved.id], seller: [] } }
  assert.deepEqual(decode(JSON.stringify(source), false), source)
  const migrated = decode(JSON.stringify(source), true)
  assert.ok(newOffer.catalogName)
  assert.deepEqual(migrated.items[0], newOffer)
  assert.deepEqual(migrated.items.slice(1), source.items.slice(1))
  assert.deepEqual(migrated.messages, source.messages)
  assert.deepEqual(migrated.sales, source.sales)
  assert.equal(migrated.role, source.role)
  assert.deepEqual(migrated.saved, source.saved)
  assert.deepEqual(decode(JSON.stringify(migrated), true), migrated)
})


test('source-only fresh and restored demos retain their original subjects', () => {
  const original = seed(false)
  assert.ok(original.items.filter(item => !item.id.startsWith('offer-') && !item.id.startsWith('history-item-')).every(item => item.catalogName === undefined))
  assert.equal(original.items.find(item => item.id === 'fixture-4').name, 'Sky Glider')
  assert.deepEqual(decode(JSON.stringify(original), false), original)
})
