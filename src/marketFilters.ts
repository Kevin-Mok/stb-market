import type { Game, Item } from './store'

import { parseIncome } from './income.ts'
function includesQuery(item: Item, query: string) {
  return item.name.toLowerCase().includes(query) || item.owner.toLowerCase().includes(query) ||
    item.mutation.toLowerCase().includes(query)
}
export function matchesSearch(item: Item, text: string) {
  return includesQuery(item, text.trim().toLowerCase())
}
export const emptyFilters = {
  q: '',
  min: '',
  max: '',
  income: '',
  mutation: '',
  trait: '',
  mode: '',
  kind: '',
  sort: 'newest',
  days: '',
  trusted: '',
}
export type Filters = typeof emptyFilters

export function selectListings(items: Item[], game: Game, filters: Filters): Item[] {
  const minimumIncome = filters.income ? parseIncome(filters.income) : 0
  const query = filters.q.trim().toLowerCase()
  const mutations = filters.mutation.split('|')
  const traits = filters.trait.split('|')
  const since = Date.now() - Number(filters.days) * 86400000
  const dates = new Map<Item, number>()
  const posted = (item: Item) => {
    const cached = dates.get(item)
    if (cached !== undefined) return cached
    const time = Date.parse(item.postedAt ?? '') || 0
    dates.set(item, time)
    return time
  }
  const min = Number(filters.min), max = Number(filters.max)
  const listings = items.filter(
    (item) =>
      item.status === 'listed' && item.game === game &&
      (!query || includesQuery(item, query)) &&
      (!filters.kind || filters.kind === (item.kind || 'Single Item')) &&
      (!filters.mode || item.mode === filters.mode || (filters.mode === 'priced' && item.mode !== 'trade')) &&
      (!filters.trusted || item.trusted) &&
      (!filters.days || posted(item) >= since) &&
      (!filters.mutation || mutations.includes(item.mutation)) &&
      (!filters.trait || traits.every(trait => item.traits.includes(trait))) &&
      (!filters.min || item.price >= min) && (!filters.max || item.price <= max) &&
      item.income >= minimumIncome,
  )
  if (filters.sort === 'price-asc') return listings.sort((a, b) => a.price - b.price)
  if (filters.sort === 'price-desc') return listings.sort((a, b) => b.price - a.price)
  if (filters.sort === 'income') return listings.sort((a, b) => b.income - a.income)
  return listings
    .reverse()
    .sort((a, b) => posted(b) - posted(a))
}
