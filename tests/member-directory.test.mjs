import assert from 'node:assert/strict'
import test from 'node:test'
import { activeListings, publicRoster, rankMembers } from '../src/memberDirectory.ts'

const edits = new Map([['seller', { discoverable: false }], ['buyer', { display: 'Local collector' }]])
const roster = publicRoster(edits)
const now = Date.UTC(2026, 11, 1)
const sale = (owner, price, days) => ({ owner, price, date: new Date(now - days * 86_400_000).toISOString() })

test('directory edits retain listing ownership and exclude hidden identities', () => {
  assert.equal(roster.length, 4999)
  assert.equal(roster.find(m => m.id === 'buyer').name, 'Local collector')
  assert.ok(!roster.some(m => m.id === 'seller'))
  const items = [{ owner: 'buyer', status: 'listed' }, { owner: 'buyer', status: 'sold' }, { owner: 'Atlas', status: 'inventory' }]
  assert.deepEqual([...activeListings(items)], [['buyer', [items[0]]]])
})

test('rank only public active traders and keep sample awards attached to their owners', () => {
  const sales = [sale('seller', 1000, 1), sale('buyer', 0, 1), sale('buyer', 5, 1), sale('Atlas', 12, 3), sale('Nova', 42, 8)]
  const rank = (tab, span, by) => rankMembers(roster, sales, tab, span, by, now).map(m => [m.name, m.total])
  assert.deepEqual(rank('Traders', 'This week', 'Money traded'), [['Atlas', 12], ['Local collector', 5]])
  assert.deepEqual(rank('Traders', 'All time', 'Number of trades'), [['Local collector', 2], ['Atlas', 1], ['Nova', 1]])
  const invalid = [{ ...sales[2], date: 'unknown' }, sale('buyer', 42, -1)]
  assert.deepEqual(rankMembers(roster, invalid, 'Traders', 'This week', 'Money traded', now), [])
  assert.deepEqual(rank('Invites')[0], ['Local collector', 4])
  assert.deepEqual(rank('Founders')[0], ['Local collector', 2])
  assert.equal(rank('Boosters').length, 4)
})
