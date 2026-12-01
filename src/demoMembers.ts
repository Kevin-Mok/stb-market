export const DEMO_MEMBER_COUNT = 5_000

const familiar = [
  ['seller', ['TRX', 'Middlemen']], ['buyer', ['YGG']], ['Orbit', ['Staff', 'VBJ']],
  ['Nova', ['CLUB']], ['Frost', ['Middlemen', 'YGG']], ['Cinder', ['TRX']],
  ['Atlas', []], ['Comet', ['YGG']], ['Echo', []], ['Kite', ['TRX']], ['Ember', []],
] as const

const prefixes = (
  'Amber Arctic Ash Astral Autumn Azure Bamboo Birch Blazing Blue Bold Brass Bronze Cedar Cherry ' +
  'Chill Cinder Citron Cloud Clover Cobalt Comet Copper Coral Cosmic Crimson Crystal Cyan Dapper ' +
  'Dawn Distant Dusk Ember Fern Frost Fuzzy Gilded Ginger Glacial Golden Hazel Honey Indigo ' +
  'Ivory Jade Jasper Jolly Juniper Lilac Lunar Maple Marble Mellow Mint Moss Neon Night Nova ' +
  'Opal Peach Pearl Pepper Pine Pixel Plum Polar Prism Quiet Ruby Rust Sage Sandy Satin Scarlet ' +
  'Silver Solar Starry Tangerine Teal Velvet Violet Willow Winter'
).split(' ')
const suffixes = (
  'Acorn Alpaca Anchor Archer Aspen Atlas Badger Beacon Bear Beetle Berry Blade Blaze Bloom ' +
  'Bolt Brook Bubble Bunny Candle Canvas Canyon Carp Cedar Chime Chord Claw Clover Comet Compass ' +
  'Crane Crest Cricket Crow Crystal Dagger Delta Dove Drake Drift Drum Dune Eagle Echo Ember ' +
  'Falcon Feather Finch Flare Flint Fox Frog Gale Garnet Gecko Glade Glider Grove Gull Halo Hare ' +
  'Hawk Heron Hollow Jay Kite Koala Koi Lark Lynx Mantis Marlin Meteor Moon Moth Mouse Nova Oak ' +
  'Orbit Otter Owl Panda Peak Pearl Pike Piper Poppy Puma Quail Raven Ray Reef Ridge Robin Rook Rune'
).split(' ')

export function demoMemberAt(index: number): { id: string; name: string; tags: string[] } {
  if (!Number.isInteger(index) || index < 0 || index >= DEMO_MEMBER_COUNT) throw new RangeError('Invalid demo member index')
  const known = familiar[index]
  if (known) return { id: known[0], name: known[0], tags: [...known[1]] }
  // Walk distinct pairs in a stable order so adjacent public handles vary in both words.
  const number = index - familiar.length
  const prefix = number % prefixes.length
  const suffix = (Math.floor(number / prefixes.length) + prefix * 17) % suffixes.length
  const name = prefixes[prefix] + suffixes[suffix]
  const tags = index % 5 === 0 ? ['TRX'] : index % 7 === 0 ? ['YGG'] : []
  if (index % 137 === 0) tags.push('Middlemen')
  return { id: name, name, tags }
}
