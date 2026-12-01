import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const origin = new URL(process.env.DEMO_URL || 'http://127.0.0.1:5173')
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname))
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const [width, height, game, name, role] of [
    [1440, 900, 'stb', 'Steal the Brainrot', 'seller'],
    [390, 844, 'go-up', 'Go Up', 'buyer'],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } })
    page.setDefaultTimeout(5000)
    await page.goto(origin.href)
    await page.getByRole('button', { name: 'Explore as a guest' }).click()
    if (width === 390) {
      const menu = page.getByRole('button', { name: 'Open navigation' })
      await menu.click()
      await page.getByRole('link', { name: '＋ Create a listing', exact: true }).click()
      assert.equal(new URL(page.url()).searchParams.get('next'), '/dashboard/inventory/add?game=stb', 'Mobile navigation must open the STB create gate')
      await page.getByRole('link', { name: '← Home' }).click()
      await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Open navigation')
    }
    const trigger = page.getByRole('button', { name: '＋ Create a Listing', exact: true })
    const choices = page.getByRole('group', { name: 'Which game are you listing for?' })
    const first = choices.getByRole('button', { name: 'Steal the Brainrot →' })
    const second = choices.getByRole('button', { name: 'Go Up →' })
    await trigger.click()
    assert.equal(new URL(page.url()).pathname, '/', 'Create a Listing must open an inline choice on the homepage')
    await choices.waitFor()
    assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
    const [a, b] = await Promise.all([first.boundingBox(), second.boundingBox()])
    assert.ok(width === 390 ? b.y >= a.y + a.height : b.x >= a.x + a.width)
    assert.ok(a.height >= 42 && b.height >= 42)
    await second.focus()
    await page.keyboard.press('Escape')
    assert.ok(await choices.isHidden())
    assert.ok(await trigger.evaluate(el => el === document.activeElement))
    await trigger.press('Enter')
    await trigger.click()
    assert.ok(await choices.isHidden())
    await trigger.click()
    const selected = game === 'stb' ? first : second
    await selected.click()
    const destination = '/dashboard/inventory/add?game=' + game
    assert.equal(new URL(page.url()).searchParams.get('next'), destination)
    await page.getByRole('button', { name: /Explore as a guest/ }).click()
    await selected.waitFor()
    assert.ok(await selected.evaluate(el => el === document.activeElement))
    await selected.press('Enter')
    await page.getByRole('button', { name: 'Continue as demo ' + role, exact: false }).click()
    const wizard = page.getByRole('dialog', { name: 'Add to inventory' })
    const active = wizard.getByRole('button', { name, exact: true })
    assert.equal(await active.getAttribute('aria-pressed'), 'true')
    assert.equal(await wizard.getByRole('searchbox').getAttribute('placeholder'), 'Search ' + name + ' Brainrots')
    const image = wizard.locator('.sd-picker img').first()
    await image.evaluate(img => img.decode())
    assert.deepEqual(await image.evaluate(img => [img.naturalWidth, img.naturalHeight]), [1080, 1080])
    await page.keyboard.press('Escape')
    const add = page.getByRole('button', { name: '+ Add Item' })
    await add.waitFor()
    await page.waitForFunction(() => document.activeElement?.hasAttribute('data-inventory-add'))
    await add.click()
    assert.equal(await wizard.getByRole('button', { name: 'Steal the Brainrot' }).getAttribute('aria-pressed'), 'true')
    await wizard.getByRole('button', { name: 'Close', exact: true }).click()
    await page.goto(origin.href)
    await trigger.click()
    await selected.click()
    await wizard.waitFor()
    assert.equal(new URL(page.url()).pathname + new URL(page.url()).search, destination)
    await page.close()
    console.log((process.argv.includes('--plain') ? '' : '✅ ') + width + 'px · ' + name + ' · guest, ' + role + ', cancellation, keyboard focus and 1080px picker passed')
  }
} finally {
  await browser.close()
}
