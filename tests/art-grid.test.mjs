import assert from 'node:assert/strict'
import test from 'node:test'
import { sourcePixelSize } from '../scripts/art-grid.mjs'

function checker(step, offset = 0) {
  const size = 36
  const pixels = Buffer.alloc(size * size * 4)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const value = ((Math.floor((x + offset) / step) + Math.floor((y + offset) / step)) % 2) * 255
    pixels.set([value, value, value, 255], (y * size + x) * 4)
  }
  return sourcePixelSize(pixels, size)
}
test('recovers aligned duplicated and triplicated texels', () => {
  assert.equal(checker(2), 2)
  assert.equal(checker(3), 3)
})
test('keeps unreplicated and offset patterns at supplied resolution', () => {
  assert.equal(checker(1), 1)
  assert.equal(checker(2, 1), 1)
})
