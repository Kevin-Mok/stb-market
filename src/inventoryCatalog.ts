import { pickerEntries } from './pickerEntries.ts'
import { legacyArtId } from './catalogArt.ts'
import { parseIncome } from './income.ts'
import type { Item, Game } from './store'

export function inventoryCatalog(game: Game): Item[] {
  return pickerEntries[game].map(([name, rate], i) => ({
    id: 'catalog-' + game + '-' + i,
    game,
    name,
    catalogName: name,
    art: legacyArtId(name),
    income: rate ? parseIncome(rate) : 0,
    mutation: 'Default',
    traits: [],
    level: 1,
    price: 0,
    status: 'inventory',
    mode: 'sale',
    owner: '',
  }))
}
