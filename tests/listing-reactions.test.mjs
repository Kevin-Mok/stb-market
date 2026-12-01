import assert from 'node:assert/strict'
import test from 'node:test'
import { decode, encode, seed } from '../src/store.ts'
import { listingReaction, toggleReaction, reactionStandings } from '../src/listingReactions.ts'

const board = seed(false, Date.UTC(2026, 11, 1))
const first = 'fixture-0', second = 'fixture-1'
const counts = (state, id) => listingReaction(state.reactions, id, state.role)
const as = (state, role) => ({ ...state, role })

test('observed tallies stay with each listing rather than following its featured position', () => {
  assert.deepEqual(counts(board, first), { fire: 2, skull: 0, selected: null })
  assert.deepEqual(counts(board, second), { fire: 0, skull: 2, selected: null })
  assert.deepEqual(counts(board, 'fixture-2'), { fire: 0, skull: 0, selected: null })
  assert.equal(toggleReaction(board, first, 'fire'), board)
  const buyer = as(board, 'buyer')
  assert.equal(toggleReaction(buyer, 'unknown', 'fire'), buyer)
  assert.equal(toggleReaction(buyer, 'fixture-26', 'fire'), buyer)
})

test('votes toggle, switch, and persist independently per listing and account', () => {
  assert.equal(toggleReaction(as(board, 'seller'), first, 'fire').reactions, undefined)
  const listed = {...board, items: board.items.map(item => item.id === first ? {...item, owner: 'Atlas'} : item)}
  let state = toggleReaction(as(listed, 'buyer'), first, 'fire')
  state = toggleReaction(state, second, 'skull')
  assert.deepEqual(counts(state, first), { fire: 3, skull: 0, selected: 'fire' })
  state = toggleReaction(state, first, 'skull')
  assert.deepEqual(counts(state, first), { fire: 2, skull: 1, selected: 'skull' })
  state = toggleReaction(as(state, 'seller'), first, 'skull')
  assert.deepEqual(counts(state, first), { fire: 2, skull: 2, selected: 'skull' })
  state = decode(encode(state), false)
  assert.deepEqual(counts(state, second), { fire: 0, skull: 3, selected: null })
  state = toggleReaction(as(state, 'buyer'), first, 'skull')
  assert.deepEqual(counts(state, first), { fire: 2, skull: 1, selected: null })
  assert.deepEqual(counts(state, second), { fire: 0, skull: 3, selected: 'skull' })
  assert.deepEqual(counts(as(state, 'guest'), first), { fire: 2, skull: 1, selected: null })
})

test('legacy saves load without votes and malformed reactions cannot erase other data', () => {
  const saved = JSON.parse(encode(board))
  delete saved.reactions
  assert.deepEqual(counts(decode(JSON.stringify(saved), false), first), counts(board, first))
  const voter = { listing: first, account: 'buyer', kind: 'fire', at: board.fixtureEpoch }
  saved.reactions = [null, voter, voter, { ...voter, account: 'guest' }, { ...voter, kind: 'oops' }]
  const restored = decode(JSON.stringify(saved), false)
  assert.equal(restored.items.length, board.items.length)
  assert.deepEqual(counts(as(restored, 'buyer'), first), { fire: 3, skull: 0, selected: 'fire' })
})


test('standings aggregate both reactions by seller and respect the Monday UTC cutoff', () => {
  const monday = Date.UTC(2026, 10, 30), today = monday + 86400000
  const people = [{ id: 'seller', name: 'A seller' }, { id: 'Nova', name: 'Nova' }]
  let state = toggleReaction(as(board, 'buyer'), first, 'skull', monday - 1)
  state = toggleReaction(state, second, 'fire', monday)
  state = toggleReaction(as(state, 'seller'), second, 'fire', today)
  const standings = (kind, weekly) => reactionStandings(people, state, kind, weekly, today)
  assert.deepEqual(standings('skull', true).map(r => [r.id, r.fire, r.skull, r.listings]), [['Nova', 2, 2, 1]])
  assert.deepEqual(standings('skull', false).map(r => [r.id, r.skull]), [['Nova', 2], ['seller', 1]])
  assert.deepEqual(standings('fire', false).map(r => [r.id, r.fire]), [['seller', 2], ['Nova', 2]])
  assert.deepEqual(reactionStandings([], state, 'fire', false, today), [])
})
