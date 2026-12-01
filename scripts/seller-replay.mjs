// Inspect simulated private surfaces with an isolated fictional identity.
import assert from 'node:assert/strict';
import { writeFile, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const plain = process.argv.includes('--plain');
const log = message => console.log((plain ? '' : '🧪 ') + message);
const base = new URL(process.env.DEMO_URL || 'http://127.0.0.1:5173');
assert.ok(['localhost','127.0.0.1','[::1]'].includes(base.hostname), 'Set DEMO_URL to your local replica.');
const browser = await chromium.launch({channel:'chrome', headless:true, args:['--no-sandbox']});
const output = new URL('../docs/reference/private-local/', import.meta.url);
await mkdir(output, {recursive:true});
const sections = [
  ['', 'Overview'], ['listings','My Listings'], ['inventory','My Inventory'], ['sales','Sold History'],
  ['promotions','My Promotions'], ['analytics','Analytics'], ['storefront','My Storefront'],
  ['membership','Membership & Perks'], ['transactions','Transactions'], ['notifications','Notifications'],
  ['support','Support'], ['settings','Settings & Profile'],
];
const measurements = [];
try {
  for (const width of [1440,390]) {
    const context = await browser.newContext({viewport:{width,height:width === 1440 ? 900 : 844}, hasTouch:width===390});
    const errors = [];
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.protocol === 'data:' || url.origin === base.origin) return route.continue();
      errors.push('External request ' + url.origin); return route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7500);
    page.on('pageerror', e => errors.push(e.message));
    const open = path => page.goto(new URL(path, base).href);
    await open('/account');
    await page.getByRole('button',{name:/Continue as demo seller/i}).click();
    await page.locator('.sd-shell').waitFor();
    for (const [segment,title] of sections) {
      await open('/dashboard' + (segment && '/' + segment));
      await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor();
      if (!segment && width === 390) await page.getByRole('button',{name:'Seller ▾'}).click();
      const geometry = await page.evaluate(() => {
        const rect = selector => {
          const {x,y,width,height} = document.querySelector(selector).getBoundingClientRect();
          return [x,y,width,height].map(Math.round);
        };
        const mobile=document.querySelector('.sd-mobile-quick');
        return {nav:rect(innerWidth<=820 && mobile ? '.sd-mobile-quick' : '.sd-nav'),heading:rect('.sd-main h1'),content:rect('.sd-main'),overflow:document.documentElement.scrollWidth > innerWidth};
      });
      assert.equal(geometry.overflow, false, title + ' overflow at ' + width);
      measurements.push({viewport:width,section:title,...geometry});
      if (['','inventory'].includes(segment)) await page.screenshot({path:new URL((segment || 'overview') + '-' + width + '.png',output).pathname});
    }
    log(width + 'px · 12 dashboard routes opened without overflow');
    await open('/dashboard/inventory/add');
    await page.locator('.sd-pick img').first().waitFor();
    await page.screenshot({path:new URL('wizard-' + width + '.png',output).pathname});
    measurements.push(await page.evaluate(()=>{const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)};return {viewport:innerWidth,section:'Wizard',dialog:rect('.sd-wizard'),header:rect('.sd-wizard .sd-heading'),steps:rect('.sd-steps'),picker:rect('.sd-picker'),tile:rect('.sd-pick'),thumb:rect('.sd-pick img')};}));
    await page.getByLabel('Search brainrots').fill('unfindable fixture');
    await page.getByText('No brainrots match your search.').waitFor();
    await page.getByLabel('Search brainrots').fill('');
    const game = width === 390 ? 'Go Up' : 'Steal the Brainrot';
    await page.getByRole('button',{name:game,exact:true}).click();
    await page.getByRole('button',{name:'A–Z',exact:true}).click();
    const pick = page.locator('.sd-pick').first();
    const sourceArt = await pick.locator('img').getAttribute('src');
    await pick.click();
    const mutation = await page.locator('.sd-choices button').last().textContent();
    await page.getByRole('button',{name:mutation,exact:true}).click();
    const trait = page.locator('.sd-choices button').first();
    await trait.click();
    await page.getByRole('button',{name:'Back',exact:true}).click();
    assert.equal(await page.locator(':focus').textContent(), 'Mutation');
    await page.getByRole('button',{name:'Default',exact:true}).click();
    assert.equal(await trait.getAttribute('aria-pressed'), 'true');
    await page.getByRole('button',{name:'Lock in traits'}).click();
    await page.getByLabel('Item level').fill('501');
    await page.getByRole('button',{name:'Lock in level'}).click();
    await page.getByRole('alert').waitFor();
    await page.getByLabel('Item level').fill('350'); await page.getByRole('button',{name:'Lock in level'}).click();
    await page.getByRole('heading',{name:'Photos',exact:true}).waitFor();
    assert.equal(await page.locator('.sd-review img').getAttribute('src'), sourceArt);
    await page.getByRole('button',{name:'Skip photos'}).click();
    const name = 'Fictional ' + width;
    await page.getByLabel('Item name').fill(name);
    await page.getByRole('button',{name:'Save to Inventory'}).click();
    let card = page.locator('article').filter({has:page.getByRole('heading',{name,exact:true})});
    assert.equal(await card.locator('img').getAttribute('src'), sourceArt);
    await page.getByRole('button',{name:'New folder'}).click();
    await page.getByLabel('Folder name').fill('New finds');
    await page.getByRole('button',{name:'Create folder'}).click();
    await card.getByRole('button',{name:'Organize'}).click();
    await page.getByRole('dialog').getByLabel('Folder',{exact:true}).selectOption('New finds');
    await page.getByLabel('Add to Collection').check();
    await page.keyboard.press('Escape');
    assert.equal(await page.locator(':focus').textContent(),'Organize');
    await page.getByRole('button',{name:'Collection',exact:true}).click();
    await page.getByLabel('Folder',{exact:true}).selectOption('New finds');
    assert.equal(await page.locator('.sd-grid article').count(),1);
    await card.getByRole('button',{name:'Publish'}).click();
    await page.getByLabel('Price ($)',{exact:true}).fill('12.55');
    await page.getByRole('button',{name:'Publish listing',exact:true}).click();
    await page.reload();
    await card.getByText('listed',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Export CSV'}).click();
    await page.getByRole('dialog',{name:'Gold Status'}).getByRole('button',{name:'View membership perks'}).click();
    await page.getByRole('button',{name:'Preview Gold locally'}).click();
    await open('/dashboard/inventory');
    const csvPromise = page.waitForEvent('download');
    await page.getByRole('button',{name:'Export CSV'}).click();
    assert.equal((await csvPromise).suggestedFilename(), 'inventory.csv');
    log(width + 'px · intake, backtracking, collection, folder, CSV, publication and refresh passed');
    await open('/dashboard/sales');
    await page.getByRole('button',{name:'Full Base Sale'}).click();
    await page.getByRole('dialog').getByLabel('Game',{exact:true}).selectOption(width === 390 ? 'go-up' : 'stb');
    await page.getByRole('dialog').getByLabel(name,{exact:false}).check();
    await page.getByLabel('Sale price ($)').fill('23.45');
    await page.getByRole('button',{name:'Record sale',exact:true}).click();
    await page.getByRole('row').filter({hasText:name}).getByText('$23.45',{exact:true}).waitFor();
    await open('/dashboard/support'); await page.getByRole('button',{name:'New ticket',exact:true}).click();
    await page.getByLabel('Subject').fill('Fixture support test');
    await page.getByLabel('Description').fill('Local test request');
    await page.getByRole('button',{name:'Save ticket'}).click();
    await page.reload(); await page.getByText('Fixture support test · Open').waitFor();
    await open('/dashboard/settings'); await page.getByLabel('Display name').fill('Demo Keeper');
    await page.getByRole('button',{name:'Save profile'}).click(); await page.reload();
    assert.equal(await page.getByLabel('Display name').inputValue(),'Demo Keeper');
    await page.getByRole('button',{name:'Preview profile'}).click();
    await page.getByRole('dialog').getByRole('heading',{name:'Demo Keeper'}).waitFor();
    await page.keyboard.press('Escape');
    await open('/dashboard/membership'); await page.getByRole('button',{name:'Return to Free'}).click();
    await open('/dashboard/storefront');
    await page.getByRole('button',{name:'View membership perks'}).click();
    await page.getByRole('heading',{name:'Membership & Perks',exact:true}).waitFor();
    await open('/account'); await page.getByRole('button',{name:/Continue as demo buyer/i}).click();
    await page.waitForURL('**/market/stb');
    await open('/dashboard/inventory'); await page.getByRole('heading',{name:'My Inventory',exact:true}).waitFor();
    assert.equal(await page.getByRole('heading',{name,exact:true}).count(),0);
    assert.equal(await page.getByLabel('Folder',{exact:true}).locator('option').count(),1);
    await open('/dashboard/support'); await page.getByText('No support tickets',{exact:true}).waitFor();
    await open('/dashboard/settings'); assert.equal(await page.getByLabel('Display name').inputValue(),'Demo buyer');
    assert.deepEqual(errors,[]);
    log(width + 'px · completed base sale, local ticket, profile preview, membership gate, identity isolation and external-request checks');
    await context.close();
  }
  await writeFile(new URL('landmarks.json',output),JSON.stringify(measurements,null,2)+'\n');
} finally { await browser.close(); }
