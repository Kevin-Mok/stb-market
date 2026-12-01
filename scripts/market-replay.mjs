// Replay each public market family with all requests restricted to the local app.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = new URL(process.env.DEMO_URL || 'http://127.0.0.1:5173')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(base.hostname), 'DEMO_URL must be local')
const plain = process.argv.includes('--plain')
const log = text => console.log((plain ? '' : '🎮 ') + text)
const browser = await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']})
let checks=0
try {
  for(const width of [1440,390]) {
    const mobile = width===390
    const context = await browser.newContext({viewport:{width,height:mobile?844:900},hasTouch:mobile})
    const failures=[]
    await context.route('**/*',route=>{
      const url=new URL(route.request().url())
      if(url.origin===base.origin||url.protocol==='data:')return route.continue()
      failures.push('External '+url.origin)
      return route.abort()
    })
    const p=await context.newPage()
    p.setDefaultTimeout(7000)
    p.on('pageerror',e=>failures.push(e.message))
    const open=path=>p.goto(new URL(path,base).href)
    for (const game of ['stb','go-up']) {
      await open('/market/'+game)
      await p.getByRole('heading',{name:'THE HUNT STARTS HERE'}).waitFor()
      const grid=p.locator('.mk-grid')
      const pages=p.getByRole('navigation',{name:'Listing pages'})
      const total = async () => Number((await p.locator('.mk-discover h2 small').innerText()).replace(/[^0-9]/g, ''))
      const count = await total()
      assert.ok(count > 1900)
      assert.equal(await grid.locator('article').count(),32)
      assert.ok(await pages.getByRole('button').count() <= 7)
      const firstPage = await grid.innerText()
      await pages.getByRole('button',{name:'Next',exact:true}).click()
      assert.equal(await pages.getByRole('button',{name:'Page 2',exact:true}).getAttribute('aria-current'),'page')
      assert.notEqual(await grid.innerText(),firstPage)
      const last = Math.ceil(count / 32)
      await pages.getByRole('button',{name:'Page '+last,exact:true}).click()
      assert.equal(await grid.locator('article').count(),count - (last-1)*32)
      assert.ok(await pages.getByRole('button',{name:'Next',exact:true}).isDisabled())
      await pages.getByRole('button',{name:'Previous',exact:true}).click()
      assert.equal(await pages.getByRole('button',{name:'Page '+(last-1),exact:true}).getAttribute('aria-current'),'page')
      await pages.getByRole('button',{name:'Page 1',exact:true}).click()
      assert.ok(await pages.getByRole('button',{name:'Previous',exact:true}).isDisabled())
      for (const tab of ['RF Trusted','Trade Only']) {
        await p.getByRole('button',{name:tab,exact:true}).click()
        assert.ok(await total() > 100)
        await pages.getByRole('button',{name:'Page 2',exact:true}).click()
        assert.equal(await grid.locator('article').count(),32)
      }
      await p.getByRole('button',{name:'For Sale',exact:true}).click()
      const formats=p.getByRole('group',{name:'Purchase format'})
      for (const [format,label] of [['Auctions','Auction'],['Buy Now','Buy now']]) {
        await formats.getByRole('button',{name:format,exact:true}).click()
        await grid.locator('article').first().waitFor()
        assert.ok((await grid.locator('.mk-card-foot small').allTextContents()).every(value=>value===label))
      }
      await formats.getByRole('button',{name:'All formats',exact:true}).click()
      checks+=17
      const headerSearch=p.getByRole('textbox',{name:'Marketplace search'})
      await headerSearch.fill('Orbit');await headerSearch.press('Enter')
      await p.waitForFunction(()=>new URLSearchParams(location.search).get('q')==='Orbit')
      await p.getByRole('button',{name:'Remove Search: Orbit',exact:true}).waitFor()
      const sellers=await grid.locator('.mk-card-foot>span').allTextContents()
      assert.ok(sellers.length>0&&sellers.every(s=>s.includes('Orbit')))
      const expectedMutation=game==='stb'?'Darkness':'Fire'
      await headerSearch.fill(expectedMutation);await headerSearch.press('Enter')
      await p.waitForFunction(value=>new URLSearchParams(location.search).get('q')===value,expectedMutation)
      const filtersButton=p.locator('.mk-discover>.mk-mobile-filter')
      if (mobile) await filtersButton.click()
      const fields=mobile?p.getByRole('dialog',{name:'Listing filters'}):p.locator('.mk-filter-bar')
      await fields.getByLabel('Min Income',{exact:true}).fill('5Qi')
      if(mobile) await fields.getByRole('button',{name:/Show .* listings/}).click()
      await grid.locator('article').first().waitFor()
      const badges=await grid.locator('.mk-art-title span').allTextContents()
      const incomes=await grid.locator('.mk-card-stats b:nth-child(2)').allTextContents()
      assert.ok(badges.length>0&&badges.every(m=>m===expectedMutation))
      assert.ok(incomes.every(s=>s.endsWith('Qi/s')&&Number.parseFloat(s)>=5))
      const applied=p.getByRole('list',{name:'Applied filters'})
      await applied.getByRole('button',{name:'Remove Min Income: 5Qi',exact:true}).click()
      assert.equal(await applied.getByRole('button',{name:'Remove Min Income: 5Qi',exact:true}).count(),0)
      assert.ok(await applied.getByRole('button',{name:'Remove Search: '+expectedMutation,exact:true}).isVisible())
      assert.ok(await p.getByRole('heading',{name:/Discover listings/}).evaluate(e=>e===document.activeElement))
      checks+=3
      if(mobile)await filtersButton.click()
      await fields.getByLabel('Min Income',{exact:true}).fill('5Qix')
      if(mobile)await fields.getByRole('button',{name:/Show .* listings/}).click()
      await p.getByText('No listings match your filters.').waitFor()
      await p.locator('.mk-empty').getByRole('button',{name:'Clear filters'}).click()
      if(mobile)await filtersButton.click()
      checks+=4
      const mutation = fields.getByRole('button',{name:'Mutation',exact:true})
      await mutation.click()
      await fields.getByRole('checkbox',{name:'Rainbow',exact:true}).check()
      await fields.getByRole('checkbox',{name:game==='stb'?'Diamond':'Silver',exact:true}).check()
      await p.keyboard.press('Escape')
      assert.ok(await mutation.evaluate(b=>b===document.activeElement),'mutation focus restores')
      checks++
      await fields.getByLabel('Search listings').fill('no-match-at-all')
      await fields.getByLabel('Min Price',{exact:true}).fill('9999999')
      if(mobile) {
        await p.keyboard.press('Escape')
        assert.ok(await filtersButton.evaluate(b=>b===document.activeElement),'filter focus restores')
      }
      await p.getByText('No listings match your filters.').waitFor()
      await p.locator('.mk-empty').getByRole('button',{name:'Clear filters'}).click()
      const first=p.locator('.mk-grid button').first()
      const art=await first.locator('.mk-art-bed > .item-art').evaluate(async img=>{
        await img.decode()
        return {src:img.getAttribute('src'),filter:img.style.filter,width:img.naturalWidth,height:img.naturalHeight}
      })
      assert.ok(art.width > 0 && art.height > 0)
      if (art.src.startsWith('/art/hd/')) assert.deepEqual([art.width,art.height],[1080,1080])
      if (art.src.startsWith('/catalog-art/')) assert.equal(art.width,art.height)
      await first.click()
      const dialog=p.getByRole('dialog')
      await dialog.waitFor()
      const detailArt=dialog.locator('.mk-detail-art img')
      assert.equal(await detailArt.getAttribute('src'),art.src)
      assert.equal(await detailArt.evaluate(img=>img.style.filter),art.filter)
      assert.equal(await detailArt.evaluate(img=>getComputedStyle(img).objectFit),'contain')
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
      await p.keyboard.press('Escape');await first.waitFor()
      assert.ok(p.url().includes('/market/'+game))
      await open('/sold/'+game)
      const sold=p.locator('.mk-comp-card button').first()
      await sold.click()
      await p.getByRole('dialog',{name:'Sold comp'}).waitFor()
      await p.getByRole('dialog',{name:'Sold comp'}).locator('.mk-segment').getByRole('button',{name:/ only$/}).click()
      await p.getByText('Price charts come with Silver.').waitFor()
      await p.getByRole('button',{name:'Close sold comp'}).click()
      assert.equal(new URL(p.url()).search,'')
      checks+=8;log(width+'px '+game+' · zero results, clear, card art, detail, focus, price history and close')
    }
    await open('/account')
    await p.getByRole('button',{name:/Continue as demo buyer/}).click()
    await open('/market/stb')
    const generated=p.locator('.mk-grid article').filter({has:p.locator('.mk-card-foot > span').filter({hasText:/^[A-Z][a-z]+[A-Z]/})}).first()
    await generated.getByRole('button').click()
    const savedId=new URL(p.url()).pathname.split('/').at(-1)
    assert.match(savedId,/^offer-stb-/)
    const d=p.getByRole('dialog')
    await d.getByRole('button',{name:'Save listing'}).click()
    await d.getByRole('button',{name:'Add to wishlist'}).click()
    await d.getByRole('button',{name:'Follow seller'}).click()
    await p.reload()
    await p.getByRole('button',{name:'Remove saved listing'}).waitFor()
    const bytes=await p.evaluate(()=>localStorage.getItem('rotfinders.demo.market.v1').length)
    assert.ok(bytes<200000,'generated market should stay out of browser storage')
    for (const [tab,selector] of [['saved','.mk-grid article'],['my-wishlist','.mk-wish-row'],['matches','.mk-grid article'],['following','.mk-wish-row']]) {
      await open('/wishlist/'+tab)
      assert.ok(await p.locator(selector).count()>0,tab+' persisted for buyer')
      checks++
    }
    await open('/account');await p.getByRole('button',{name:/Continue as demo seller/}).click()
    await open('/wishlist/saved')
    await p.getByText('No saved listings yet.').waitFor()
    checks++
    log(width+'px · buyer saves, follows, wishlist matches and seller isolation verified')
    for (const [w,cols] of [[390,1],[391,2],[950,2],[951,3],[1190,3],[1191,4]]) {
      await p.setViewportSize({width:w,height:900});await open('/market/go-up')
      await p.locator('.mk-grid').waitFor()
      assert.equal(await p.locator('.mk-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),cols)
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow at '+w)
    }
    checks+=6
    assert.deepEqual(failures,[])
    await context.close()
  }
  log(checks+' market replay checkpoints passed. All non-local traffic blocked.')
} finally {await browser.close()}
