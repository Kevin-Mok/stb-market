import { pickerEntries } from './pickerEntries.ts'
import type { Game, Item } from './store'

declare const __CATALOG_ART_BASES__: readonly string[]
const artBases = typeof __CATALOG_ART_BASES__ === 'undefined' ? [] : __CATALOG_ART_BASES__
export const hasCatalogArt = artBases.length > 0
const catalogPrefix = artBases[0] ?? '/art/hd/'

export type ArtSubject = number | (Pick<Item, 'art' | 'game' | 'name' | 'catalogName'> & { mutation?: string })

const legacyArt = [
  ['Tralalero Tralala', 'shark-runner'], ['Strawberry Elephant', 'melon-elephant'],
  ['Ballerina Cappuccina', 'coffee-dancer'], ['Cacto Hipopotamo', 'cactus-herd'],
  ['Sky Glider', 'sky-glider'], ['Propeller Axolotl', 'propeller-axolotl'], ['Cloud Sheep', 'cloud-sheep'],
  ['Rocket Bird', 'rocket-bird'], ['Jetzilla', 'jetzilla'], ['Skibidi Toilet', 'skibidi-toilet'],
  ['Cerberus', 'cerberus'], ['Kitsune', 'kitsune'], ['Kingorilla', 'kingorilla'],
  ['Dragonini Ananasini', 'dragonini-ananasini'], ['Cocofanto Elefanto', 'cocofanto-elefanto'],
]
export function legacyArtId(name: string) {
  const id = legacyArt.findIndex(([canonical]) => name === canonical)
  return id < 0 ? 99 : id
}

function files(game: Game) {
  return new Map(pickerEntries[game].map(([name, , path]) => [name, path]))
}
const catalog = { stb: files('stb'), 'go-up': files('go-up') }
catalog.stb.set('Tralalero Tralala', 'stb/tralalero-tralala.webp')

// Numbered directories come from the original site’s per-game mutation manifests.
const mutationArt: Record<string, [directory: string, files: string[]]> = {
  'goup/capitano-moby.webp': ['goup-m/103', ['fairy']],
  'goup/cavezilla.webp': ['goup-m/192', ['halloween']],
  'goup/cementzilla.webp': ['goup-m/187', ['summer']],
  'goup/cerberus.webp': ['goup-m/113', ['hacker']],
  'goup/cobraninni-kinginni.webp': ['goup-m/131', ['football']],
  'goup/demon-ship.webp': ['goup-m/184', ['rainbow']],
  'goup/devil-centipede.webp': ['goup-m/209', ['aqua', 'black-white', 'blood-moon', 'candy', 'crystal', 'cyber', 'dreamy', 'fairy', 'galaxy', 'gold', 'hacker', 'lava', 'party', 'radioactive', 'rainbow', 'silver', 'summer']],
  'goup/klombo.webp': ['goup-m/191', ['galaxy']],
  'goup/triplelaledon.webp': ['goup-m/159', ['galaxy']],
  'goup/vulkarion.webp': ['goup-m/140', ['halloween']],
  'stb/antoni-strongoni.webp': ['stb-m/372', ['heaven']],
  'stb/bullzilla.webp': ['stb-m/312', ['dia-de-muertos', 'spooky']],
  'stb/cannelloni-dragoni.webp': ['stb-m/69', ['christmas']],
  'stb/cannone-maledettone.webp': ['stb-m/172', ['dia-de-muertos', 'toxic']],
  'stb/capitano-mortarino.webp': ['stb-m/368', ['magical']],
  'stb/croissantini-et-caffettino.webp': ['stb-m/213', ['galaxy']],
  'stb/diggoblock.webp': ['stb-m/265', ['rave']],
  'stb/din-don-skeleton.webp': ['stb-m/343', ['dreamy']],
  'stb/din-doni-gongoni.webp': ['stb-m/275', ['dreamy']],
  'stb/el-crunchador.webp': ['stb-m/302', ['void']],
  'stb/el-toro-pistoloro.webp': ['stb-m/348', ['gothic', 'magical']],
  'stb/fishini-mechinini.webp': ['stb-m/243', ['football', 'spooky']],
  'stb/fumino-gearzino.webp': ['stb-m/308', ['aqua']],
  'stb/gargorion.webp': ['stb-m/357', ['void']],
  'stb/ghostero-cavallero.webp': ['stb-m/287', ['spooky']],
  'stb/gorillatron.webp': ['stb-m/369', ['honey']],
  'stb/iceberry-mammoth.webp': ['stb-m/338', ['aqua', 'dia-de-muertos', 'magical']],
  'stb/il-jackoleros.webp': ['stb-m/361', ['darkness', 'dia-de-muertos', 'dreamy', 'neon', 'summer']],
  'stb/il-maledettones.webp': ['stb-m/261', ['gold']],
  'stb/jetzilla.webp': ['stb-m/347', ['honey', 'magical', 'spooky', 'void']],
  'stb/la-skull-combinacion.webp': ['stb-m/360', ['heaven', 'neon']],
  'stb/la-superior-combinacion.webp': ['stb-m/254', ['football', 'jungle', 'magical', 'rave', 'toxic']],
  'stb/los-gigalitraktos.webp': ['stb-m/278', ['aqua', 'darkness', 'gold', 'gothic', 'honey', 'jungle', 'rave', 'summer', 'void']],
  'stb/magico-moonman.webp': ['stb-m/337', ['darkness', 'gothic', 'heaven']],
  'stb/marionarch.webp': ['stb-m/345', ['aqua', 'magical']],
  'stb/mecha-traladone.webp': ['stb-m/334', ['dia-de-muertos', 'gold', 'magical', 'rave', 'summer']],
  'stb/mobytron.webp': ['stb-m/344', ['neon', 'spooky']],
  'stb/salsicino-furiosino.webp': ['stb-m/276', ['dia-de-muertos']],
  'stb/scorpidusa-spiderusa.webp': ['stb-m/341', ['dia-de-muertos', 'summer']],
  'stb/skibidi-toilet.webp': ['stb-m/150', ['aqua', 'chocolate', 'christmas', 'crystal', 'darkness', 'dia-de-muertos', 'diamond', 'dreamy', 'football', 'gold', 'gothic', 'heaven', 'honey', 'jungle', 'lovely', 'magical', 'neon', 'rave', 'spooky', 'summer', 'toxic', 'void']],
  'stb/spectrella.webp': ['stb-m/367', ['magical', 'rave']],
  'stb/sunculus-ferris.webp': ['stb-m/296', ['dia-de-muertos', 'gothic']],
  'stb/titanocchio.webp': ['stb-m/281', ['spooky']],
  'stb/tralaledon.webp': ['stb-m/253', ['heaven', 'honey']],
  'stb/vulkarion.webp': ['stb-m/305', ['dia-de-muertos', 'spooky']],
}

