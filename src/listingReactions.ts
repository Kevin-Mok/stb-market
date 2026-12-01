import type { Role, State } from './store'

export type Reaction = 'fire' | 'skull'
export type Vote = { listing: string; account: Exclude<Role, 'guest'>; kind: Reaction; at: number }

// The initial tallies belong to the original occupied listings, even if featured slots change.
const initial = new Map([
  ['fixture-0', { fire: 2, skull: 0 }],
  ['fixture-1', { fire: 0, skull: 2 }],
])

export function listingReaction(votes: Vote[] | undefined, id: string, role: Role) {
  const tally = { ...(initial.get(id) ?? { fire: 0, skull: 0 }), selected: null as Reaction | null }
  for (const vote of votes ?? []) {
    if (vote.listing !== id) continue
    tally[vote.kind]++
    if (vote.account === role) tally.selected = vote.kind
  }
  return tally
}

export function toggleReaction(state: State, id: string, kind: Reaction, at = Date.now()): State {
  const account = state.role
  if (account === 'guest' || !state.items.some(item => item.id === id && item.status === 'listed' && item.owner !== account)) return state
  const votes = state.reactions ?? []
  const previous = votes.find(vote => vote.listing === id && vote.account === account)
  const reactions = votes.filter(vote => vote !== previous)
  if (previous?.kind !== kind) reactions.push({ listing: id, account, kind, at })
  return { ...state, reactions }
}

export function restoreReactions(raw: unknown): Vote[] {
  if (!Array.isArray(raw)) return []
  const result: Vote[] = []
  const seen = new Set<string>()
  for (const entry of raw) {
    if (!entry || typeof entry.listing !== 'string' || !entry.listing ||
      (entry.account !== 'seller' && entry.account !== 'buyer') ||
      (entry.kind !== 'fire' && entry.kind !== 'skull') || !Number.isSafeInteger(entry.at) || entry.at <= 0) continue
    const key = entry.account + ':' + entry.listing
    if (seen.has(key)) continue
    seen.add(key)
    result.push({ listing: entry.listing, account: entry.account, kind: entry.kind, at: entry.at })
  }
  return result
}


export function reactionStandings<T extends { id: string; name: string }>(
  members: T[], state: Pick<State, 'items' | 'fixtureEpoch' | 'reactions'>, sort: Reaction, weekly: boolean, now = Date.now(),
) {
  const monday = new Date(now)
  monday.setUTCHours(0, 0, 0, 0)
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7)
  const inPeriod = (at: number) => !weekly || (at >= monday.getTime() && at <= now)
  const listings = new Map<string, { fire: number; skull: number }>()
  if (inPeriod(state.fixtureEpoch ?? 0)) {
    for (const [id, tally] of initial) listings.set(id, { ...tally })
  }
  for (const vote of state.reactions ?? []) {
    if (!inPeriod(vote.at)) continue
    const tally = listings.get(vote.listing) ?? { fire: 0, skull: 0 }
    tally[vote.kind]++
    listings.set(vote.listing, tally)
  }
  const sellers = new Map<string, { fire: number; skull: number; listings: number }>()
  for (const item of state.items) {
    const votes = listings.get(item.id)
    if (!votes) continue
    const seller = sellers.get(item.owner) ?? { fire: 0, skull: 0, listings: 0 }
    seller.fire += votes.fire
    seller.skull += votes.skull
    seller.listings++
    sellers.set(item.owner, seller)
  }
  return members.flatMap(member => {
    const totals = sellers.get(member.id)
    return totals?.[sort] ? [{ ...member, ...totals }] : []
  }).sort((a, b) => b[sort] - a[sort] || a.name.localeCompare(b.name))
}
