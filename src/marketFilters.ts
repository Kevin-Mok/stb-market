import type { Game, Item } from './store'

import { parseIncome } from './income.ts'
export function matchesSearch(item: Item, text: string) {
  const query = text.trim().toLowerCase()
  return [item.name, item.owner, item.mutation].some((value) => value.toLowerCase().includes(query))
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
  const listings = items.filter(
    (item) =>
      item.status === 'listed' &&
      item.game === game &&
      matchesSearch(item, filters.q) &&
      (!filters.kind || filters.kind === (item.kind || 'Single Item')) &&
      (!filters.mode || item.mode === filters.mode || (filters.mode === 'priced' && item.mode !== 'trade')) &&
      (!filters.trusted || item.trusted) &&
      (!filters.days ||
        (!!item.postedAt && Date.parse(item.postedAt) >= Date.now() - Number(filters.days) * 86400000)) &&
      (!filters.mutation || filters.mutation.split('|').includes(item.mutation)) &&
      (!filters.trait || filters.trait.split('|').every((trait) => item.traits.includes(trait))) &&
      (!filters.min || item.price >= Number(filters.min)) &&
      (!filters.max || item.price <= Number(filters.max)) &&
      item.income >= minimumIncome,
  )
  if (filters.sort === 'price-asc') return listings.sort((a, b) => a.price - b.price)
  if (filters.sort === 'price-desc') return listings.sort((a, b) => b.price - a.price)
  if (filters.sort === 'income') return listings.sort((a, b) => b.income - a.income)
  return listings
    .reverse()
    .sort((a, b) => (Date.parse(b.postedAt ?? '') || 0) - (Date.parse(a.postedAt ?? '') || 0))
}
