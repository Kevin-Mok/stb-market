import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = new URL(process.env.DEMO_URL || 'http://127.0.0.1:5173')
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(base.hostname))
const names = ['Rainbow Mobytron', 'Christmas Cannelloni Dragoni', 'Aqua Marionarch', 'Gothic Sunculus Ferris',
  '7 Days Of Gold Status', 'Discord Nitro', '1 Free Middleman Token', '1 Free Bump', '+1 Listing Slot', 'A Base Paint']
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const width of [1440, 390]) {
    const phone = width === 390
    const page = await browser.newPage({ viewport: { width, height: phone ? 844 : 900 }, hasTouch: phone })
    page.setDefaultTimeout(4500)
    await page.route('**/*', route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort())
    await page.goto(base.href)
    await page.getByRole('button', { name: 'Explore as a guest' }).click()
    const strip = page.getByRole('list', { name: 'Day 1 prize preview' })
    assert.equal(await strip.getByRole('listitem').count(), 4, 'home previews the first four Day 1 prizes')
    const more = page.getByRole('link', { name: '+6 more', exact: true })
    if (phone) await more.tap()
    else { await more.focus(); await page.keyboard.press('Enter') }
    await page.waitForURL(base.origin + '/advent')
    const dialog = page.getByRole('dialog', { name: '25 Days of Giveaways' })
    const toggle = dialog.getByRole('button', { name: '+ 9 more prizes' })
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
    const roster = dialog.getByRole('list', { name: 'Day 1 prizes' })
    assert.equal(await roster.getByRole('listitem').count(), 1)
    if (phone) await toggle.tap()
    else { await toggle.focus(); await page.keyboard.press('Space') }
    const rows = roster.getByRole('listitem')
    assert.equal(await rows.count(), 10)
    for (let n = 0; n < names.length; n++) await rows.nth(n).getByText(names[n], { exact: true }).waitFor()
    const sources = await roster.locator('img').evaluateAll(async images => Promise.all(images.map(async image => {
      await image.decode()
      return [new URL(image.currentSrc).pathname, image.naturalWidth, image.naturalHeight]
    })))
    assert.equal(new Set(sources.map(([url]) => url)).size, 10)
    assert.ok(sources.every(([url, w, h]) => url.startsWith('/art/hd/') && w === 1080 && h === 1080))
    assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth), 'the expanded calendar fits the viewport')
    await dialog.getByRole('button', { name: 'Show less' }).click()
    assert.equal(await rows.count(), 1)
    await dialog.getByRole('button', { name: /^Day 2 ·/ }).click()
    await dialog.getByText('Opens December 2.', { exact: true }).waitFor()
    assert.equal(await dialog.getByRole('list', { name: 'Day 1 prizes' }).count(), 0)
    await dialog.getByRole('button', { name: /^Day 1 ·/ }).click()
    await page.keyboard.press('Escape'); await page.waitForURL(base.origin + '/')
    console.log((process.argv.includes('--plain') ? '' : '🎁 ') + width + 'px · four prizes, ten unique 1080px images, expand/collapse, locked day and return passed')
    await page.close()
  }
} finally { await browser.close() }
