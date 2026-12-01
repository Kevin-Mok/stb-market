import { catalogOptions, listingKinds } from './catalogOptions.ts'
import { catalogArtUrl, hasCatalogArt } from './catalogArt.ts'
import { pickerEntries } from './pickerEntries.ts'
export type Game = 'stb' | 'go-up'
export type Role = 'guest' | 'buyer' | 'seller'
export type Item = {
  id: string
  name: string
  catalogName?: string
  game: Game
  mutation: string
  traits: string[]
  level: number
  income: number
  price: number
  owner: string
  status: 'inventory' | 'listed' | 'sold'
  mode: 'sale' | 'trade' | 'auction'
  art: number
  postedAt?: string
  trusted?: boolean
  kind?: string
  photos?: string[]
}
type Message = { id: string; itemId: string; from: string; to: string; text: string }
type Sale = {
  id: string
  itemId: string
  itemIds?: string[]
  owner: string
  price: number
  date: string
  kind: 'single' | 'bundle' | 'base'
  verified?: boolean
}
export type State = {
  role: Role
  items: Item[]
  messages: Message[]
  sales: Sale[]
  saved: Record<string, string[]>
  wishes: Record<string, string[]>
  following: Record<string, string[]>
}
export type PageProps = {
  state: State
  update: (change: (s: State) => State) => void
  path: string
  go: (path: string) => void
}
export const prefix = 'rotfinders.demo.'
export const storageKey = prefix + 'market.v1'
export function goldPreview(role: Role): boolean {
  try {
    return role !== 'guest' && localStorage.getItem(prefix + 'gold.' + role) === 'on'
  } catch {
    return false
  }
}
const originalNames = [
  'Tralalero Tralala',
  'Strawberry Elephant',
  'Ballerina Cappuccina',
  'Cacto Hipopotamo',
  'Sky Glider',
  'Propeller Axolotl',
  'Cloud Sheep',
  'Rocket Bird',
]

