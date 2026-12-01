import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const base=new URL(process.env.DEMO_URL||'http://127.0.0.1:5173')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(base.hostname))
const browser=await chromium.launch({channel:'chrome'})
const log=s=>console.log((process.argv.includes('--plain')?'':'🧭 ')+s)
try{
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:width===390?844:900},hasTouch:width===390})
  const errors=[]
  await context.route('**/*',r=>{if(new URL(r.request().url()).origin===base.origin)return r.continue();errors.push(r.request().url());return r.abort()})
  const p=await context.newPage();p.setDefaultTimeout(2500);p.on('pageerror',e=>errors.push(e.message))
  const visit=path=>p.goto(new URL(path,base).href)
  await visit('/')
  await p.getByRole('button',{name:'Explore as a guest',exact:true}).click()
  const chooser=p.getByRole('group',{name:'Game marketplaces'})
  await chooser.getByRole('button',{name:/GoUp for Brainrots/}).click()
  assert.equal(await chooser.getByRole('button',{name:/GoUp for Brainrots/}).getAttribute('aria-pressed'),'true')
  assert.ok(await chooser.locator('img').evaluateAll(images=>images.length===2&&images.every(img=>img.complete&&img.naturalWidth>0)))
  await p.getByRole('button',{name:/Explore Go Up/}).click()
  await p.waitForURL(base.origin+'/market/go-up')
  await visit('/members');await p.getByRole('dialog',{name:'Members'}).waitFor()
  const avatar=p.locator('.pub-member-grid .profile-avatar').first()
  assert.equal(await avatar.getAttribute('aria-hidden'),'true')
  assert.deepEqual(await avatar.evaluate(el=>[el.clientWidth,el.clientHeight,getComputedStyle(el).borderRadius]),[38,38,'50%'])
  const members = p.locator('.pub-member-grid article')
  const memberPager = p.getByRole('navigation',{name:'members pages'})
  assert.equal(await members.count(),18)
  await p.getByText('5,000',{exact:true}).waitFor()
  await memberPager.getByRole('button',{name:'Next page'}).click()
  assert.equal(await memberPager.getByRole('spinbutton').inputValue(),'2')
  const search = p.getByRole('searchbox',{name:'Search members'})
  await search.fill('Amber')
  assert.ok((await members.locator('strong').allTextContents()).every(name=>name.includes('Amber')))
  await search.fill('')
  await p.getByRole('button',{name:'Staff',exact:true}).click()
  assert.deepEqual(await members.locator('strong').allTextContents(),['Orbit'])
  const memberLink=members.getByRole('link',{name:'View Orbit’s profile'})
  assert.equal(await memberLink.count(),1,'directory card needs a direct profile link')
  await memberLink.focus();await memberLink.press('Enter')
  const profile=p.getByRole('dialog',{name:'Seller Profile'})
  await profile.getByRole('heading',{name:'Orbit',exact:true}).waitFor()
  assert.ok(await profile.getByRole('region',{name:'Active Listings'}).getByRole('link').count()>0)
  const sale=profile.getByRole('region',{name:'Recent sales'}).getByRole('link').first()
  await sale.click();await p.waitForURL(/\/sold\/.+\?comp=/);await p.keyboard.press('Escape')
  await profile.waitFor();await p.keyboard.press('Escape');await p.waitForURL(base.origin+'/members')
  assert.equal(await p.getByRole('button',{name:'Staff',exact:true}).getAttribute('aria-pressed'),'true')
  await visit('/market/stb')
  const marketCard=p.locator('.mk-grid article').first(), sellerLink=marketCard.getByRole('link',{name:/profile$/})
  assert.equal(await sellerLink.evaluate(link=>link.closest('button')===null),true)
  const sellerPath=await sellerLink.getAttribute('href');await sellerLink.focus();await sellerLink.press('Enter');await profile.waitFor()
  await p.keyboard.press('Escape');await p.waitForURL(base.origin+'/market/stb')
  await marketCard.getByRole('button').focus();await marketCard.getByRole('button').press('Enter')
  await p.locator('.mk-sold-by a').click();await p.waitForURL(base.origin+sellerPath);await profile.waitFor()
  await visit('/members')
  await p.getByRole('searchbox',{name:'Search members'}).fill('zz-unmatched');await p.getByText('No matching members.').waitFor()
  await p.keyboard.press('Escape');await p.waitForURL(base.origin+'/')
  await visit('/leaderboard');await p.getByRole('button',{name:'Invites',exact:true}).click()
  await p.getByRole('button',{name:'Founders',exact:true}).click()
  await visit('/advent');await p.getByRole('button',{name:/^Day 2 ·/}).click();await p.getByText('Opens December 2.').waitFor()
  await visit('/shop/upgrades');await p.getByRole('button',{name:/10 Bumps/}).click();assert.equal(await p.getByRole('button',{name:/10 Bumps/}).getAttribute('aria-pressed'),'true')
  await p.getByRole('button',{name:'Buy Bumps',exact:true}).click();await p.getByRole('button',{name:'Choose demo account'}).waitFor()
  await visit('/middleman');await p.getByRole('heading',{name:'Middleman Ticket Builder'}).waitFor()
  await visit('/communities');await p.getByRole('button',{name:'Middlemen',exact:true}).click()
  await visit('/faq');await p.locator('summary').first().click();assert.equal(await p.locator('details[open]').count(),1)
  for(const path of ['/members','/leaderboard','/advent','/shop','/shop/featured','/shop/upgrades','/shop/supporters','/middleman','/communities','/faq','/promos','/giveaways']){
   await visit(path);await p.locator('main').first().waitFor()
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+' overflow')
  }
  const information=[
   ['/patch-notes','Patch notes'], ['/terms','Terms of Service'], ['/privacy','Privacy Policy'],
   ['/refund-policy','Refund & Cancellation Policy'], ['/community-guidelines','Community Guidelines'],
   ['/middleman-standards','Middleman Standards & Tipping Policy'],
  ]
  for(const [path,title] of information){
   await p.locator('footer').getByRole('link',{name:title,exact:true}).click()
   await p.getByRole('heading',{name:title,level:1,exact:true}).waitFor()
   assert.equal(new URL(p.url()).pathname,path)
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+' overflow')
  }
  assert.deepEqual(errors,[]);log(width+'px · 18 routes, member search, rank tabs, calendar lock, shop tier, FAQ, overlay close and six footer articles')
  await context.close()
 }
}finally{await browser.close()}
