import { pickerEntries } from './pickerEntries.ts'
import { parseIncome } from './income.ts'
import type { Item, Game } from './store'

const illustrated: Record<string, number> = {
  'Tralalero Tralala': 0,
  'Strawberry Elephant': 1,
  'Ballerina Cappuccina': 2,
  'Cacto Hipopotamo': 3,
  Jetzilla: 8,
  'Skibidi Toilet': 9,
  Cerberus: 10,
  Kitsune: 11,
  Kingorilla: 12,
  'Dragonini Ananasini': 13,
  'Cocofanto Elefanto': 14,
}
export function inventoryCatalog(game: Game): Item[] {
  return pickerEntries[game].map(([name, rate], i) => ({
    id: 'catalog-' + game + '-' + i,
    game,
    name,
    art: illustrated[name] ?? 99,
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
