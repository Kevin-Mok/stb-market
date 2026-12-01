import assert from 'node:assert/strict'
import test from 'node:test'
import { seed, decode } from '../src/store.ts'

const epoch = Date.UTC(2026, 11, 1, 10)
test('both demo feeds contain thousands of varied listed offers from the member directory', () => {
  const state = seed(true, epoch)
  const extra = state.items.filter(i => i.id.startsWith('offer-'))
  assert.equal(extra.length, 6000)
  for (const game of ['stb', 'go-up']) {
    const rows = extra.filter(i => i.game === game)
    assert.ok(rows.length >= 2000)
    assert.ok(new Set(rows.map(i => i.name)).size >= 150)
    assert.equal(new Set(rows.map(i => i.mode)).size, 3)
    assert.ok(new Set(rows.map(i => i.owner)).size >= 1500)
    assert.ok(rows.some(i => i.trusted) && rows.some(i => !i.trusted))
    assert.ok(rows.every(i => i.catalogName && Date.parse(i.postedAt) <= epoch && i.status === 'listed'))
    assert.ok(rows.every(i => i.mode === 'trade' ? i.price === 0 : i.price > 0))
    assert.ok(rows.every(i => i.owner !== 'buyer' && i.owner !== 'seller'))
  }
  assert.equal(new Set(extra.map(i => i.id)).size, 6000)
  assert.deepEqual(extra, seed(true, epoch).items.filter(i => i.id.startsWith('offer-')))
})

test('compact saves preserve changed, removed and custom offers across refresh and repeat writes', async () => {
  const { encode } = await import('../src/store.ts')
  const state = seed(true, epoch)
  const offers = state.items.filter(i => i.id.startsWith('offer-'))
  const [edit, remove] = offers
  const custom = { ...edit, id: 'inv-local', owner: 'seller', name: 'Own nickname', status: 'inventory' }
  const updated = { ...state, saved: {buyer:[edit.id], seller:[]}, items: [custom, ...state.items.filter(i=>i.id!==remove.id).map(i=>i.id===edit.id?{...i,price:491}:i)] }
  const raw = encode(updated)
  assert.ok(raw.length < 210000)
  assert.ok(!raw.includes('"' + offers[2].id + '"'))
  const recovered = decode(raw, true)
  assert.deepEqual(recovered, updated)
  assert.equal(encode(recovered), raw)
})

test('old saves gain offers and retain edits, removed legacy fixtures, and local-only rows', async () => {
  const { encode } = await import('../src/store.ts')
  const state = seed(false, epoch)
  const original = state.items.find(i=>i.id==='fixture-0')
  const {fixtureEpoch,...legacy} = state
  legacy.items = [{ ...original, id:'local-favorite', name:'User label' }, { ...original, name:'Renamed legacy' }]
  const restored = decode(JSON.stringify(legacy), false)
  assert.ok(restored.items.some(i => i.id.startsWith('offer-')))
  assert.equal(restored.items.find(i=>i.id==='fixture-0').name,'Renamed legacy')
  assert.equal(restored.items.find(i=>i.id==='fixture-1'),undefined)
  assert.deepEqual(restored.items[0],legacy.items[0])
  assert.deepEqual(decode(encode(restored), false),restored)
})

test('upgrading an old collection opens the current market and preserves its original posting dates', () => {
  const now = Date.now()
  const old = seed(false, now - 180 * 86_400_000)
  const legacyItem = old.items.find(i => i.id === 'fixture-0')
  const restored = decode(JSON.stringify({ ...old, fixtureEpoch: undefined, items: [legacyItem] }), false)
  assert.equal(restored.items.find(i => i.id === 'fixture-0').postedAt, legacyItem.postedAt)
  assert.ok(restored.items.some(i => i.id.startsWith('offer-') && Date.parse(i.postedAt) > now - 86_400_000))
})
