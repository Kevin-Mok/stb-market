// Exercise the production bundle in disposable Chrome contexts.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const base = 'http://127.0.0.1:' + server.httpServer.address().port
const plain = process.argv.includes('--plain')
const log = (t) => console.log((plain ? '' : '🧪 ') + t)
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  for (const width of [1440, 390]) {
    const ctx = await browser.newContext({
      viewport: { width, height: width === 390 ? 844 : 900 },
      hasTouch: width === 390,
      serviceWorkers: 'block',
    })
    const blocked = [],
      errors = []
    await ctx.route('**/*', (route) => {
      if (new URL(route.request().url()).origin === base) return route.continue()
      blocked.push(route.request().url())
      return route.abort()
    })
    const page = await ctx.newPage()
    page.setDefaultTimeout(6500)
    page.on('pageerror', (err) => errors.push(err.message))
    const visit = (p) => page.goto(base + p),
      button = (name) => page.getByRole('button', { name, exact: true })
    const assertArt = async () =>
      assert.equal(
        await page.locator('img').evaluateAll((imgs) => imgs.every((img) => img.complete && img.naturalWidth > 0)),
        true,
      )
    const signIn = async (role) => {
      await visit('/account')
      await button('Continue as demo ' + role + ' →').click()
    }
    const name = 'Replay ' + width,
      message = 'Is ' + name + ' still available?',
      game = width === 1440 ? 'stb' : 'go-up'
    await visit('/')
    await button('Explore as a guest').click()
    await signIn('seller')
    await visit('/dashboard/inventory/add')
    await button(width === 1440 ? 'Steal the Brainrot' : 'Go Up').click()
    // Follow the selected catalog illustration through a nickname, wishlist, detail and download.
    const wizard = page.getByRole('dialog')
    await wizard
      .getByRole('button', { name: width === 1440 ? /Skibidi Toilet/ : /Kitsune/ })
      .first()
      .click()
    await wizard
      .locator('.sd-mutations button')
      .filter({ hasText: /^Gold$/ })
      .click()
    await wizard.locator('.sd-choices button').first().click()
    await wizard.getByRole('button', { name: 'Lock in traits', exact: true }).click()
    await page.getByLabel('Item level', { exact: true }).fill('22')
    await wizard.getByRole('button', { name: 'Lock in level', exact: true }).click()
    const art = await wizard
      .locator('.sd-review img')
      .first()
      .evaluate((img) => [img.getAttribute('src'), img.style.filter])
    await wizard.locator('input[type=file]').setInputFiles('public/art/kitsune.png')
    await wizard.getByText('Photos added to this draft.').waitFor()
    await wizard.getByRole('button', { name: 'Done', exact: true }).click()
    await page.getByLabel('Item name').fill(name)
    await button('Save to Inventory').click()
    const card = page.locator('article').filter({ has: page.getByRole('heading', { name, exact: true }) })
    await card.getByRole('button', { name: 'Publish', exact: true }).click()
    await page.getByLabel('Price ($)', { exact: true }).fill('123.45')
    await button('Publish listing').click()
    log(width + 'px · seller intake and publication')
    await signIn('buyer')
    await visit('/wishlist/my-wishlist')
    assert.deepEqual(await page.locator('.mk-wish-tabs button').allInnerTexts(), width === 390
      ? ['Saved','Wishlist','Matches','Following'] : ['Saved Listings','My Wishlist','Matches','Following'])
    await page.getByLabel('Game', { exact: true }).selectOption(game)
    await page.getByLabel('Brainrot name').fill(name)
    await button('Add to wishlist').click()
    await button('Matches').click()
    await button('View ' + name).waitFor()
    await visit('/market/' + game)
    const search = page.getByRole('textbox', { name: 'Marketplace search' })
    await search.fill(name)
    await search.press('Enter')
    const listing = page
      .locator('.mk-grid')
      .getByRole('button', { name: 'View ' + name, exact: true })
      .last()
    await listing.waitFor()
    assert.deepEqual(
      await listing.locator('.mk-art-bed > .item-art').evaluate((img) => [img.getAttribute('src'), img.style.filter]),
      art,
    )
    await listing.click()
    const dialog = page.getByRole('dialog')
    assert.deepEqual(
      await dialog.locator('.mk-detail-art img').evaluate((img) => [img.getAttribute('src'), img.style.filter]),
      art,
    )
    await dialog.getByRole('button', { name: 'Discord Listing Card' }).click()
    const download = dialog.getByRole('link', { name: 'Save item illustration' })
    assert.equal(await download.getAttribute('href'), art[0])
    assert.equal(await download.getAttribute('download'), name + art[0].slice(art[0].lastIndexOf('.')))
    const fullArtwork = dialog.getByRole('link', { name: /Open full-size artwork/ })
    assert.equal(await fullArtwork.getAttribute('href'), await download.getAttribute('href'))
    await dialog.getByRole('button', { name: 'Show listing photo 1' }).click()
    assert.equal(await fullArtwork.count(), 0)
    assert.ok(
      await dialog
        .locator('.listing-photo')
        .evaluate((img) => img.src.startsWith('data:image/webp;base64,') && img.naturalWidth > 0),
    )
    await dialog.getByRole('button', { name: 'Catalog', exact: true }).click()
    assert.equal(await fullArtwork.getAttribute('href'), art[0])
    await dialog.getByRole('button', { name: 'Message', exact: true }).click()
    await page.getByLabel('Message to seller').fill(message)
    await button('Send message').click()
    await page.getByText('Sent to seller in the local inbox.').waitFor()
    await signIn('seller')
    await visit('/inbox')
    const conversationSearch = page.getByRole('searchbox', { name: 'Search conversations' })
    await conversationSearch.fill('unmatched-conversation-fixture')
    await page.getByText('No matching conversations.').waitFor()
    await conversationSearch.fill(name)
    await page.getByRole('button', { name: new RegExp(name) }).click()
    await page.locator('.bubble').filter({ hasText: message }).waitFor()
    if (width === 390) {
      await button('← Conversations').click()
      await conversationSearch.waitFor({state:'visible'})
      assert.equal(await conversationSearch.inputValue(),name)
    }
    await visit('/dashboard/inventory')
    await card.getByRole('button', { name: 'Record sale', exact: true }).click()
    await page.getByLabel('Sale price ($)').fill('119')
    await page.getByRole('dialog').getByRole('button', { name: 'Record sale', exact: true }).click()
    await visit('/dashboard/sales')
    await page.getByRole('row').filter({ hasText: name }).waitFor()
    await page.reload()
    await page.getByRole('row').filter({ hasText: name }).waitFor()
    log(width + 'px · wishlist match, search, consistent art, message delivery and persisted sale')
    await signIn('buyer')
    await visit('/wishlist/matches')
    assert.equal(await button('View ' + name).count(), 0)
    await visit('/dashboard/inventory')
    assert.equal(await card.count(), 0)
    for (const p of [
      '/',
      '/market/stb',
      '/market/go-up',
      '/sold/stb',
      '/sold/go-up',
      '/listing/fixture-0',
      '/wishlist',
      '/inbox',
      '/members',
      '/leaderboard',
      '/shop',
      '/giveaways',
      '/communities',
      '/middleman',
      '/faq',
      '/promos',
      '/academy',
    ]) {
      await visit(p)
      await page.locator('main').first().waitFor()
      await page.evaluate(async () => {
        await document.fonts.ready
        for (const image of document.images) image.loading = 'eager'
        await Promise.all([...document.images].map((i) => i.decode().catch(() => {})))
      })
      await assertArt()
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        false,
        p + ' overflow',
      )
    }
    await visit('/account')
    await button('Reset local data').click()
    await button('Confirm reset').click()
    await button('Explore as a guest').click()
    await signIn('seller')
    await visit('/inbox')
    await page.getByText(/No messages yet/).waitFor()
    await visit('/dashboard/sales')
    assert.equal(await page.getByRole('row').filter({ hasText: name }).count(), 0)
    assert.deepEqual(errors, [])
    assert.deepEqual(blocked, [])
    log(width + 'px · isolation, reset, route widths and assets passed with external traffic blocked')
    await ctx.close()
  }
} finally {
  await browser?.close()
  await new Promise((done) => server.httpServer.close(done))
}
