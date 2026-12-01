import assert from 'node:assert/strict'
import test from 'node:test'
import { recordListingView } from '../src/listingViewCount.ts'

test('listing views count visits separately by listing and local calendar day', () => {
  const values = new Map()
  const store = { getItem:key => values.get(key) ?? null, setItem:(key,value) => values.set(key,value) }
  assert.deepEqual(recordListingView(store,'abc','Mon'), {total:1,today:1})
  assert.deepEqual(recordListingView(store,'abc','Mon'), {total:2,today:2})
  assert.deepEqual(recordListingView(store,'xyz','Mon'), {total:1,today:1})
  assert.deepEqual(recordListingView(store,'abc','Tue'), {total:3,today:1})
  for (const key of values.keys()) values.set(key, '{"total":-5,"today":2,"day":"Tue"}')
  assert.deepEqual(recordListingView(store,'abc','Tue'), {total:1,today:1})
})
