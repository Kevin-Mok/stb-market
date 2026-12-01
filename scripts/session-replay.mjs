import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const origin = new URL(process.env.DEMO_URL || 'http://127.0.0.1:5173')
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname))
const log = (s) => console.log((process.argv.includes('--plain') ? '' : '🧭 ') + s)

;(async () => {
  const b = await chromium.launch({ channel: 'chrome' })
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
    p.setDefaultTimeout(5000)
    await p.goto(new URL('/?tour=1', origin).href)
    const dlg = p.getByRole('dialog')
    await dlg.getByRole('button', { name: "Let's go" }).click()
    for (let i = 0; i < 8; i++) await dlg.getByRole('button', { name: 'Next', exact: true }).click()
    await dlg.getByRole('heading', { name: 'Ready to start?' }).waitFor()
    await dlg.getByRole('button', { name: 'Sign in with Discord' }).click()
    log('Tour completed')
    await p.getByRole('button', { name: /Continue as demo seller/ }).click()
    const acc = p.getByRole('button', { name: 'Account menu' })
    await acc.click()
    await p.getByRole('button', { name: 'Edit', exact: true }).first().click()
    await p.getByRole('checkbox', { name: 'My Wishlist' }).check()
    await p.keyboard.press('Escape')
    await acc.click()
    await p.getByRole('link', { name: 'My Wishlist', exact: true }).first().waitFor()
    await p.getByRole('button', { name: 'Invite Link' }).click()
    assert.ok((await p.getByLabel('Local invite link').inputValue()).endsWith('/account'))
    log('Edited quick actions and inspected invite link')
    await p.goto(new URL('/dashboard/membership', origin).href)
    await p.getByRole('button', { name: 'Preview Gold locally' }).click()
    await p.goto(new URL('/shop/memberships', origin).href)
    const offer = p.locator('article').filter({has: p.getByRole('heading', {name:'Gold Status', exact:true})})
    assert.ok(await offer.getByRole('button', {name:'Your Current Plan'}).isDisabled())
    await p.goto(new URL('/dashboard', origin).href)
    assert.equal(await p.locator('.sd-stats .sd-panel').filter({hasText:'Bumps'}).locator('strong').innerText(),'1')
    await p.goto(new URL('/sold/stb', origin).href)
    await p.locator('.mk-comp-card button').first().click()
    const chart = p.getByRole('figure', { name: 'Local sale price chart' })
    await chart.waitFor()
    const dots = await chart.locator('circle').count()
    assert.ok(dots > 0)
    await chart.locator('summary').click()
    assert.equal(await chart.getByRole('listitem').count(), dots)
    await p.getByRole('button', { name: 'Close sold comp' }).click()
    await acc.click()
    log('Gold preview price chart matched its accessible sale list')
    await p.getByRole('link', { name: 'Switch demo account', exact: true }).first().click()
    await p.getByRole('button', { name: /Continue as demo buyer/ }).click()
    await p.evaluate(() => {
      const save = Storage.prototype.setItem
      window.restore = () => {
        Storage.prototype.setItem = save
      }
      Storage.prototype.setItem = () => {
        throw new DOMException('Fixture quota', 'QuotaExceededError')
      }
    })
    await p.locator('.mk-grid .mk-card-link').first().click()
    await p.getByRole('button', { name: 'Save listing', exact: true }).click()
    await p.getByRole('button', { name: 'Add to wishlist', exact: true }).click()
    assert.equal(await p.getByRole('button', { name: 'Remove saved listing' }).count(), 1)
    await p.evaluate(() => window.restore())
    await p.getByRole('button', { name: 'Follow seller', exact: true }).click()
    await p.reload()
    assert.equal(await p.getByRole('button', { name: 'Remove saved listing' }).count(), 1)
    await p.getByRole('button', { name: 'Close listing' }).click()
    await acc.click()
    await p.getByRole('button', { name: 'Sign out', exact: true }).click()
    await p.getByRole('button', { name: 'Log in with Discord', exact: true }).waitFor()
    log(
      'Passed ten tour screens, shortcut editing, local invite, Gold chart, sign-out, quota fallback and recovery across refresh',
    )
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e.message)
  process.exit(1)
})
