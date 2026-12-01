import assert from 'node:assert/strict'
import test from 'node:test'
import { publishItem, recordSale } from '../src/seller-actions.ts'

const items = [
  { id: 'a', name: 'First', owner: 'seller', status: 'inventory', game: 'stb' },
  { id: 'b', name: 'Second', owner: 'seller', status: 'listed', game: 'stb' },
  { id: 'c', name: 'Other', owner: 'buyer', status: 'inventory', game: 'stb' },
  { id: 'd', name: 'Another game', owner: 'seller', status: 'inventory', game: 'go-up' },
]
const initial = { role: 'seller', items, sales: [] }

test('publishing requires an owned unlisted item and a valid price', () => {
  const result = publishItem(initial, 'a', 12, 'sale')
  assert.equal(result.items[0].status, 'listed')
  assert.equal(result.items[0].price, 12)
  assert.equal(initial.items[0].status, 'inventory')
  for (const [id, price] of [
    ['c', 1],
    ['b', 1],
    ['a', NaN],
    ['a', -1],
    ['a', 0],
  ]) {
    assert.equal(publishItem(initial, id, price, 'sale'), initial)
  }
})

test('base sale is atomic, owner scoped, same game and records its total once', () => {
  for (const ids of [[], ['a', 'x'], ['a', 'c'], ['a', 'd'], ['a', 'a']]) {
    assert.equal(recordSale(initial, ids, 120, 'base'), initial)
  }
  const result = recordSale(initial, ['a', 'b'], 120, 'base')
  assert.deepEqual(
    result.items.map((item) => item.status),
    ['sold', 'sold', 'inventory', 'inventory'],
  )
  assert.deepEqual(
    result.sales.map((sale) => [sale.kind, sale.price]),
    [['base', 120]],
  )
  assert.equal(recordSale(result, ['a'], 7, 'single'), result)
})

test('publish enforces the active listing limit for that identity', () => {
  const active = Array.from({ length: 5 }, (_, i) => ({ ...items[1], id: 'listed-' + i }))
  const full = { ...initial, items: [items[0], ...active] }
  assert.equal(publishItem(full, 'a', 2, 'sale'), full)
  assert.equal(publishItem(full, 'a', 2, 'sale', 20).items[0].status, 'listed')
})
