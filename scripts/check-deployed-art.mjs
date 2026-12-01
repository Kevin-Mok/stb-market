import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const site = 'https://stb-market.vercel.app'
const originals = 'https://www.rotfinders.com/assets/rots/'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const checks = [
    ['/market/stb', '.mk-grid .mk-art-bed > .item-art', 'stb'],
    ['/market/go-up', '.mk-grid .mk-art-bed > .item-art', 'goup'],
    ['/giveaways', '.pub-give-card img', 'stb-rainbow/mobytron.webp'],
  ]
  for (const [route, selector, source] of checks) {
    await page.goto(site + route, { waitUntil: 'domcontentloaded' })
    const image = page.locator(selector).first()
    const url = await image.evaluate(async img => {
      await img.decode()
      if (!img.naturalWidth) throw new Error('The artwork is empty')
      return img.currentSrc
    })
    const matches = source.endsWith('.webp')
      ? url === originals + source
      : url.startsWith(originals + source + '/') || url.startsWith(originals + source + '-')
    assert.ok(matches, route + ' rendered ' + url)
    console.log((process.argv.includes('--plain') ? '' : '🖼️ ') + route + ' loaded ' + url)
  }
} finally {
  await browser.close()
}
