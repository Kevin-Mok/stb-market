import assert from 'node:assert/strict'
import test from 'node:test'
import { DEMO_MEMBER_COUNT, demoMemberAt } from '../src/demoMembers.ts'

test('the demo has 5,000 distinct, stable handles including existing marketplace owners', () => {
  const members = Array.from({ length: DEMO_MEMBER_COUNT }, (_, index) => demoMemberAt(index))
  assert.equal(members.length, 5000)
  assert.equal(new Set(members.map(member => member.id.toLowerCase())).size, 5000)
  assert.ok(members.every(member => member.id === member.name))
  for (const id of ['buyer', 'seller', 'Nova', 'Orbit', 'Frost', 'Cinder', 'Atlas', 'Comet', 'Echo', 'Kite', 'Ember']) {
    assert.ok(members.some(member => member.id === id), id)
  }
  assert.deepEqual(demoMemberAt(4999), members[4999])
  assert.throws(() => demoMemberAt(5000), RangeError)
})
