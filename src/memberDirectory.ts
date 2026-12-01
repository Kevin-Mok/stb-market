import { DEMO_MEMBER_COUNT, demoMemberAt } from './demoMembers.ts'
import type { Item, State } from './store'

export type Member = ReturnType<typeof demoMemberAt> & { bio?: string }
export type ProfileEdit = { display?: unknown; discoverable?: unknown; bio?: unknown }

export function publicRoster(edits: Map<string, ProfileEdit>, includeHidden = false): Member[] {
  const members: Member[] = []
  for (let index = 0; index < DEMO_MEMBER_COUNT; index++) {
    const member: Member = demoMemberAt(index)
    const edit = edits.get(member.id)
    if (!includeHidden && edit?.discoverable === false) continue
    if (typeof edit?.display === 'string' && edit.display.trim()) member.name = edit.display.trim()
    if (typeof edit?.bio === 'string') member.bio = edit.bio.trim()
    members.push(member)
  }
  return members
}

export function activeListings(items: Item[]) {
  const owners = new Map<string, Item[]>()
  for (const item of items) {
    if (item.status !== 'listed') continue
    const listings = owners.get(item.owner)
    if (listings) listings.push(item)
    else owners.set(item.owner, [item])
  }
  return owners
}

const awards = [
  { id: 'seller', invites: 7, flames: 12, seat: 1, boosts: 1 },
  { id: 'buyer', invites: 4, flames: 8, seat: 2, boosts: 2 },
  { id: 'Orbit', invites: 2, flames: 5, seat: 3, boosts: 3 },
  { id: 'Nova', invites: 1, flames: 3, seat: 4, boosts: 4 },
  { id: 'Frost', invites: 0, flames: 1, seat: 5, boosts: 5 },
]

export function rankMembers(members: Member[], sales: State['sales'], tab: string, span: string, by: string, now = Date.now()) {
  const totals = new Map<string, number>()
  if (tab === 'Traders') {
    const cutoff = now - 7 * 86_400_000
    for (const sale of sales) {
      if (span === 'This week') {
        const date = Date.parse(sale.date)
        if (!(date >= cutoff && date <= now)) continue
      }
      totals.set(sale.owner, (totals.get(sale.owner) ?? 0) + (by === 'Money traded' ? sale.price : 1))
    }
  } else {
    const field = tab === 'Invites' ? 'invites' : tab === '🔥 Flames & Skulls' ? 'flames' : tab === 'Founders' ? 'seat' : 'boosts'
    for (const award of awards) totals.set(award.id, award[field])
  }
  const rows = members.flatMap(member => {
    const total = totals.get(member.id)
    return total === undefined ? [] : [{ ...member, total }]
  })
  return rows.sort((a, b) => (tab === 'Founders' ? a.total - b.total : b.total - a.total) || a.name.localeCompare(b.name))
}

export const sellerPath = (id: string) => '/seller/' + encodeURIComponent(id)
