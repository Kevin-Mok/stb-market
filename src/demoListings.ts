import { catalogOptions, listingKinds } from './catalogOptions.ts'
import { demoMemberAt, DEMO_MEMBER_COUNT } from './demoMembers.ts'
import { inventoryCatalog } from './inventoryCatalog.ts'
import type { Game, Item } from './store'

const pools = { stb: inventoryCatalog('stb'), 'go-up': inventoryCatalog('go-up') }
const day = 86_400_000

export function createDemoListings(epoch: number): Item[] {
  const offers: Item[] = []
  for (const game of ['stb', 'go-up'] as Game[]) {
    // Independent repeatable streams keep both boards stable after refresh.
    let sequence = game === 'stb' ? 1729 : 7331
    const draw = () => {
      sequence = (Math.imul(sequence, 1664525) + 1013904223) >>> 0
      return sequence / 4294967296
    }
    const options = catalogOptions[game]
    const pool = pools[game]
    const count = game === 'stb' ? 3600 : 2400
    for (let index = 0; index < count; index++) {
      const subject = pool[Math.floor(draw() * pool.length)]
      const level = 1 + Math.floor(draw() ** 1.5 * (game === 'stb' ? 350 : 500))
      const format = draw()
      const mode = format < .69 ? 'sale' : format < .84 ? 'auction' : 'trade'
      const mutation = draw() < .43 ? 'Default' : options.mutation[1 + Math.floor(draw() * (options.mutation.length - 1))]
      const traits = draw() < .6 ? [options.traits[Math.floor(draw() * options.traits.length)]] : []
      if (traits.length && draw() < .33) {
        const second = options.traits[Math.floor(draw() * options.traits.length)]
        if (second !== traits[0]) traits.push(second)
      }
      const income = Math.round((subject.income || 10 ** (4 + draw() * 5)) * (1 + level / 65) * (mutation === 'Default' ? 1 : 1.8))
      const kind = draw() < .8 ? 'Single Item' : listingKinds[1 + Math.floor(draw() * (listingKinds.length - 1))]
      const ask = (2 + Math.sqrt(income / 100000) * (.35 + draw()) + level / 28) * (kind === 'Full Base' ? 3.5 : kind === 'Bundle' ? 1.7 : 1)
      offers.push({
        ...subject, id: 'offer-' + game + '-' + index, level, income, mutation, traits, kind, mode,
        status: 'listed', price: mode === 'trade' ? 0 : Math.max(1, Math.round(ask * 4) / 4),
        owner: demoMemberAt(16 + Math.floor(draw() * (DEMO_MEMBER_COUNT - 16))).id,
        trusted: draw() < .14, postedAt: new Date(epoch - Math.floor(draw() ** 1.7 * 30 * day)).toISOString(),
      })
    }
  }
  return offers
}
