import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const site = new URL(process.env.DEMO_URL || 'https://stb-market.vercel.app').origin
const hd = site + '/art/hd/'
const log = text => console.log((process.argv.includes('--plain') ? '' : '🖼️ ') + text)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  async function checkImage(selector, source) {
    const image = await page.locator(selector).first().evaluate(async img => {
      await img.decode()
      return { url: img.currentSrc, size: [img.naturalWidth, img.naturalHeight] }
    })
    const matches = source.endsWith('.webp') ? image.url === hd + source
      : image.url.startsWith(hd + source + '/') || image.url.startsWith(hd + source + '-')
    assert.ok(matches, page.url() + ' rendered ' + image.url)
    assert.deepEqual(image.size, [1080,1080], image.url)
    const response = await page.request.get(image.url)
    assert.ok(response.ok(), image.url)
    assert.match(response.headers()['content-type'] ?? '', /^image\/webp\b/)
    const bytes = await response.body()
    assert.equal(bytes.toString('ascii',0,4), 'RIFF')
    assert.equal(bytes.toString('ascii',8,12), 'WEBP')
    const file = new URL(image.url).pathname.slice('/art/hd/'.length)
    assert.match(file, /^(?:[a-z0-9_-]+\/)+[a-z0-9_-]+\.webp$/)
    const local = await readFile(new URL('../public/art/hd/' + file, import.meta.url))
    assert.ok(bytes.equals(local), 'Served artwork differs from this release: ' + file)
    log(new URL(page.url()).pathname + ' loaded ' + image.url + ' (1080×1080 WebP)')
    return { url: image.url, bytes }
  }
  const checks = [
    ['/market/stb', '.mk-grid .mk-art-bed > .item-art', 'stb'],
    ['/market/go-up', '.mk-grid .mk-art-bed > .item-art', 'goup'],
    ['/sold/stb', '.mk-comp-card .item-art', 'stb'],
    ['/sold/go-up', '.mk-comp-card .item-art', 'goup'],
    ['/members', '.pub-member-grid .profile-avatar img', 'stb/jetzilla.webp'],
    ['/giveaways', '.pub-give-card img', 'stb-rainbow/mobytron.webp'],
  ]
  for (const [route, selector, source] of checks) {
    await page.goto(site + route, { waitUntil: 'domcontentloaded' })
    const image = await checkImage(selector, source)
    if (route === '/market/stb') {
      await page.locator('.mk-grid .mk-card-link').first().click()
      await page.getByRole('button', { name: 'Discord Listing Card' }).click()
      const link = page.getByRole('link', { name: 'Save item illustration' })
      assert.equal(await link.evaluate(el => el.href), image.url)
      const pending = page.waitForEvent('download')
      await link.click()
      const download = await pending
      assert.ok(download.suggestedFilename().endsWith('.webp'))
      assert.ok((await readFile(await download.path())).equals(image.bytes), 'Downloaded artwork must match the displayed WebP')
      log('Listing download matched the displayed WebP byte for byte.')
    }
  }
  await page.goto(site + '/account?next=/dashboard/inventory/add')
  await page.getByRole('button', { name: /Continue as demo seller/ }).click()
  for (const [label, source] of [['Steal the Brainrot', 'stb'], ['Go Up', 'goup']]) {
    await page.getByRole('dialog').getByRole('button', { name: label, exact: true }).click()
    await checkImage('.sd-pick img', source)
  }
} finally {
  await browser.close()
}
