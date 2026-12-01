import assert from 'node:assert/strict'
import test from 'node:test'
import { createDemoSales } from '../src/demoSales.ts'
import { demoMemberAt, DEMO_MEMBER_COUNT } from '../src/demoMembers.ts'
import { pickerEntries } from '../src/pickerEntries.ts'

const anchor = Date.UTC(2026, 11, 1, 15)
test('fictional sales span both games, price histories and identifiable demo sellers', () => {
  const { items, sales } = createDemoSales(anchor)
  const members = new Set(Array.from({length:DEMO_MEMBER_COUNT}, (_, i) => demoMemberAt(i).id))
  const itemById = new Map(items.map(i => [i.id, i]))
  assert.equal(itemById.size, items.length)
  assert.equal(new Set(sales.map(s => s.id)).size, sales.length)
  const counts = {stb: {single:0,bundle:0,base:0}, 'go-up':{single:0,bundle:0,base:0}}
  const history = new Set()
  const labels = {stb:new Set(pickerEntries.stb.map(row=>row[0])), 'go-up':new Set(pickerEntries['go-up'].map(row=>row[0]))}
  let sellerRecent = 0
  for (const s of sales) {
    assert.ok(members.has(s.owner))
    const item = itemById.get(s.itemId)
    assert.equal(item.owner,s.owner)
    assert.ok(s.price>0 && Date.parse(s.date)<=anchor)
    assert.equal(item.status,'sold')
    assert.ok(labels[item.game].has(item.catalogName))
    counts[item.game][s.kind]++
    const group = s.itemIds || [s.itemId]
    assert.ok(group.every(id=>itemById.get(id)?.game===item.game))
    if (s.kind!=='single') assert.ok(group.length>=2)
    history.add(s.date.slice(0,10))
    if(s.owner==='seller' && anchor-Date.parse(s.date)<30*86400000) sellerRecent++
  }
  for (const game of Object.values(counts)) {
    assert.ok(game.single>=1200 && game.bundle>=100 && game.base>=50)
  }
  assert.ok(sellerRecent>=12)
  assert.ok(history.size>=60)
  assert.equal(new Set(sales.map(s=>s.owner)).size, DEMO_MEMBER_COUNT)
  assert.deepEqual(createDemoSales(anchor).sales[1], sales[1])
})

test('generated history joins the market and keeps only edits and removals in compact storage', async () => {
  const { seed, encode, decode } = await import('../src/store.ts')
  const state = seed(false, anchor)
  const generated = state.sales.filter(s => s.id.startsWith('history-sale-'))
  assert.equal(generated.length, 8400)
  assert.equal(new Set(generated.map(s => s.owner)).size, DEMO_MEMBER_COUNT)
  const [edited, removed] = generated
  const manual = { ...edited, id:'local-sale', price:89.99 }
  const stateWithChanges = { ...state, sales:[manual, ...state.sales.filter(s => s.id !== removed.id)
    .map(s => s.id === edited.id ? { ...s, price:101.25 } : s)] }
  const saved = encode(stateWithChanges)
  assert.ok(saved.length < 200_000)
  assert.ok(!saved.includes(generated[2].id))
  const restored = decode(saved, false)
  assert.equal(restored.sales.length, state.sales.length)
  assert.ok(!restored.sales.some(s => s.id === removed.id))
  assert.equal(restored.sales.find(s => s.id === edited.id).price, 101.25)
  assert.deepEqual(restored.sales.find(s => s.id === manual.id), manual)
})
