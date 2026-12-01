import { ProfileAvatar } from './ProfileAvatar'
import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react'
import { activeListings, publicRoster, rankMembers, type ProfileEdit } from './memberDirectory'
import type {Item,PageProps} from './store'
import {goldPreview,prefix,rainbowMobytron} from './store'
import {Art} from './art'
import Landing from './Landing'
import { informationLinks, informationPage } from './InformationPages'
import './public.css'

export const resources=[['Buy / Sell','/market/stb'],['Go Up','/market/go-up'],['Sold Comps','/sold/stb'],['Wishlist','/wishlist'],['RotShop','/shop'],['Promos','/promos'],['Giveaways','/giveaways'],['Communities','/communities'],['FAQ','/faq'],['My Account','/account'],['Academy','/academy'],...informationLinks]
const titleMap:Record<string,string>={'/members':'Members','/leaderboard':'Leaderboard','/communities':'Discords & Middlemen','/middleman':'Middleman Ticket Builder','/giveaways':'Giveaways','/advent':'25 Days of Giveaways','/faq':'FAQ','/academy':'RotFinders Academy','/promos':'Promos'}
const profilePrefix = prefix + 'profile.'
function readRoster() {
  const edits = new Map<string, ProfileEdit>()
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(profilePrefix)) continue
      try {
        const value = JSON.parse(localStorage.getItem(key) || 'null')
        if (value && typeof value === 'object') edits.set(key.slice(profilePrefix.length), value)
      } catch { /* Use the fixture for an unreadable local profile. */ }
    }
  } catch { /* Storage may be unavailable in a private session. */ }
  return publicRoster(edits)
}
function usePublicRoster() {
  const [members, setMembers] = useState(readRoster)
  useEffect(() => {
    const update = (event: StorageEvent) => {
      if (!event.key || event.key.startsWith(profilePrefix)) setMembers(readRoster())
    }
    window.addEventListener('storage', update)
    return () => window.removeEventListener('storage', update)
  }, [])
  return members
}

