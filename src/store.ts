import { restoreReactions, type Vote } from './listingReactions.ts'
import { catalogOptions, listingKinds } from './catalogOptions.ts'
import { catalogArtUrl, hasCatalogArt } from './catalogArt.ts'
import { createDemoFixtures } from './demoFixtures.ts'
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
  reactions?: Vote[]
  fixtureEpoch?: number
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

function originalFixtures(epoch = Date.now()): State {
  const mutations = ['Darkness', 'Rainbow', 'Gold', 'Diamond', 'Lava', 'Silver', 'Hacker', 'Fairy']
  const items: Item[] = Array.from({ length: 40 }, (_, i) => {
    const art = i % 8
    return {
      id: 'fixture-' + i,
      postedAt: new Date(epoch - i * 21600000).toISOString(),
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
      date: new Date(epoch - (i + 1) * 21600000).toISOString().slice(0, 10),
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
          postedAt: new Date(epoch - (n + 2) * 3600000).toISOString(),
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

export function seed(useCatalogArt = hasCatalogArt, epoch = Date.now()): State {
  const fresh = originalFixtures(epoch)
  if (useCatalogArt) fresh.items.forEach(applyFixtureArtwork)
  return withGeneratedFixtures(fresh, epoch, [], [])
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
// Keep thousands of deterministic fixtures outside browser storage. Only the seed, local rows,
// edited generated rows and explicit removals are persisted.
type FixtureRow<T> = { value: T; serialized: string }
function indexRows<T extends { id: string }>(rows: T[]) {
  return new Map(rows.map(row => [row.id, { value: row, serialized: JSON.stringify(row) }]))
}
function indexFixtures(epoch: number) {
  const generated = createDemoFixtures(epoch)
  return {
    epoch,
    items: indexRows(generated.items),
    sales: indexRows(generated.sales),
  }
}
let fixtureIndex: ReturnType<typeof indexFixtures> | undefined
function fixtures(epoch: number) {
  if (fixtureIndex?.epoch !== epoch) fixtureIndex = indexFixtures(epoch)
  return fixtureIndex
}
function restoreRows<T extends { id: string }>(
  stored: T[], defaults: Map<string, FixtureRow<T>>, removed: string[], copy: (row: T) => T,
): T[] {
  const overrides = new Map(stored.map(row => [row.id, row]))
  const omitted = new Set(removed)
  const result = stored.filter(row => !defaults.has(row.id))
  for (const [id, row] of defaults) {
    if (!omitted.has(id)) result.push(overrides.get(id) ?? copy(row.value))
  }
  return result
}
function withGeneratedFixtures(state: State, epoch: number, removedItems: string[], removedSales: string[]): State {
  const base = fixtures(epoch)
  return { ...state, fixtureEpoch: epoch,
    items: restoreRows(state.items, base.items, removedItems, item => ({
      ...item, traits: [...item.traits], ...(item.photos && { photos: [...item.photos] }),
    })),
    sales: restoreRows(state.sales, base.sales, removedSales, sale => ({
      ...sale, ...(sale.itemIds && { itemIds: [...sale.itemIds] }),
    })),
  }
}
function changes<T extends { id: string }>(rows: T[], defaults: Map<string,FixtureRow<T>>) {
  const remaining = new Set(defaults.keys())
  const records = rows.filter(row => {
    const original = defaults.get(row.id)
    remaining.delete(row.id)
    return !original || JSON.stringify(row) !== original.serialized
  })
  return { records, removed: [...remaining] }
}
export function encode(state: State): string {
  if (state.fixtureEpoch === undefined) return JSON.stringify(state)
  const base = fixtures(state.fixtureEpoch)
  const items = changes(state.items, base.items), sales = changes(state.sales, base.sales)
  return JSON.stringify({ ...state, fixtureFormat: 1, items: items.records, sales: sales.records,
    removedItems: items.removed, removedSales: sales.removed })
}
const validEpoch = (value: unknown): value is number => typeof value === 'number' &&
  Number.isSafeInteger(value) && value > 0 && value < 8_640_000_000_000_000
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
    if (s.fixtureEpoch !== undefined && !validEpoch(s.fixtureEpoch)) return null
    if (s.fixtureFormat !== undefined && (s.fixtureFormat !== 1 || !validEpoch(s.fixtureEpoch) ||
        !strings(s.removedItems) || !strings(s.removedSales))) return null
    const { fixtureFormat, removedItems, removedSales, ...stored } = s
    const state = stored as State
    if (stored.reactions !== undefined) state.reactions = restoreReactions(stored.reactions)
    if (useCatalogArt) restoreFixtureArtwork(state)
    if (fixtureFormat === 1)
      return withGeneratedFixtures(state, state.fixtureEpoch!, removedItems as string[], removedSales as string[])
    if (state.fixtureEpoch !== undefined) return state
    return withGeneratedFixtures(state, Date.now(), [], [])
  } catch {
    return null
  }
}