function catalogFile(game: Game, name: string, mutation = ''): string | undefined {
  const base = catalog[game].get(name)
  if (!base) return undefined
  let variant = mutation.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  if (base === 'stb/mobytron.webp' && variant === 'rainbow') return 'stb-rainbow/mobytron.webp'
  if (variant === 'bee') variant = 'honey'
  const set = mutationArt[base]
  return set && set[1].includes(variant) ? set[0] + '/' + variant + '.webp' : base
}

export function catalogArtUrl(game: Game, name: string, mutation = ''): string | undefined {
  const file = catalogFile(game, name, mutation)
  return file && catalogPrefix + file
}

const tints: Record<string,string> = {
  gold:'sepia(.92) saturate(2.6) hue-rotate(358deg)',
  golden:'sepia(.92) saturate(2.6) hue-rotate(358deg)',
  diamond:'sepia(.8) saturate(2.4) hue-rotate(143deg)',
  rainbow:'saturate(1.85) hue-rotate(43deg)',
  darkness:'grayscale(.35) brightness(.55) saturate(1.7)',
  magical:'sepia(.6) saturate(2.4) hue-rotate(228deg)',
  ice:'sepia(.74) saturate(2) hue-rotate(155deg) brightness(1.18)',
  fire:'sepia(.85) saturate(3.4) hue-rotate(330deg)',
  lava:'sepia(.8) saturate(3.8) hue-rotate(330deg)',
  galaxy:'sepia(.7) saturate(2.1) hue-rotate(225deg)',
}

type ArtImage = { src: string; alt: string; filter?: string }
export function artImages(art: ArtSubject, mutation: string | undefined, cached: boolean, bases = hasCatalogArt ? artBases : [catalogPrefix]): ArtImage[] {
  const id = typeof art === 'number' ? art : art.art
  const legacy = legacyArt[id]
  const selected = mutation ?? (typeof art === 'number' ? '' : art.mutation) ?? ''
  const images: ArtImage[] = []
  if (cached && typeof art !== 'number') {
    // Older nicknamed items kept the illustration index but lost the original picker name.
    const name = art.catalogName ?? legacy?.[0]
    if (name) {
      const base = catalogFile(art.game, name)
      const variant = catalogFile(art.game, name, selected)
      if (variant && variant !== base) {
        for (const prefix of bases) images.push({ src: prefix + variant, alt: name + ' · ' + selected })
      }
      if (base) {
        for (const prefix of bases) images.push({ src: prefix + base, alt: name })
      }
    }
  }
  images.push(legacy
    ? { src: '/art/' + legacy[1] + '.png', alt: legacy[0], filter: tints[selected.toLowerCase()] }
    : { src: '/art/catalog-placeholder.svg', alt: 'Catalog artwork unavailable' })
  return images
}