const formatNumber = new Intl.NumberFormat('en-US')
function PagedRows<T>({ rows, label, size = 18, children }: {
  rows: T[]; label: string; size?: number; children: (slice: T[], start: number) => ReactNode
}) {
  const [requested, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(rows.length / size))
  const page = Math.min(requested, pages), start = (page - 1) * size, end = Math.min(start + size, rows.length)
  return <><div className="pub-result-bar"><span role="status">{end ? `${start + 1}–${formatNumber.format(end)} of ` : ''}<strong>{formatNumber.format(rows.length)}</strong> {label}</span>
    {pages > 1 && <nav aria-label={label + ' pages'}>
      <button aria-label="Previous page" disabled={page === 1} onClick={() => setPage(page - 1)}>‹</button>
      <label>Page <input key={page} type="number" min={1} max={pages} defaultValue={page} aria-label="Page number"
        onBlur={e => {
          const input = e.currentTarget
          if (input.value && input.validity.valid) setPage(input.valueAsNumber)
          else input.value = String(page)
        }} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}/></label><span>/ {pages}</span>
      <button aria-label="Next page" disabled={page === pages} onClick={() => setPage(page + 1)}>›</button>
    </nav>}
  </div>{children(rows.slice(start, end), start)}</>
}
function Tabs({choices,value,choose,label}:{choices:string[],value:string,choose:(s:string)=>void,label:string}){
 return <div className="pub-tabs" aria-label={label}>{choices.map(v=><button key={v} aria-pressed={v===value} onClick={()=>choose(v)}>{v}</button>)}</div>
}
function Panel({props,title,lead,children,variant}:{props:PageProps,title:string,lead?:string,children:ReactNode,variant:string}){
 const ref=useRef<HTMLDialogElement>(null),[link,setLink]=useState('')
 const close=()=>props.go('/')
 useEffect(()=>{const el=ref.current!;const prior=document.body.style.overflow;el.showModal();document.body.style.overflow='hidden';return()=>{el.close();document.body.style.overflow=prior}},[])
 async function copy(){try{await navigator.clipboard.writeText(location.href);setLink('Local link copied.')}catch{setLink(location.href)}}
 return <><Landing {...props}/><dialog ref={ref} aria-labelledby="pub-title" className={'pub-dialog '+variant} onKeyDownCapture={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}}} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}}}>
 <main className="pub"><header className="pub-head"><div>{variant==='shop'&&<small>THE ROTFINDERS STORE</small>}<h1 id="pub-title">{title}</h1>{lead&&<p>{lead}</p>}</div><div>
 {variant!=='event'&&<button onClick={copy} aria-label="Copy local link">↗</button>}<button aria-label="Close" onClick={close}>×</button></div></header>
 {link&&<p role="status">{link}</p>}{children}</main></dialog></>
}
function MemberListings({items}:{items:Item[]}) {
  return <div className="pub-members-list">{items.length ? <PagedRows rows={items} size={6} label="listings">
    {list => list.map(i => <a key={i.id} href={'/listing/'+i.id}>{i.name} ↗</a>)}
  </PagedRows> : <small>No active listings.</small>}</div>
}
function Members({props}:{props:PageProps}) {
  const [q, query] = useState(''), [filters, setFilters] = useState<string[]>([]), [selected, select] = useState('')
  const roster = usePublicRoster()
  const listings = useMemo(() => activeListings(props.state.items), [props.state.items])
  const search = q.trim().toLowerCase()
  const rows = useMemo(() => roster.filter(m => {
    if (!m.name.toLowerCase().includes(search)) return false
    const items = listings.get(m.id)
    return filters.every(f => {
      if (f === 'Has listings') return Boolean(items?.length)
      if (f === 'STB' || f === 'Go Up') return items?.some(i => i.game === (f === 'STB' ? 'stb' : 'go-up'))
      return m.tags.includes(f)
    })
  }), [roster, listings, search, filters])
  return <Panel props={props} title="Members" variant="directory" lead="Browse the fictional trading community. Select a member to see their listings.">
    <div className="pub-search"><input aria-label="Search members" type="search" value={q} placeholder="Search members by name" onChange={e => query(e.target.value)}/></div>
    <div className="pub-chips">{['Staff','Middlemen','TRX','YGG','VBJ','CLUB','Has listings','STB','Go Up'].map(f => <button key={f} aria-pressed={filters.includes(f)} onClick={() => setFilters(prev => prev.includes(f) ? prev.filter(v => v !== f) : [...prev,f])}>{f}</button>)}</div>
    <PagedRows key={JSON.stringify([search, filters])} rows={rows} label="members">{visible => <div className="pub-member-grid">{visible.map(m => {
      const items = listings.get(m.id) ?? []
      return <article key={m.id}><button onClick={() => select(selected === m.id ? '' : m.id)} aria-expanded={selected === m.id}>
        <ProfileAvatar name={m.id}/><span className="pub-member-copy"><strong>{m.name}</strong><small>{items.length} {items.length === 1 ? 'listing' : 'listings'}{m.tags.length > 0 && ' · ' + m.tags.join(' · ')}</small></span>
      </button>{selected === m.id && <MemberListings items={items}/>}</article>
    })}</div>}</PagedRows>
    {!rows.length && <div className="pub-empty">No matching members. <button onClick={() => { query(''); setFilters([]) }}>Clear filters</button></div>}
    {props.state.role === 'guest' && <a href="/account?next=/members">Choose a demo account to message members</a>}
  </Panel>
}
const money = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', minimumFractionDigits:0, maximumFractionDigits:2})
function Leaderboard({props}:{props:PageProps}) {
  const defaults = new URLSearchParams(props.path.split('?')[1])
  const [tab,setTab] = useState(defaults.get('tab') === 'founders' ? 'Founders' : defaults.get('tab') === 'boosters' ? 'Boosters' : 'Traders')
  const [span,setSpan] = useState('This week'), [by,setBy] = useState('Money traded')
  const roster = usePublicRoster()
  const rank = useMemo(() => rankMembers(roster, props.state.sales, tab, span, by), [roster, props.state.sales, tab, span, by])
  const metric = tab === 'Traders' ? by : tab === 'Founders' ? 'Founder seat' : tab === 'Boosters' ? 'Boosts' : tab
  return <Panel props={props} title="Leaderboard" variant="ranks" lead={tab === 'Traders' ? 'Fictional traders ranked by completed sales in this demo.' : 'Sample standings from the fictional trading community.'}>
    <Tabs label="Leaderboard category" choices={['Traders','Invites','🔥 Flames & Skulls','Founders','Boosters']} value={tab} choose={setTab}/>
    {tab === 'Traders' && <div className="pub-rank-filters"><Tabs label="Period" choices={['This week','All time']} value={span} choose={setSpan}/><Tabs label="Ranking" choices={['Money traded','Number of trades']} value={by} choose={setBy}/></div>}
    <PagedRows key={tab+span+by} rows={rank} label="ranked members">{(visible, start) => <div className="pub-ranked">
      <div className="pub-ranking-label"><span>Rank / Member</span><span>{metric}</span></div>{visible.map((m,i) => <div className="pub-rank-row" key={m.id}><b>#{formatNumber.format(start+i+1)}</b><ProfileAvatar name={m.id}/><strong>{m.name}</strong><b>{tab === 'Traders' && by === 'Money traded' ? money.format(m.total) : formatNumber.format(m.total)}</b></div>)}
      {!rank.length && <p className="pub-empty">No qualifying activity for this ranking.</p>}
    </div>}</PagedRows>
  </Panel>
}
const shopTabs=[['Memberships','Silver & Gold seller plans','memberships'],['Support RotFinders','RotBooster & RotFounder','supporters'],['Listing Upgrades','Bumps, extensions & extra slots','upgrades'],['Featured Spots','Pin a listing to the top','featured']]
type Offer={title:string,price:string,period:string,points:string[],action:string,gift?:boolean}
const memberships:Offer[]=[
 {title:'Free',price:'$0',period:'forever',points:['5 active listings','7-day duration','Single items','Free relisting'],action:'Your Current Plan'},
 {title:'Silver Status',price:'$5',period:'/ month',points:['12 active listings','14-day duration','Bundles of up to 6','One weekly bump','Storefront and basic analytics'],action:'Get Silver Status',gift:true},
 {title:'Gold Status',price:'$10',period:'/ month',points:['20 active listings','30-day duration','Full base listings','One daily bump','Scheduling, analytics and CSV export'],action:'Get Gold Status',gift:true}
]
const supporters:Offer[]=[
 {title:'RotBooster',price:'$5',period:'/ month',points:['Pink lightning badge','One weekly bump','Five additional slots'],action:'Become a RotBooster',gift:true},
 {title:'RotFounder',price:'$25',period:'one time',points:['25 numbered seats · Sold out','Permanent Founders Wall placement','30 days of Gold'],action:'View the Founders Wall'}
]
function Shop({props,tab}:{props:PageProps,tab:string}){
 const [choice,choose]=useState(0),[action,setAction]=useState(''),[slot,setSlot]=useState(1)
 const prices=['$1.50','$6.49','$11.99']
 const upgrades:Offer[]=[{title:'Bump Packs',price:prices[choice],period:'',points:['Returns a listing to the top','Credits carry over'],action:'Buy Bumps',gift:true},{title:'Permanent Listing Slot',price:'$3',period:'per slot',points:['One extra active listing','Available on every plan'],action:'Add a Slot',gift:true},{title:'Listing Extension',price:'$3',period:'per listing',points:['Adds 30 days to one listing','Available from My Listings'],action:'Go to My Listings',gift:true}]
 const gold=goldPreview(props.state.role)
 const offers=tab==='upgrades'?upgrades:tab==='supporters'?supporters:memberships.map(o=>{
   if (!gold) return o
   if (o.title==='Gold Status') return {...o,action:'Your Current Plan'}
   if (o.title==='Free') return {...o,action:'Manage local plan'}
   return o
 })
 return <Panel props={props} title="RotShop" variant="shop" lead="Memberships, supporter perks and upgrades for your listings"><div className="pub-shop-tabs">{shopTabs.map(([title,desc,id])=><a key={id} href={'/shop/'+id} aria-current={tab===id?'page':undefined}><strong>{title}</strong><small>{desc}</small></a>)}</div>
 {tab==='featured'?<section className="pub-feature"><div><h2>Featured Spots</h2><p>Pin a listing above the marketplace feed.</p><div className="pub-slots">{Array.from({length:9},(_,i)=><button key={i} aria-pressed={slot===i+1} onClick={()=>setSlot(i+1)}>#{i+1} · ${i<2?10:i<5?5:3}/day</button>)}</div></div><div><h3>Spot #{slot}</h3><p>${slot<3?10:slot<6?5:3} / day</p><button onClick={()=>setAction('Feature a listing in spot '+slot)}>Feature a Listing</button><button onClick={()=>setAction('Gift Featured Spots')}>Gift Featured Spots</button></div></section>:
 <>{tab==='memberships'&&<p>Your Plan: <b>{gold?'Gold · local preview':'Free'}</b></p>}<div className="pub-offer-grid">{offers.map((o,i)=><article key={o.title} className={'pub-offer group-'+i}><small>{tab==='memberships'?(i?'SELLER PLAN':'EVERY ACCOUNT'):tab==='supporters'?'SUPPORTER':['VISIBILITY','CAPACITY','TIME'][i]}</small><h2>{o.title}</h2>
 {o.title==='Bump Packs'&&<div className="pub-chips">{['1 Bump','5 Bumps','10 Bumps'].map((n,j)=><button key={n} aria-pressed={j===choice} onClick={()=>choose(j)}>{n} {prices[j]}</button>)}</div>}
 <p className="pub-price">{o.price} <small>{o.period}</small></p><ul>{o.points.map(line=><li key={line}>{line}</li>)}</ul>
 <button disabled={o.action==='Your Current Plan'} onClick={()=>o.action==='Manage local plan'?props.go('/dashboard/membership'):o.title==='RotFounder'?props.go('/leaderboard?tab=founders'):o.title==='Listing Extension'?props.go('/dashboard/listings'):setAction(o.action)}>{o.action}</button>{o.gift&&<button onClick={()=>setAction('Gift '+o.title)}>Gift</button>}
 {o.title==='RotBooster'&&<a href="/leaderboard?tab=boosters">View Supporters →</a>}</article>)}</div></>}
 {action&&<div className="pub-gate" role="status"><strong>{action}</strong><p>{props.state.role==='guest'?'Sign in to continue.':'The local demo previews this offer. Its catalog contains no checkout.'}</p>{props.state.role==='guest'&&<button onClick={()=>props.go('/account?next='+encodeURIComponent(props.path))}>Choose demo account</button>}<button onClick={()=>setAction('')}>Dismiss</button></div>}
 </Panel>
}
const days=['Opening day','RotFinders','YGG','TRX','RotFinders','YGG','YGG','TRX','RotFinders','YGG','TRX','RotFinders','RotFinders','YGG','TRX','RotFinders','YGG','TRX','TRX','RotFinders','YGG','TRX','RotFinders','Silver','Gold']
function Advent({props}:{props:PageProps}){
 const [day,choose]=useState(1)
 return <Panel props={props} title="25 Days of Giveaways" variant="event" lead="December 1–25 · RotFinders, TRX & YGG"><div className="pub-advent"><section><h2>Giveaway calendar</h2><div className="pub-calendar">{days.map((label,i)=><button key={i} aria-label={'Day '+(i+1)+' · '+label} aria-pressed={day===i+1} onClick={()=>choose(i+1)}><small>DEC</small><b>{i+1}</b><small>{label}</small></button>)}</div></section>
 <aside><small>DECEMBER {day}</small><h2>{day===1?'Opening day':days[day-1]}</h2>{day===1?<><Art art={rainbowMobytron}/><h3>Day 1: Rainbow Mobytron + 9 more</h3><a href="/giveaways">View giveaway →</a></>:<p>Opens December {day}.</p>}</aside></div></Panel>
}
function Middleman({props}:{props:PageProps}){
 const [step,setStep]=useState(0),[game,setGame]=useState('Steal the Brainrot'),[server,setServer]=useState('TRX'),[partner,setPartner]=useState(''),[items,setItems]=useState(''),[price,setPrice]=useState(''),[saved,save]=useState(false)
 return <main className="pub pub-ticket"><a href="/">← Back to RotFinders</a><h1>Middleman Ticket Builder</h1><p>Prepare a trade request for a TRX or YGG middleman.</p>
 {props.state.role==='guest'?<section className="pub-box"><h2>How it works</h2><ol>{['Choose a game and a server.','Identify your trading partner.','Add the items and price.','Review the request.'].map(t=><li key={t}>{t}</li>)}</ol><a className="pub-action" href="/account?next=/middleman">Choose a demo account to start</a></section>:
 <form className="pub-box" onSubmit={e=>{e.preventDefault();if(step<3)setStep(step+1);else save(true)}}><small>STEP {step+1} OF 4</small><h2>{['Game and server','Trading partner','Items and price','Ticket preview'][step]}</h2>
 {step===0?<><label>Game<select value={game} onChange={e=>setGame(e.target.value)}><option>Steal the Brainrot</option><option>Go Up</option></select></label><label>Community<select value={server} onChange={e=>setServer(e.target.value)}><option>TRX</option><option>YGG</option></select></label></>:
 step===1?<label>Partner name<input required maxLength={48} value={partner} onChange={e=>setPartner(e.target.value)}/></label>:
 step===2?<><label>Trade details<textarea required value={items} maxLength={1000} onChange={e=>setItems(e.target.value)}/></label><label>Trade value ($)<input required type="number" min="0" step=".01" value={price} onChange={e=>setPrice(e.target.value)}/></label></>:
 <p>{server} · {game} · {partner} · ${price}<br/>{items}</p>}
 {step>0&&<button type="button" onClick={()=>{save(false);setStep(step-1)}}>Back</button>}<button disabled={saved}>{step<3?'Continue':'Finish local preview'}</button>
 {saved&&<p role="status">Local ticket preview complete.</p>}</form>}</main>
}
function MiddlemenList() {
  const members = usePublicRoster().filter(m => m.tags.includes('Middlemen'))
  return <section className="pub-box"><h2>Demo middlemen</h2><p>Fictional members listed for the local ticket preview.</p>
    <PagedRows rows={members} label="middlemen">{visible => visible.map(m => <div key={m.id} className="pub-winner"><b>{m.name}</b><small>{m.tags.join(' · ')}</small></div>)}</PagedRows>
    <a href="/middleman">Request a middleman →</a></section>
}
function Community({props}:{props:PageProps}){
 const [tab,choose]=useState('Discords')
 return <main className="pub pub-communities"><a href="/">← Back to RotFinders</a><h1>Discords &amp; Middlemen</h1><Tabs label="Community section" choices={['Discords','Middlemen']} value={tab} choose={choose}/>
 {tab==='Discords'?<div className="pub-offer-grid">{['TRX','YGG'].map(t=><article key={t} className="pub-box"><div className={'pub-banner '+t}>{t}</div><h2>{t}</h2><p>Trading and middleman services.</p><a href="/middleman">Prepare a ticket →</a></article>)}</div>:<MiddlemenList/>}
 <details className="pub-box"><summary>How to trade safely with a middleman</summary><p>Use a verified middleman. Review both sides of the trade before preparing your ticket.</p><a href="/middleman">Middleman Ticket Builder</a></details><a href="/members">Browse all members →</a></main>
}
const faqGroups=[
 ['Getting started',[['What is RotFinders?','A marketplace for collectors in Steal the Brainrot and Go Up.','/'],['Is RotFinders free?','Both game markets are available to guests.','/market/stb'],['How do I sign in?','Choose a fictional buyer or seller to use a local account.','/account']]],
 ['Buying and selling',[['How do I list a Brainrot?','Add it to inventory and publish it from its item card.','/dashboard/inventory'],['Does RotFinders hold my items or money?','Trades in the recreation use fictional items and local messages.','/market/stb'],["What’s a middleman, and how do I get one?",'A middleman helps supervise a trade. Open the ticket builder to preview a request.','/middleman'],['What are sold comps?','They show recorded sale prices and distinguish seller reports from middleman verification.','/sold/stb']]],
 ['Memberships and purchases',[['What do memberships include?','The RotShop lists listing limits, bumps and seller tools for each tier.','/shop/memberships'],['How do I pay?','The local shop provides offer previews and tier details.','/shop']]],
 ['Privacy and support',[['Who can see my messages?','The local inbox displays conversations for the selected demo identity.','/inbox'],['Can I hide that I’m online?','The demo provides discoverability settings in the account dashboard.','/dashboard/settings'],['I was restricted or banned. Can I appeal?','The Support section includes an appeals entry point.','/dashboard/support'],['How do I contact RotFinders?','Open Support to preview a local ticket.','/dashboard/support']]]
] as const
function Faq(){return <main className="pub pub-article"><a href="/">← Back to RotFinders</a><h1>FAQ</h1>{faqGroups.map(([heading,rows])=><section key={heading}><h2>{heading}</h2>{rows.map(([q,a,link])=><details key={q}><summary>{q}</summary><p>{a}</p><a href={link}>Open {link==='/'?'RotFinders':link.split('/').filter(Boolean).at(-1)} →</a></details>)}</section>)}<a href="/dashboard/support">Open a support ticket →</a></main>}
const promos=[['25 SEATS','Become a RotFounder','$25 supporter seats with a numbered badge.','/shop/supporters'],['GOLD','Gold Status · $10 a month','Seller tools, full-base listings and daily bumps.','/shop/memberships'],['SILVER','Silver Status · $5 a month','Bundles, weekly bumps and a storefront.','/shop/memberships'],['SUPPORT','Become a RotBooster','Monthly supporter badge and listing extras.','/shop/supporters'],['BUMPS','Bump back to the top','Return a listing to the top of the market.','/shop/upgrades']]
export default function Public(props:PageProps){
 const base=props.path.split('?')[0]
 const article=informationPage(base)
 if(article)return article
 if(base==='/members')return <Members props={props}/>
 if(base==='/leaderboard')return <Leaderboard props={props}/>
 if(base.startsWith('/shop'))return <Shop props={props} tab={base.split('/')[2]||'memberships'}/>
 if(base==='/middleman')return <Middleman props={props}/>
 if(base==='/communities')return <Community props={props}/>
 if(base==='/advent')return <Advent props={props}/>
 if(base==='/faq')return <Faq/>
 if(base==='/promos')return <main className="pub pub-article"><a href="/">← Back to RotFinders</a><h1>Promos</h1><p>Deals, events and news from RotFinders.</p>{promos.map(([badge,title,desc,href],i)=><a key={badge} href={href} className={'pub-promo p-'+i}><small>{badge}</small><h2>{title}</h2><p>{desc}</p><b>Visit RotShop →</b></a>)}</main>
 if(base==='/giveaways')return <main className="pub pub-giveaways"><a href="/">← Back to RotFinders</a><h1>GIVEAWAYS</h1><article className="pub-give-card"><div><small>DECEMBER 1</small><h2>Day 1: Rainbow Mobytron + 9 more</h2><p>25 Days of Giveaways</p><a href="/advent">Open giveaway calendar →</a></div><Art art={rainbowMobytron}/></article><details className="pub-box"><summary>Recent winners</summary><p>No fixture winners yet.</p></details></main>
 return <main className="pub pub-article"><a href="/">← Back to RotFinders</a><h1>{titleMap[base]||'Page unavailable'}</h1>{base==='/academy'&&<section className="pub-box"><h2>Getting started</h2><p>Practice finding a listing and contacting its seller.</p><a href="/market/stb">Explore listings →</a></section>}</main>
}
