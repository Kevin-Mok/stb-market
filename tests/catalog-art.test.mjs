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
      assert.match(src, /^\/catalog-art\/[^?#]+\.webp$/)
      files.add(src)
      assert.equal(artImages({ ...item, name: 'My listing' }, undefined, true)[0].src, src)
    }
  }
  assert.equal(files.size, 363)
  assert.equal(catalogArtUrl('stb', 'Strawberry Elephant'), '/catalog-art/stb/strawberry-elephant.webp')
  assert.equal(catalogArtUrl('go-up', 'Strawberry Elephant'), '/catalog-art/goup/strawberry-elephant.webp')
  assert.equal(catalogArtUrl('stb', 'Ball Rot'), '/catalog-art/stb-m/295/default.webp')
  assert.equal(catalogArtUrl('stb', 'Mundialo Campiono'), '/catalog-art/stb-m/306/football.webp')
  assert.equal(catalogArtUrl('stb', 'Tralalero Tralala'), '/catalog-art/stb/tralalero-tralala.webp')
})

test('recorded mutations use their own files and unrecorded mutations keep the original base image', () => {
  assert.equal(catalogArtUrl('go-up', 'Devil Centipede', 'Black & White'), '/catalog-art/goup-m/209/black-white.webp')
  assert.equal(catalogArtUrl('stb', 'Skibidi Toilet', 'Bee'), '/catalog-art/stb-m/150/honey.webp')
  assert.equal(catalogArtUrl('stb', 'Skibidi Toilet', 'Rainbow'), '/catalog-art/stb/skibidi-toilet.webp')
  const item = { game: 'stb', catalogName: 'Mobytron', name: 'My catch', art: 99, mutation: 'Rainbow' }
  assert.deepEqual(artImages(item, undefined, true).map(i => i.src), [
    '/catalog-art/stb-rainbow/mobytron.webp', '/catalog-art/stb/mobytron.webp', '/art/catalog-placeholder.svg',
  ])
  assert.equal(artImages(item, 'Unseen', true)[0].src, '/catalog-art/stb/mobytron.webp')
  assert.equal(artImages(item, undefined, false)[0].src, '/art/catalog-placeholder.svg')
})

test('legacy nicknames retain an identifiable original subject and unresolved placeholders stay generic', () => {
  const named = { game: 'go-up', name: 'My renamed catch', art: 11 }
  assert.equal(artImages(named, undefined, true)[0].src, '/catalog-art/goup/kitsune.webp')
  assert.equal(artImages(named, undefined, false)[0].src, '/art/kitsune.png')
  assert.equal(artImages({ ...named, name: 'Kitsune', art: 99 }, undefined, true)[0].src, '/art/catalog-placeholder.svg')
  assert.equal(artImages({ ...named, game: 'stb', art: 15 }, undefined, true)[0].src, '/art/catalog-placeholder.svg')
})
