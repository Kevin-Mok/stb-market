import test from 'node:test'
import assert from 'node:assert/strict'
import { catalogArtUrl, artImages } from '../src/catalogArt.ts'
import { inventoryCatalog } from '../src/inventoryCatalog.ts'

test('every picker item has game-specific artwork and keeps its identity after a nickname change', () => {
  const files = new Set()
  for (const [game, expectedCount] of [['stb', 202], ['go-up', 161]]) {
    const items = inventoryCatalog(game)
    assert.equal(items.length, expectedCount)
    for (const item of items) {
      assert.equal(item.catalogName, item.name)
      const src = catalogArtUrl(game, item.name)
      assert.match(src, /^\/art\/hd\/[^?#]+\.webp$/)
      files.add(src)
      assert.equal(artImages({ ...item, name: 'My listing' }, undefined, true)[0].src, src)
    }
  }
  assert.equal(files.size, 363)
  assert.equal(catalogArtUrl('stb', 'Strawberry Elephant'), '/art/hd/stb/strawberry-elephant.webp')
  assert.equal(catalogArtUrl('go-up', 'Strawberry Elephant'), '/art/hd/goup/strawberry-elephant.webp')
  assert.equal(catalogArtUrl('stb', 'Ball Rot'), '/art/hd/stb-m/295/default.webp')
  assert.equal(catalogArtUrl('stb', 'Mundialo Campiono'), '/art/hd/stb-m/306/football.webp')
  assert.equal(catalogArtUrl('stb', 'Tralalero Tralala'), '/art/hd/stb/tralalero-tralala.webp')
})

test('recorded mutations use their own files and unrecorded mutations keep the original base image', () => {
  assert.equal(catalogArtUrl('go-up', 'Devil Centipede', 'Black & White'), '/art/hd/goup-m/209/black-white.webp')
  assert.equal(catalogArtUrl('stb', 'Skibidi Toilet', 'Bee'), '/art/hd/stb-m/150/honey.webp')
  assert.equal(catalogArtUrl('stb', 'Skibidi Toilet', 'Rainbow'), '/art/hd/stb/skibidi-toilet.webp')
  const item = { game: 'stb', catalogName: 'Mobytron', name: 'My catch', art: 99, mutation: 'Rainbow' }
  assert.deepEqual(artImages(item, undefined, true).map(i => i.src), [
    '/art/hd/stb-rainbow/mobytron.webp', '/art/hd/stb/mobytron.webp', '/art/catalog-placeholder.svg',
  ])
  assert.equal(artImages(item, 'Unseen', true)[0].src, '/art/hd/stb/mobytron.webp')
  assert.equal(artImages(item, undefined, false)[0].src, '/art/catalog-placeholder.svg')
})

for (const [name, mutation, variant, base] of [
  ['Cannelloni Dragoni', 'Christmas', 'stb-m/69/christmas.webp', 'stb/cannelloni-dragoni.webp'],
  ['Marionarch', 'Aqua', 'stb-m/345/aqua.webp', 'stb/marionarch.webp'],
  ['Sunculus Ferris', 'Gothic', 'stb-m/296/gothic.webp', 'stb/sunculus-ferris.webp'],
]) {
  test(`${mutation} ${name} uses its giveaway render with the base character as fallback`, () => {
    const item = { game: 'stb', catalogName: name, name: 'My listing', mutation, art: 99 }
    const expected = ['/art/hd/' + variant, '/art/hd/' + base, '/art/catalog-placeholder.svg']
    assert.equal(catalogArtUrl('stb', name, mutation), expected[0])
    assert.deepEqual(artImages(item, undefined, true).map(image => image.src), expected)
    assert.equal(artImages({ ...item, mutation: 'Default' }, mutation, true)[0].src, expected[0])
  })
}

test('legacy nicknames retain an identifiable original subject and unresolved placeholders stay generic', () => {
  const named = { game: 'go-up', name: 'My renamed catch', art: 11 }
  assert.equal(artImages(named, undefined, true)[0].src, '/art/hd/goup/kitsune.webp')
  assert.equal(artImages(named, undefined, false)[0].src, '/art/kitsune.png')
  assert.equal(artImages({ ...named, name: 'Kitsune', art: 99 }, undefined, true)[0].src, '/art/catalog-placeholder.svg')
  assert.equal(artImages({ ...named, game: 'stb', art: 15 }, undefined, true)[0].src, '/art/catalog-placeholder.svg')
})


test('an exact mutation uses bundled HD, then its original before falling back to the base character', () => {
  const original = 'https://www.rotfinders.com/assets/rots/'
  const item = { game: 'stb', name: 'Skibidi Toilet', catalogName: 'Skibidi Toilet', art: 9, mutation: 'Magical' }
  const sources = artImages(item, undefined, true, ['/art/hd/', original]).map(image => image.src)
  assert.deepEqual(sources, [
    '/art/hd/stb-m/150/magical.webp', original + 'stb-m/150/magical.webp',
    '/art/hd/stb/skibidi-toilet.webp', original + 'stb/skibidi-toilet.webp', '/art/skibidi-toilet.png',
  ])
  assert.equal(artImages(item, undefined, true, ['/catalog-art/'])[0].src, '/catalog-art/stb-m/150/magical.webp')
})
