// Reconstruct clean illustration contours after the first pass has removed the native pixel grid.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir, rename, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'

export async function refineBatch(images, stage, convert, infer) {
  const input = join(stage, 'contours-in'), restored = join(stage, 'contours-out')
  await mkdir(input)
  await mkdir(restored)
  for (const [i, { source, softAlpha }] of images.entries()) {
    // 270 × 4 matches the final canvas, so there is no blur-producing resize after inference.
    await convert([source, '-filter', 'Lanczos', '-resize', '270x270', '-write', 'mpr:art',
      '-channel', 'RGBA', '-blur', '0x2', '+channel', '-alpha', 'off', 'mpr:art',
      '-compose', 'Over', '-composite', '-alpha', 'off', '-depth', '8', 'PNG24:' + join(input, i + '.png')])
    if (!softAlpha) {
      await convert([source, '-alpha', 'extract', '-filter', 'Lanczos', '-resize', '270x270',
        '-depth', '8', 'PNG24:' + join(input, i + '-mask.png')])
    }
  }
  await infer(input, restored, 'realesr-animevideov3')
  for (const [i, { source, target, softAlpha, lossless }] of images.entries()) {
    const mask = softAlpha ? [source, '-alpha', 'extract'] : [
      join(restored, i + '-mask.png'), '-channel', 'R', '-separate', '+channel', '-level', '1%,99%',
    ]
    const temp = target + '.' + randomUUID() + '.webp'
    await mkdir(dirname(target), { recursive: true })
    try {
      await convert([join(restored, i + '.png'), '(', ...mask, ')', '-compose', 'CopyOpacity', '-composite',
        '-strip', '-quality', '93', '-define', 'webp:alpha-quality=100', '-define', 'webp:method=4',
        ...(lossless ? ['-define', 'webp:lossless=true'] : []), temp])
      const { stdout } = await convert([temp, '-format', '%m %wx%h', 'info:'])
      assert.equal(stdout, 'WEBP 1080x1080', target)
      await rename(temp, target)
    } finally { await rm(temp, { force: true }) }
  }
}
