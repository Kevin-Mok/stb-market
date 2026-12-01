// Replay the trusted-trade and selling entry points against the local production build.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const origin = 'http://127.0.0.1:' + server.httpServer.address().port
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const width of [1440,390]) {
    const mobile = width === 390
    const context = await browser.newContext({ viewport:{width,height:900}, hasTouch:mobile })
    const page = await context.newPage()
    page.setDefaultTimeout(3500)
    const activate = control => mobile ? control.tap() : control.press('Enter')
    for (const game of ['stb','go-up']) {
      await page.goto(origin+'/market/'+game)
      const request = page.locator('.mk-discover').getByRole('link',{name:'Request a Middleman'})
      await request.waitFor()
      assert.equal(await request.getAttribute('href'), '/middleman')
      assert.ok((await request.boundingBox()).height >= 44)
      await activate(request)
      await page.getByRole('heading',{name:'Middleman Ticket Builder'}).waitFor()
      await page.getByRole('link',{name:/Choose a demo account/}).waitFor()
      await page.goBack()
      await page.getByRole('heading',{name:/Discover listings/}).waitFor()
      assert.equal(new URL(page.url()).pathname,'/market/'+game)
    }
    await activate(page.locator('.mk-create').getByRole('button',{name:/Create a Listing/}))
    assert.equal(new URL(page.url()).searchParams.get('next'),'/dashboard/listings')
    await activate(page.getByRole('button',{name:'Continue as demo buyer'}))
    await page.getByRole('heading',{name:'My Listings',exact:true}).waitFor()
    await page.goto(origin+'/market/stb')
    await activate(page.locator('.mk-discover').getByRole('link',{name:'Request a Middleman'}))
    await page.getByRole('heading',{name:'Game and server'}).waitFor()
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
    await context.close()
    console.log((process.argv.includes('--plain')?'':'✅ ')+width+'px · both games, guest return, listing sign-in and signed-in ticket builder')
  }
} finally {
  await browser.close()
  await server.close()
}