function originalFixtures(): State {
  const mutations = ['Darkness', 'Rainbow', 'Gold', 'Diamond', 'Lava', 'Silver', 'Hacker', 'Fairy']
  const items: Item[] = Array.from({ length: 40 }, (_, i) => {
    const art = i % 8
    return {
      id: 'fixture-' + i,
      postedAt: new Date(Date.now() - i * 21600000).toISOString(),
      name: originalNames[art],
      game: art < 4 ? 'stb' : 'go-up',
      mutation: mutations[(i + Math.floor(i / 8)) % 8],
      traits: [(art < 4 ? catalogOptions.stb : catalogOptions['go-up']).traits[i % 4]],
      level: 50 + ((i * 13) % 300),
      income: (24 + ((i * 17) % 420)) * 1e6,
      price: [70, 125, 39, 150, 32, 96, 48, 300][art] + Math.floor(i / 8) * 6,
      owner: i === 24 ? 'seller' : i === 25 ? 'buyer' : ['seller', 'Nova', 'Orbit', 'Frost'][i % 4],
      status: i >= 26 ? 'sold' : i >= 24 ? 'inventory' : 'listed',
      mode: i % 6 === 2 ? 'trade' : i % 6 === 3 ? 'auction' : 'sale',
      art,
    }
  })
  // Match the measured first-page comp density using fictional completed trades.
  const singles: Item[] = Array.from({ length: 18 }, (_, i) => {
    const exemplar = items[i === 17 ? 4 : i % 4]
    return { ...exemplar, id: 'single-' + i, status: 'sold', price: exemplar.price + i * 4 }
  })
  items.push(...singles)
  const sales: Sale[] = items
    .slice(26)
    .map((item, i) => ({
      id: 'sale-' + i,
      itemId: item.id,
      owner: item.owner,
      price: item.price,
      date: new Date(Date.now() - (i + 1) * 21600000).toISOString().slice(0, 10),
      verified: i % 2 === 0,
      kind: item.id.startsWith('single-') ? 'single' : i % 2 === 0 ? 'base' : 'bundle',
    }))
  const heroItems: Item[] = [
    {
      ...items[0],
      art: 8,
      id: 'spot-jet',
      name: 'Jetzilla',
      mutation: 'Darkness',
      price: 70,
      level: 250,
      income: 82.3e18,
    },
    {
      ...items[1],
      art: 9,
      id: 'spot-toilet',
      name: 'Skibidi Toilet',
      mutation: 'Magical',
      price: 3000,
      level: 350,
      income: 835.1e18,
    },
    {
      ...items[4],
      art: 10,
      id: 'spot-hound',
      name: 'Cerberus',
      mutation: 'Fire',
      price: 300,
      level: 250,
      income: 54.7e18,
    },
  ]
  items.push(
    ...heroItems,
    { ...items[4], art: 11, id: 'catalog-offer-kitsune', name: 'Kitsune', owner: 'Echo' },
    { ...items[5], art: 12, id: 'catalog-offer-kingorilla', name: 'Kingorilla', owner: 'Kite' },
    { ...items[0], art: 13, id: 'catalog-offer-dragonini', name: 'Dragonini Ananasini', owner: 'Cinder' },
    { ...items[1], art: 14, id: 'catalog-offer-cocofanto', name: 'Cocofanto Elefanto', owner: 'Comet' },
  )
  // The original fixtures also identify untouched listings in older saved states.
  for (const game of ['stb', 'go-up'] as const) {
    const catalog = [...new Map(items.filter((i) => i.game === game).map((i) => [i.art, i])).values()]
    const targets = game === 'stb' ? [256, 47] : [15, 3]
    for (const [group, target] of targets.entries()) {
      const mode = group === 0 ? 'sale' : 'trade'
      const count = items.filter(
        (i) => i.game === game && i.status === 'listed' && (group === 0 ? i.mode !== 'trade' : i.mode === 'trade'),
      ).length
      for (let n = count; n < target; n++) {
        const base = catalog[n % catalog.length]
        items.push({
          ...base,
          id: game + '-' + mode + '-' + n,
          mode,
          status: 'listed',
          owner: ['Cinder', 'Atlas', 'Comet', 'Echo', 'Kite'][n % 5],
          price: group === 0 ? 10 + n * 2 : 0,
          level: 25 + (n % 326),
          kind: n % 8 < 4 ? 'Single Item' : listingKinds[n % listingKinds.length],
          mutation: catalogOptions[game].mutation[n % catalogOptions[game].mutation.length],
          traits:
            n % 3 === 0
              ? ['Lightning', 'Wave']
              : [catalogOptions[game].traits[n % catalogOptions[game].traits.length]],
          postedAt: new Date(Date.now() - (n + 2) * 3600000).toISOString(),
        })
      }
    }
  }
  // Leave room in the demo seller's five-slot Free plan.
  items
    .filter((i) => i.owner === 'seller' && i.status === 'listed')
    .slice(2)
    .forEach((i) => {
      i.owner = 'Ember'
    })
  items
    .filter((i) => i.game === 'stb' && i.status === 'listed' && i.mode !== 'trade')
    .slice(0, 33)
    .forEach((i) => {
      i.trusted = true
    })
  return {
    role: 'guest',
    items,
    messages: [],
    sales,
    saved: { buyer: [], seller: [] },
    wishes: { buyer: [], seller: [] },
    following: { buyer: [], seller: [] },
  }
}
export const demoSubjects = ([
  ['stb', 'Tralalero Tralala'], ['stb', 'Strawberry Elephant'], ['stb', 'Ballerina Cappuccina'], ['stb', 'Cacto Hipopotamo'],
  ['go-up', 'Devil Centipede'], ['go-up', 'Chainsawtron'], ['go-up', 'Gigaclops'], ['go-up', 'Wendigo'],
] as const).map(([game, catalogName], art) => ({
  game, name: hasCatalogArt ? catalogName : originalNames[art], catalogName,
  art: hasCatalogArt && game === 'go-up' ? 99 : art,
}))
export const rainbowMobytron = { game: 'stb', name: 'Mobytron', catalogName: 'Mobytron', mutation: 'Rainbow', art: 99 } as const

function picturedSubjects(game: Game) {
  return pickerEntries[game].map(([name]) => name).filter(name => catalogArtUrl(game, name))
}
const availableSubjects = { stb: picturedSubjects('stb'), 'go-up': picturedSubjects('go-up') }

