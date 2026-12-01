// Replay featured reactions against a local production build with two isolated guest sessions.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { preview } from 'vite'

const plain = process.argv.includes('--plain')
const proof = process.env.DEMO_PROOF_DIR
if (proof) await mkdir(proof, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const base = 'http://127.0.0.1:' + server.httpServer.address().port
const board = '/market/stb?q=Elephant'
const browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] })
try {
  for (const width of [1440, 390]) {
    const mobile = width === 390
    const context = await browser.newContext({ viewport: { width, height: mobile ? 844 : 900 }, hasTouch: mobile })
    const errors = []
    await context.route('**/*', route => {
      if (new URL(route.request().url()).origin === base) return route.continue()
      errors.push(route.request().url())
      return route.abort()
    })
    const p = await context.newPage()
    p.on('pageerror', error => errors.push(error.message))
    p.setDefaultTimeout(5000)
    const cards = p.locator('.mk-feature-card')
    const chip = (index, kind, count) => cards.nth(index).getByRole('button', { name: kind + ' ' + count, exact: true })
    const expectChip = async (index, kind, count, pressed) => {
      const button = chip(index, kind, count)
      await button.waitFor()
      assert.equal(await button.getAttribute('aria-pressed'), String(pressed))
    }
    const activate = locator => mobile ? locator.tap() : locator.press('Enter')
    const choose = async role => {
      await p.goto(base + '/account?next=' + encodeURIComponent(board))
      await activate(p.getByRole('button', { name: 'Continue as demo ' + role }))
      await p.waitForURL(base + board)
    }
    await p.goto(base + board)
    await expectChip(0, 'Fire', 2, false)
    await expectChip(0, 'Skull', 0, false)
    await expectChip(1, 'Fire', 0, false)
    await expectChip(1, 'Skull', 2, false)
    assert.equal(await p.locator('.mk-grid .mk-reactions, .mk-slot .mk-reactions').count(), 0)
    for (const card of await cards.all()) {
      const img = card.locator('.item-art')
      await img.evaluate(e => e.decode())
      assert.deepEqual(await img.evaluate(e => [e.naturalWidth, e.naturalHeight]), [1080, 1080])
      assert.match(await img.getAttribute('src'), /^\/art\/hd\//)
      const [bed, buttons] = await Promise.all([card.locator('.mk-art-bed').boundingBox(), card.locator('.mk-reactions').boundingBox()])
      assert.ok(buttons.x >= bed.x && buttons.y >= bed.y && buttons.x + buttons.width <= bed.x + bed.width + 1 && buttons.y + buttons.height <= bed.y + bed.height + 1)
      assert.equal(await card.locator('button button, button a, a button').count(), 0)
    }
    if (proof) await cards.first().screenshot({ path: join(proof, 'featured-' + width + '.png') })
    await activate(chip(0, 'Fire', 2))
    const gate = p.getByRole('dialog', { name: 'Sign in to continue' })
    await gate.waitFor()
    assert.match(await gate.innerText(), /Sign in with Discord to react/)
    if (proof) await gate.screenshot({ path: join(proof, 'sign-in-' + width + '.png') })
    await activate(gate.getByRole('button', { name: 'Keep browsing' }))
    assert.equal(await gate.count(), 0)
    if (!mobile) assert.ok(await chip(0, 'Fire', 2).evaluate(e => e === document.activeElement))
    await expectChip(0, 'Fire', 2, false)
    await activate(chip(1, 'Skull', 2))
    await activate(gate.getByRole('button', { name: 'Choose demo account' }))
    assert.equal(new URL(p.url()).searchParams.get('next'), board)
    await activate(p.getByRole('button', { name: 'Continue as demo buyer' }))
    await p.waitForURL(base + board)
    await activate(chip(0, 'Fire', 2))
    await activate(chip(1, 'Skull', 2))
    await p.reload()
    await expectChip(0, 'Fire', 3, true)
    await expectChip(1, 'Skull', 3, true)
    await activate(chip(0, 'Skull', 0))
    await expectChip(0, 'Fire', 2, false)
    await expectChip(0, 'Skull', 1, true)
    await activate(chip(0, 'Skull', 1))
    await expectChip(0, 'Skull', 0, false)
    await choose('seller')
    assert.ok(await chip(0, 'Fire', 2).isDisabled())
    await expectChip(1, 'Skull', 3, false)
    await activate(chip(1, 'Skull', 3))
    await expectChip(1, 'Skull', 4, true)
    await choose('buyer')
    await expectChip(1, 'Skull', 4, true)
    await activate(chip(1, 'Skull', 4))
    await expectChip(1, 'Skull', 3, false)
    await activate(cards.first().getByRole('button', { name: 'View Tralalero Tralala' }))
    await p.getByRole('dialog', { name: 'Tralalero Tralala' }).waitFor()
    await p.keyboard.press('Escape')
    await p.waitForURL(base + board)
    await activate(cards.nth(1).getByRole('link', { name: /Nova/ }))
    await p.waitForURL(base + '/seller/Nova')
    await p.goto(base + '/leaderboard')
    await activate(p.getByRole('button', { name: /Flames & Skulls/ }))
    await activate(p.getByRole('button', { name: /Most skulls/ }))
    const row = p.locator('.pub-rank-row').first()
    await row.getByText('Nova', { exact: true }).waitFor()
    assert.match(await row.innerText(), /💀 3/)
    await activate(p.getByRole('button', { name: 'All time', exact: true }))
    assert.match(await row.innerText(), /💀 3/)
    await activate(p.getByRole('button', { name: /Most flames/ }))
    assert.match(await row.innerText(), /🔥 2/)
    await p.goto(base + '/market/go-up')
    assert.equal(await p.locator('.mk-reactions').count(), 0)
    assert.deepEqual(errors, [])
    await context.close()
    console.log((plain ? '' : '✅ ') + width + 'px · two accounts, one vote per listing, guest dismissal, reload, profile navigation, seller standings and 1080px artwork')
  }
} finally {
  await browser.close()
  await server.close()
}
