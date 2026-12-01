import assert from 'node:assert/strict'
import test from 'node:test'
import { priceSummary } from '../src/soldPrices.ts'

test('summarize the median and full range for observed prices', () => {
  assert.equal(priceSummary([]), null)
  assert.deepEqual(priceSummary([0]), { median: 0, low: 0, high: 0 })
  assert.deepEqual(priceSummary([25, 15, 20]), { median: 20, low: 15, high: 25 })
  const even = [45, 0, 15, 12, 5, 40]
  assert.deepEqual(priceSummary(even), { median: 13.5, low: 0, high: 45 })
  assert.deepEqual(even, [45, 0, 15, 12, 5, 40])
})
