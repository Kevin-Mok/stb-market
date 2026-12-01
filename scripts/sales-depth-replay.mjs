// Run against a local demo with node --experimental-strip-types scripts/sales-depth-replay.mjs.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { decode, storageKey } from '../src/store.ts'

const base = new URL(process.env.DEMO_URL || 'http://127.0.0.1:5173')
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(base.hostname))
const log = text => console.log((process.argv.includes('--plain') ? '' : '🧪 ') + text)
const now = Date.UTC(2026, 11, 1, 12)
const day = 86_400_000
const usd = value => value.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
const firstAmount = text => Number(text.match(/\$([\d,]+\.\d\d)/)[1].replaceAll(',', ''))
const browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] })
try {
  for (const width of [1440, 390]) {
    const mobile = width === 390
    const ctx = await browser.newContext({ viewport: { width, height: mobile ? 844 : 900 }, hasTouch: mobile })
    const errors = []
    await ctx.route('**/*', route => {
      if (new URL(route.request().url()).origin === base.origin) return route.continue()
      errors.push('Unexpected network request: ' + route.request().url())
      return route.abort()
    })
    const page = await ctx.newPage()
    await page.clock.setFixedTime(new Date(now))
    page.setDefaultTimeout(6500)
    page.on('pageerror', e => errors.push(e.message))
    const visit = path => page.goto(new URL(path, base).href)
    const button = name => page.getByRole('button', { name, exact: true })
    const cards = page.locator('.mk-comp-card')
    const compCount = page.locator('.mk-comps-tools span').first()
    const compPages = page.getByRole('navigation', { name: 'Sold comp pages' })
    const dialog = page.getByRole('dialog', { name: 'Sold comp', exact: true })
    async function checkSellerProfile(game, sale) {
      const path = '/sold/' + game + '?comp=' + encodeURIComponent(sale.id)
      await visit(path)
      await dialog.waitFor()
      const seller = dialog.getByRole('link', { name: 'View profile', exact: true })
      assert.equal(await seller.count(), 1, 'The sold comp links to its seller’s public profile')
      assert.equal(await seller.getAttribute('href'), '/seller/' + encodeURIComponent(sale.owner))
      if (mobile) await seller.tap()
      else await seller.press('Enter')
      const profile = page.getByRole('dialog', { name: 'Seller Profile' })
      await profile.waitFor()
      assert.ok((await profile.locator('.trader-id').innerText()).includes('@' + sale.owner + ' · Demo member'))
      assert.equal(await profile.getByRole('region', { name: 'Recent sales' }).count(), 1)
      if (mobile) await profile.getByRole('button', { name: 'Close', exact: true }).tap()
      else await page.keyboard.press('Escape')
      await page.waitForURL(base.origin + path)
      assert.ok((await dialog.locator('.mk-history-sale').innerText()).includes(usd(sale.price)))
    }
    async function enter(role) {
      await visit('/account')
      await page.getByRole('button', { name: new RegExp('Continue as demo ' + role) }).click()
      await page.waitForURL(role === 'seller' ? '**/dashboard' : '**/market/stb')
    }
    async function filter(name) {
      if (mobile) await page.getByRole('button', { name: /Filters/ }).click()
      await button(name).click()
      if (mobile) await button('Show results').click()
    }
    await visit('/sold/stb')
    await compCount.waitFor()
    const data = decode(await page.evaluate(key => localStorage.getItem(key), storageKey))
    const items = new Map(data.items.map(i => [i.id, i]))
    const signedSales = role => data.sales.filter(s => s.owner === role).sort((a,b) => b.date.localeCompare(a.date))
    for (const game of ['stb', 'go-up']) {
      await visit('/sold/' + game)
      const gameSales = data.sales.filter(sale => items.get(sale.itemId)?.game === game)
      const singles = gameSales.filter(sale => sale.kind === 'single')
      assert.ok(singles.length > 1200, 'Both Sold Comps feeds contain recent and historical sales')
      assert.ok((await compCount.innerText()).includes(singles.length.toLocaleString('en-US') + ' sold comps'))
      assert.equal(await cards.count(), 24)
      assert.equal(await page.locator('.mk-comp-grid').evaluate(grid => getComputedStyle(grid).gridTemplateColumns.split(' ').length), mobile ? 1 : 4)
      const first = await cards.first().innerText()
      await compPages.getByRole('button', { name: 'Next' }).click()
      assert.match(await compPages.innerText(), /Page 2 of /i)
      assert.notEqual(await cards.first().innerText(), first)
      const sort = page.getByLabel('Sort sold comps')
      for (const [label, direction] of [['Highest price', -1], ['Lowest price', 1]]) {
        await sort.selectOption(label)
        const actual = (await page.locator('.mk-sale-line').allTextContents()).map(firstAmount)
        const expected = singles.map(s => s.price).sort((a, b) => direction * (a - b)).slice(0, 24)
        assert.deepEqual(actual, expected)
        assert.match(await compPages.innerText(), /Page 1 of /i)
      }
      await compPages.getByRole('button', { name: 'Next' }).click()
      await filter('Verified')
      assert.match(await compPages.innerText(), /Page 1 of /i)
      assert.ok((await compCount.innerText()).includes(singles.filter(s => s.verified).length.toLocaleString('en-US')))
      await filter('Clear filters')
      for (const [type, label] of [['bundle', 'Bundle'], ['base', 'Full base']]) {
        await filter(label)
        const group = gameSales.filter(s => s.kind === type)
        assert.ok(group.length > 50)
        assert.ok((await compCount.innerText()).includes(group.length.toLocaleString('en-US')))
        await cards.first().getByRole('button').click()
        await dialog.getByRole('heading', { name: /Items in this sale/i }).waitFor()
        const id = new URL(page.url()).searchParams.get('comp')
        const chosen = group.find(s => s.id === id)
        assert.ok(chosen.itemIds.length >= 2)
        const soldItems = dialog.locator('section').filter({ has: page.getByRole('heading', { name: 'Items in this sale' }) })
        assert.equal(await dialog.getByRole('heading', { name: /Price trend/ }).count(), 0, 'Group totals must not show single-item pricing')
        assert.equal(await dialog.locator('.mk-history-lock, [data-chart], .mk-asking-listings').count(), 0)
        assert.ok((await dialog.locator('.mk-history-sale').innerText()).includes(usd(chosen.price)))
        const names = await soldItems.locator('li strong').allTextContents()
        const firstItem = items.get(chosen.itemIds[0])
        const firstRow = await soldItems.locator('li').first().innerText()
        assert.ok(firstRow.includes(firstItem.mutation) && firstRow.includes('LVL ' + firstItem.level))
        assert.ok(names.length <= 6)
        const more = soldItems.getByRole('button', { name: 'Next' })
        while (await more.count() && await more.isEnabled()) {
          await more.click()
          names.push(...await soldItems.locator('li strong').allTextContents())
        }
        assert.deepEqual(names, chosen.itemIds.map(id => items.get(id).name))
        assert.match(await soldItems.innerText(), /whole (bundle|base)/i)
        await button('Close sold comp').click()
        await dialog.waitFor({ state: 'hidden' })
        const extraName = items.get(chosen.itemIds[1]).name
        const includesName = s => (s.itemIds ?? [s.itemId]).some(id =>
          items.get(id).name.toLowerCase().includes(extraName.toLowerCase()))
        if (mobile) await page.getByRole('button', { name: /Filters/ }).click()
        await page.getByPlaceholder('Search by name').fill(extraName)
        if (mobile) await button('Show results').click()
        assert.equal(await compCount.innerText(), group.filter(includesName).length.toLocaleString('en-US') + ' sold comps')
        await filter('Clear filters')
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      const record = gameSales.find(s => s.kind === (game === 'stb' ? 'single' : 'bundle'))
      await checkSellerProfile(game, record)
      await button('Close sold comp').click()
      await dialog.waitFor({ state: 'hidden' })
      log(width + 'px ' + game + ' · ' + singles.length + ' singles, page bounds, both price orders, source and group contents')
    }
    await page.getByRole('button', { name: /Report a sale/ }).click()
    await page.waitForURL('**/account')
    await enter('seller')
    await visit('/sold/stb')
    await page.getByRole('button', { name: /Report a sale/ }).click()
    await page.getByRole('heading', { name: 'Sold History' }).waitFor()
    const range = page.getByLabel('Date range')
    const history = page.locator('.sd-sales-count')
    const sellerPages = page.getByRole('navigation', { name: 'Sold history pages' })
    const seller = signedSales('seller')
    const lastDays = (sales, days) => sales.filter(s => Date.parse(s.date) >= now - days * day)
    assert.equal(await range.inputValue(), '30')
    assert.ok((await history.innerText()).includes(lastDays(seller, 30).length + ' sales'))
    assert.equal(await page.locator('tbody tr').count(), 12)
    assert.ok(await page.locator('.sd-sales .sd-scroll').evaluate(container =>
      container.scrollWidth <= container.clientWidth + 1), 'Sale prices should be visible without horizontal scrolling')
    const firstRows = await page.locator('tbody').innerText()
    await sellerPages.getByRole('button', { name: 'Next' }).click()
    assert.notEqual(await page.locator('tbody').innerText(), firstRows)
    await range.selectOption('7')
    assert.ok((await history.innerText()).includes(lastDays(seller, 7).length + ' sales'))
    assert.match(await sellerPages.innerText(), /Page 1 of /i)
    await range.selectOption('90')
    assert.ok((await history.innerText()).includes(lastDays(seller, 90).length + ' sales'))
    await button('Export CSV').click()
    await page.getByRole('dialog', { name: 'Gold Status' }).getByRole('button', { name: 'View membership perks' }).click()
    await button('Preview Gold locally').click()
    await visit('/dashboard/sales')
    await range.selectOption('all')
    const downloading = page.waitForEvent('download')
    await button('Export CSV').click()
    const download = await downloading
    assert.equal(download.suggestedFilename(), 'sold-history.csv')
    const csv = (await readFile(await download.path(), 'utf8')).trim().split(/\r?\n/)
    assert.equal(csv.length, seller.length + 1)
    for (const [index, sale] of seller.entries()) {
      assert.ok(csv[index + 1].includes('"' + items.get(sale.itemId).name.replaceAll('"', '""') + '"'))
      assert.ok(csv[index + 1].endsWith(',"' + sale.price + '"'))
    }
    // Choose a chart with multiple sales on one day so plotting individual sales cannot pass.
    const cutoff = Math.floor(now / day) * day - 13 * day
    const groups = new Map()
    for (const sale of data.sales) {
      if (sale.kind !== 'single' || Date.parse(sale.date) < cutoff || Date.parse(sale.date) > now) continue
      const item = items.get(sale.itemId)
      const key = item.game + '/' + item.name
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(sale)
    }
    const group = [...groups.values()].sort((a, b) => b.length - a.length)
      .find(sales => new Set(sales.map(s => s.date.slice(0, 10))).size < sales.length)
    const sale = group[0]
    const item = items.get(sale.itemId)
    await visit('/sold/' + item.game + '?comp=' + encodeURIComponent(sale.id))
    const chart = dialog.locator('[data-chart]')
    await chart.locator('summary').click()
    async function verifyChart(sales) {
      const days = new Map()
      for (const s of sales) {
        const key = s.date.slice(0, 10)
        const bucket = days.get(key) || []
        bucket.push(s.price)
        days.set(key, bucket)
      }
      const labels = await chart.locator('li').allTextContents()
      assert.equal(labels.length, days.size)
      assert.equal(await chart.locator('circle').count(), days.size)
      assert.ok(days.size <= 14)
      for (const [date, prices] of days) {
        const average = prices.reduce((sum, price) => sum + price, 0) / prices.length
        assert.ok(labels.includes(date + ' · ' + usd(average) + ' · ' + prices.length + (prices.length === 1 ? ' sale' : ' sales')))
      }
    }
    async function verifyComparisons(exact) {
      const scoped = group.filter(s => !exact || items.get(s.itemId).mutation === item.mutation)
      const listings = data.items.filter(i => i.game === item.game && i.name === item.name && i.status === 'listed' &&
        (!i.kind || i.kind === 'Single Item') && (!exact || i.mutation === item.mutation))
      const series = [scoped.filter(s => s.verified), scoped.filter(s => !s.verified), listings.filter(i => i.mode === 'sale')]
      assert.ok((await dialog.locator('.mk-asking-listings h3').innerText()).includes(listings.length + ' listed'))
      for (const [index, rows] of series.entries()) {
        const cell = dialog.locator('.mk-history-metrics > div').nth(index)
        const prices = rows.map(row => row.price).sort((a,b) => a - b)
        if (!prices.length) {
          assert.match(await cell.innerText(), /None yet/)
          continue
        }
        const middle = Math.floor(prices.length / 2)
        const median = prices.length % 2 ? prices[middle] : (prices[middle - 1] + prices[middle]) / 2
        assert.equal(await cell.locator('b').innerText(), usd(median))
        const noun = index === 2 ? 'listing' : 'sale'
        if (prices.length === 1) assert.ok((await cell.innerText()).includes('1 ' + noun))
        else {
          assert.ok((await cell.innerText()).includes('Median of ' + prices.length + ' ' + noun + 's'))
          assert.ok((await cell.innerText()).includes(usd(prices[0]) + ' to ' + usd(prices.at(-1))))
        }
      }
    }
    await verifyComparisons(false)
    await verifyChart(group)
    await dialog.getByRole('button', { name: item.mutation + ' only' }).click()
    await verifyComparisons(true)
    await verifyChart(group.filter(s => items.get(s.itemId).mutation === item.mutation))
    await button('All mutations').click()
    const related = dialog.locator('.mk-related-comps')
    const active = dialog.locator('.mk-asking-listings')
    const relatedRows = related.locator('.mk-history-rows > button')
    const askingRows = active.locator('.mk-history-rows > button')
    assert.equal(await relatedRows.count(), Math.min(6, group.length - 1))
    assert.ok(await askingRows.count() > 0 && await askingRows.count() <= 6)
    const nextRelated = related.getByRole('button', { name: 'Next' })
    if (await nextRelated.count()) await nextRelated.click()
    await relatedRows.first().click()
    const relatedId = new URL(page.url()).searchParams.get('comp')
    assert.ok(relatedId !== sale.id && group.some(s => s.id === relatedId))
    assert.ok((await askingRows.first().innerText()).includes(item.name))
    await askingRows.first().click()
    await page.waitForURL('**/listing/*')
    assert.equal(items.get(decodeURIComponent(new URL(page.url()).pathname.split('/').pop())).name, item.name)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await enter('buyer')
    await visit('/dashboard/sales')
    const own = lastDays(signedSales('buyer'), 30)
    assert.equal(await page.locator('tbody tr').count(), Math.min(12, own.length))
    for (const [index, s] of own.slice(0, 12).entries()) {
      const row = await page.locator('tbody tr').nth(index).innerText()
      assert.ok(row.includes(items.get(s.itemId).name) && row.includes(usd(s.price)))
    }
    await button('Export CSV').click()
    await page.getByRole('dialog', { name: 'Gold Status' }).waitFor()
    await visit('/sold/' + item.game + '?comp=' + encodeURIComponent(sale.id))
    await dialog.getByText('Price charts come with Silver.').waitFor()
    assert.equal(await chart.count(), 0)
    assert.deepEqual(errors, [])
    log(width + 'px · ' + seller.length + ' owned sales, filtered history, full CSV, Gold daily chart, member roles and responsive layout')
    await ctx.close()
  }
} finally {
  await browser.close()
}