function applyFixtureArtwork(item: Item) {
  const pool = availableSubjects[item.game]
  const ordinal = Number(item.id.slice(item.id.lastIndexOf('-') + 1))
  let subject: string = demoSubjects[item.art]?.catalogName ?? item.name
  if (pool.length && item.id.startsWith(item.game + '-')) {
    const offset = item.mode === 'trade' ? Math.floor(pool.length / 2) : 0
    subject = pool[(ordinal + offset) % pool.length]
  } else if (pool.length && item.game === 'go-up' && item.id.startsWith('fixture-')) {
    subject = pool[(Math.floor(ordinal / 8) * 4 + ordinal % 4) % pool.length]
  }
  if (subject !== item.name) item.art = 99
  item.name = subject
  item.catalogName = subject
}

export function seed(useCatalogArt = hasCatalogArt): State {
  const fresh = originalFixtures()
  if (useCatalogArt) fresh.items.forEach(applyFixtureArtwork)
  return fresh
}

let oldListings: Map<string, Item> | undefined
function restoreFixtureArtwork(state: State) {
  if (!state.items.some(item => !item.catalogName && item.status === 'listed')) return
  oldListings ??= new Map(originalFixtures().items.filter(item => item.status === 'listed').map(item => [item.id, item]))
  const protectedIds = new Set([
    ...Object.values(state.saved).flat(), ...state.messages.map(message => message.itemId),
    ...state.sales.flatMap(sale => [sale.itemId, ...(Array.isArray(sale.itemIds) ? sale.itemIds : [])]),
  ])
  for (const item of state.items) {
    if (item.catalogName || item.status !== 'listed' || item.photos?.length || protectedIds.has(item.id)) continue
    const original = oldListings.get(item.id)
    if (original && item.name === original.name && item.art === original.art && item.game === original.game &&
        item.owner === original.owner && item.mode === original.mode && item.price === original.price &&
        item.mutation === original.mutation && item.level === original.level && item.income === original.income &&
        item.traits.length === original.traits.length && item.traits.every((trait, index) => trait === original.traits[index])) {
      applyFixtureArtwork(item)
    }
  }
}
const obj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && !!v && !Array.isArray(v)
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string')
const dict = (v: unknown) => obj(v) && strings(v.buyer) && strings(v.seller) && Object.values(v).every(strings)
const fields = (v: Record<string, unknown>, keys: string[]) => keys.every((k) => typeof v[k] === 'string')
const finite = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0
function validItem(i: unknown) {
  return (
    obj(i) &&
    fields(i, ['id', 'name', 'mutation', 'owner']) &&
    (i.catalogName === undefined || typeof i.catalogName === 'string') &&
    ['stb', 'go-up'].includes(String(i.game)) &&
    ['inventory', 'listed', 'sold'].includes(String(i.status)) &&
    ['sale', 'trade', 'auction'].includes(String(i.mode)) &&
    (i.photos === undefined ||
      (strings(i.photos) &&
        i.photos.length <= 8 &&
        i.photos.every((p) => p.length < 1200000 && /^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(p)))) &&
    strings(i.traits) &&
    [i.art, i.level, i.price, i.income].every(finite)
  )
}
export function decode(raw: string, useCatalogArt = hasCatalogArt): State | null {
  try {
    const s: unknown = JSON.parse(raw)
    if (
      !obj(s) ||
      !['guest', 'buyer', 'seller'].includes(String(s.role)) ||
      !dict(s.saved) ||
      !dict(s.wishes) ||
      !dict(s.following)
    )
      return null
    if (
      !Array.isArray(s.items) ||
      !s.items.every(validItem) ||
      !Array.isArray(s.messages) ||
      !Array.isArray(s.sales)
    )
      return null
    if (!s.messages.every((m) => obj(m) && fields(m, ['id', 'itemId', 'from', 'to', 'text']))) return null
    if (
      !s.sales.every(
        (v) =>
          obj(v) &&
          fields(v, ['id', 'itemId', 'owner', 'date']) &&
          finite(v.price) &&
          ['single', 'base', 'bundle'].includes(String(v.kind)),
      )
    )
      return null
    const state = s as State
    if (useCatalogArt) restoreFixtureArtwork(state)
    return state
  } catch {
    return null
  }
}
