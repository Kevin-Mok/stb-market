import { catalogOptions } from './catalogOptions.ts'
import { DEMO_MEMBER_COUNT, demoMemberAt } from './demoMembers.ts'
import { inventoryCatalog } from './inventoryCatalog.ts'
import type { Game, Item, State } from './store'

const stock = { stb: inventoryCatalog('stb'), 'go-up': inventoryCatalog('go-up') }
const total = 8400
const day = 86_400_000

export function createDemoSales(anchor: number): Pick<State, 'items' | 'sales'> {
  const items: Item[] = []
  const sales: State['sales'] = []
  // Replay the same deals at the saved market epoch so local edits and links stay valid.
  let seed = 0x19e42b37
  function draw(limit: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor(seed / 0x100000000 * limit)
  }
  let memberSale = 0
  for (let n = 0; n < total; n++) {
    const game: Game = draw(10) < 6 ? 'stb' : 'go-up'
    const catalog = stock[game]
    const options = catalogOptions[game]
    const owner = n % 113 === 7 ? 'seller' : demoMemberAt((memberSale++ * 191) % DEMO_MEMBER_COUNT).id
    const type = draw(100)
    const kind = type < 80 ? 'single' : type < 95 ? 'bundle' : 'base'
    const count = kind === 'single' ? 1 : kind === 'bundle' ? 2 + draw(3) : 5 + draw(4)
    const age = n / total
    const date = new Date(anchor - 180_000 - (0.16 * age + 0.84 * age * age) * 90 * day).toISOString()
    const itemIds: string[] = []
    let price = 0
    for (let slot = 0; slot < count; slot++) {
      const rank = draw(catalog.length)
      const subject = catalog[rank]
      const level = 1 + draw(350)
      const mutation = draw(10) < 6 ? 'Default' : options.mutation[1 + draw(options.mutation.length - 1)]
      const income = Math.round((subject.income || (1 + catalog.length - rank) * 1e6) * (1 + level / 50))
      const rarity = 1 - rank / catalog.length
      const unitPrice = Math.round((3 + 120 * rarity ** 3) * (1 + level / 600) *
        (mutation === 'Default' ? 1 : 1.35) * (0.78 + draw(50) / 100) * 4) / 4
      const id = 'history-item-' + n + '-' + slot
      const traits = draw(4) === 0 ? [options.traits[draw(options.traits.length)]] : []
      items.push({ ...subject, id, owner, status: 'sold', mutation, traits, level, income, price: unitPrice })
      itemIds.push(id)
      price += unitPrice
    }
    sales.push({ id: 'history-sale-' + n, itemId: itemIds[0], itemIds, owner, date, price, kind, verified: draw(10) < 4 })
  }
  return { items, sales }
}
