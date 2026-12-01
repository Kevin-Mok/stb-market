import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const origin = new URL(process.env.DEMO_URL || 'http://127.0.0.1:5173')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(origin.hostname))
const browser = await chromium.launch({channel:'chrome'})
try {
  for (const [width, game] of [[1440,'stb'],[390,'go-up']]) {
    const page = await browser.newPage({viewport:{width,height:850}})
    await page.goto(origin.href)
    await page.getByRole('button',{name:'Explore as a guest'}).click()
    const grid = page.getByRole('region',{name:'Everything in one place'})
    assert.equal(await grid.count(),0)
    await page.goto(new URL('/market/'+game,origin).href)
    await grid.getByRole('button',{name:'Search listings'}).click()
    assert.equal(await page.getByRole('textbox',{name:'Marketplace search'}).evaluate(el=>el===document.activeElement),true)
    assert.equal(new URL(page.url()).pathname,'/market/'+game)
    assert.deepEqual(await grid.getByRole('link').evaluateAll(links=>links.map(link=>link.getAttribute('href'))),['/sold/'+game,'/wishlist/my-wishlist','/inbox','/account?next='+encodeURIComponent('/dashboard/inventory/add?game='+game),'/middleman'])
    await grid.getByRole('link',{name:'Open Sold Comps'}).click()
    assert.equal(new URL(page.url()).pathname,'/sold/'+game)
    assert.equal(await grid.count(),0)
    console.log((process.argv.includes('--plain')?'':'✅ ')+width+'px '+game+' market actions and keyboard focus passed')
    await page.close()
  }
} finally { await browser.close() }
