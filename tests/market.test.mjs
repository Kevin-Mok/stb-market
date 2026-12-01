import test from 'node:test'
import assert from 'node:assert/strict'
import { selectListings, emptyFilters } from '../src/marketFilters.ts'

const base = {
  id: '1',
  name: 'Cloud Finch',
  game: 'stb',
  owner: 'seller',
  income: 12000,
  price: 25,
  mutation: 'Gold',
  traits: ['Winged'],
  status: 'listed',
  mode: 'sale',
  level: 3,
  art: 0,
}
const items = [
  base,
  { ...base, id: '2', price: 10, name: 'Cloud Seal', mode: 'trade' },
  { ...base, id: '3', status: 'sold' },
  { ...base, id: '4', game: 'go-up' },
]
test('game and publication boundaries survive combined filtering and clearing', () => {
  assert.deepEqual(selectListings(items, 'stb', { ...emptyFilters, q: 'cloud', max: '5', mutation: 'Gold' }), [])
  assert.deepEqual(
    selectListings(items, 'stb', emptyFilters).map((i) => i.id),
    ['2', '1'],
  )
  assert.deepEqual(
    selectListings(items, 'go-up', emptyFilters).map((i) => i.id),
    ['4'],
  )
})
test('sorting, modes, text, traits, income and price ranges apply together', () => {
  const match = {
    ...emptyFilters,
    q: '  CLOUD ',
    mode: 'sale',
    mutation: 'Gold',
    trait: 'Winged',
    min: '25',
    max: '25',
    income: '12000',
  }
  assert.deepEqual(
    selectListings(items, 'stb', match).map((i) => i.id),
    ['1'],
  )
  assert.deepEqual(selectListings(items, 'stb', { ...match, income: '12001' }), [])
  assert.deepEqual(
    selectListings(items, 'stb', { ...emptyFilters, sort: 'price-desc' }).map((i) => i.id),
    ['1', '2'],
  )
  assert.equal(items[0].id, '1')
})
test('market header finds sellers and mutations and accepts scaled income', () => {
  const items = [{ ...base, income: 5e18 }]
  for (const q of ['seller', 'gold'])
    assert.equal(selectListings(items, 'stb', { ...emptyFilters, q, income: '5Qi' }).length, 1)
  assert.equal(selectListings(items, 'stb', { ...emptyFilters, income: '5.1Qi' }).length, 0)
  assert.equal(selectListings(items, 'stb', { ...emptyFilters, income: 'typo' }).length, 0)
})
test('listing content type and offer mode are independent', () => {
  const bundle = { ...base, kind: 'Bundle' }
  assert.equal(
    selectListings([base, bundle], 'stb', { ...emptyFilters, kind: 'Bundle', mode: 'priced' }).length,
    1,
  )
})
