// Run against the local app after starting Vite. External requests are blocked.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const base=new URL(process.env.DEMO_URL||'http://127.0.0.1:5173')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(base.hostname))
const log=s=>console.log((process.argv.includes('--plain')?'':'🎨 ')+s)
const b=await chromium.launch({channel:'chrome'})
try{
  for(const width of [1440,390]){
    const ctx=await b.newContext({viewport:{width,height:width===390?844:900},hasTouch:width===390})
    const errors=[]
    await ctx.route('**/*',r=>{if(new URL(r.request().url()).origin===base.origin)return r.continue();errors.push(r.request().url());return r.abort()})
    const p=await ctx.newPage()
    p.setDefaultTimeout(4500);p.on('pageerror',e=>errors.push(e.message))
    const go=path=>p.goto(new URL(path,base).href)
    const theme=async mode=>p.waitForFunction(value=>document.documentElement.dataset.theme===value,mode)
    const switchTo=mode=>p.getByRole('button',{name:'Switch to '+mode+' theme',exact:true}).click()
    const signIn=async role=>{await go('/account');await p.getByRole('button',{name:new RegExp('Continue as demo '+role)}).click()}
    async function contrast(selector) {
      const ratio=await p.locator(selector).first().evaluate(el=>{
        const channels=s=>s.match(/[\d.]+/g)?.map(Number)??[]
        const luminance=rgb=>rgb.slice(0,3).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0)
        const fg=luminance(channels(getComputedStyle(el).color))
        let layer=el
        while(layer){
          const rgb=channels(getComputedStyle(layer).backgroundColor)
          if(rgb.length===3||rgb[3]===1){const bg=luminance(rgb);return (Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05)}
          layer=layer.parentElement
        }
        return 0
      })
      assert.ok(ratio>=4.5,selector+' text contrast measured '+ratio)
    }
    await go('/account')
    await switchTo('light');await theme('light');await p.reload();await theme('light')
    await contrast('.rf-page h1');await contrast('.session-choice')
    await signIn('seller');await theme('dark')
    await switchTo('light');await theme('light');await p.reload();await theme('light')
    for(const [path,selector] of [['/dashboard/inventory','.sd-main h1'],['/market/stb','.mk-discover h2'],['/sold/go-up','.mk-comps h1'],['/wishlist','.mk-wishlist h1'],['/faq','.pub-article h1'],['/inbox','.rf-page h1']]){
      await go(path);await theme('light');await contrast(selector)
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+' overflow')
    }
    await p.emulateMedia({reducedMotion:'no-preference'})
    const particles=p.locator('.rf-snow span:visible')
    assert.equal(await particles.count(),width===390?80:170,'seasonal field density')
    const moving=await particles.evaluateAll(async elements=>{
      const start=elements.map(el=>el.getBoundingClientRect().top)
      await new Promise(resolve=>setTimeout(resolve,180))
      return elements.filter((el,i)=>el.getBoundingClientRect().top>start[i]+1).length/elements.length
    })
    assert.ok(moving>.9,'particles should advance with real elapsed time')
    const snow=particles.first()
    const movement=await snow.evaluate(el=>{
      const [fall,sway]=el.getAnimations()
      fall.pause();sway.pause()
      const measure=(animation,axis,fraction)=>{
        const {delay,duration}=animation.effect.getTiming()
        animation.currentTime=delay+duration*(fraction+2)
        return el.getBoundingClientRect()[axis]
      }
      const descent=(measure(fall,'top',.75)-measure(fall,'top',.25))/innerHeight
      const left=measure(sway,'left',0),right=measure(sway,'left',1),returning=measure(sway,'left',2)
      return {descent,across:right-left,back:right-returning}
    })
    assert.ok(movement.descent>.45,'snow should fall through the viewport')
    assert.ok(movement.across>20 && movement.back>20,'snow should sway both ways during its descent')
    await p.emulateMedia({reducedMotion:'reduce'})
    assert.equal(await snow.evaluate(e=>getComputedStyle(e).animationName),'none')
    const toggle=p.getByRole('button',{name:'Seasonal snow'})
    await toggle.click();await p.reload();await toggle.waitFor()
    assert.equal(await toggle.getAttribute('aria-pressed'),'false')
    assert.equal(await p.locator('.rf-snow').count(),0)
    await toggle.click()
    assert.equal(await snow.evaluate(e=>getComputedStyle(e).pointerEvents),'none')
    await signIn('buyer');await theme('dark');await signIn('seller');await theme('light')
    await go('/account');await p.getByRole('button',{name:'Reset local data',exact:true}).click();await p.getByRole('button',{name:'Confirm reset',exact:true}).click()
    await theme('dark');await p.getByRole('button',{name:'Explore as a guest',exact:true}).click();await p.reload();await theme('dark')
    assert.deepEqual(errors,[]);log(width+'px · role-scoped theme, 8 contrast checks, falling snow, toggle persistence, reduced motion and reset passed')
    await ctx.close()
  }
}finally{await b.close()}
