import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { pickerEntries } from '../src/pickerEntries.ts'

const base = new URL(process.env.DEMO_URL || 'http://127.0.0.1:5173')
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(base.hostname), 'Use a local preview URL')
const manifest = JSON.parse(await readFile(new URL('../public/catalog-art/manifest.json', import.meta.url), 'utf8'))
const log = (text) => console.log((process.argv.includes('--plain') ? '' : '🖼️ ') + text)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const external = []
  await page.route('**/*', (route) => {
    if (new URL(route.request().url()).origin === base.origin) return route.continue()
    external.push(route.request().url())
    return route.abort()
  })
  await page.goto(new URL('/account', base).href)
  await page.getByRole('button', { name: /Continue as demo seller/ }).click()
  await page.goto(new URL('/dashboard/inventory/add', base).href)
  const dialog = page.getByRole('dialog', { name: 'Add to inventory' })
  for (const [game, label] of [['stb', 'Steal the Brainrot'], ['go-up', 'Go Up']]) {
    await dialog.getByRole('button', { name: label, exact: true }).click()
    const expected = new Map()
    for (const row of manifest.rows) {
      for (const identity of row.pickers) {
        if (identity.game === game) expected.set(identity.name, row)
      }
    }
    const checked = new Set()
    async function checkTiles() {
      const tiles = await dialog.locator('.sd-pick').evaluateAll(async (buttons) => Promise.all(buttons.map(async (btn) => {
        const img = btn.querySelector('img')
        await img.decode()
        return { name: btn.querySelector('strong').textContent, path: new URL(img.currentSrc).pathname, width: img.naturalWidth, height: img.naturalHeight }
      })))
      for (const tile of tiles) {
        const entry = expected.get(tile.name)
        assert.ok(entry?.sha256, `${game} ${tile.name} missing from download receipt`)
        assert.equal(tile.path, '/catalog-art/' + entry.relativePath, `${game} ${tile.name}`)
        assert.deepEqual([tile.width, tile.height], [entry.width, entry.height], tile.name)
        checked.add(tile.name)
      }
    }
    for (const order of ['Biggest first', 'A–Z']) {
      await dialog.getByRole('button', { name: order, exact: true }).click()
      await checkTiles()
      log(`${label} · ${order} · ${checked.size} unique images checked`)
    }
    for (const [name] of pickerEntries[game]) {
      if (checked.has(name)) continue
      await dialog.getByRole('searchbox').fill(name)
      await checkTiles()
    }
    await dialog.getByRole('searchbox').fill('')
    assert.deepEqual(checked, new Set(pickerEntries[game].map(([name]) => name)))
  }
  assert.deepEqual(external, [])
  log('Every catalog entry displayed its recorded local image with external traffic blocked.')
} finally {
  await browser.close()
}
