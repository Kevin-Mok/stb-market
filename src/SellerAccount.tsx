import { ProfileAvatar } from './ProfileAvatar'
import { useState } from 'react';
import type { PageProps } from './store';
import { Dialog, Empty, Tabs } from './SellerUI';
import { Art } from './art';
import './account-panels.css';

type Profile = { display: string; bio: string; badge: string; discoverable: boolean; alerts: boolean };
type Ticket = { id: string; title: string; body: string; kind: string };
function read(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
}
function profileFor(role: string): Profile {
  const raw = read('rotfinders.demo.profile.' + role);
  const fallback = { display: 'Demo ' + role, bio: '', badge: 'Collector', discoverable: true, alerts: true };
  if (!raw || typeof raw !== 'object') return fallback;
  return { display: 'display' in raw && typeof raw.display === 'string' ? raw.display : fallback.display,
    bio: 'bio' in raw && typeof raw.bio === 'string' ? raw.bio : '', badge: 'badge' in raw && typeof raw.badge === 'string' ? raw.badge : 'Collector',
    discoverable: 'discoverable' in raw ? raw.discoverable === true : true, alerts: 'alerts' in raw ? raw.alerts === true : true };
}
function Settings({state}:PageProps) {
  const [form,setForm]=useState(()=>profileFor(state.role))
  const [preview,setPreview]=useState(false)
  const [blocked,setBlocked]=useState(false)
  const [saved,setSaved]=useState('')
  const [preferences,setPreferences]=useState(()=>preferenceMap('notifications',state.role))
  const [editing,setEditing]=useState(true)
  function save(next:Profile) {
    try {
      localStorage.setItem('rotfinders.demo.profile.'+state.role,JSON.stringify(next))
      setForm(next);setSaved('Saved to this demo profile.')
    }catch {setSaved('Storage unavailable. Please try again.')}
  }
  function toggleNotice(name:string) {
    const next={...preferences,[name]:name==='Messages · In app'?!form.alerts:preferences[name]===false}
    try {localStorage.setItem('rotfinders.demo.notifications.'+state.role,JSON.stringify(next));setPreferences(next)}
    catch {setSaved('Storage unavailable. Please try again.');return}
    if(name==='Messages · In app')save({...form,alerts:next[name]})
  }
  return <><h1>Settings &amp; Profile</h1>
    <section className="sd-panel"><h2>Account</h2><div className="ap-row"><div className="profile-identity"><ProfileAvatar name={state.role} /><div><b>Discord account</b><p>Demo {state.role}</p></div></div>
      <button onClick={()=>setEditing(!editing)} aria-expanded={editing}>Edit profile</button></div>
      {editing&&<form onSubmit={e=>{e.preventDefault();if(form.display.trim())save({...form,display:form.display.trim()})}}>
        <label>Display name<input required maxLength={40} value={form.display} onChange={e=>{setSaved('');setForm({...form,display:e.target.value})}}/></label>
        <label>Bio<textarea maxLength={300} value={form.bio} onChange={e=>{setSaved('');setForm({...form,bio:e.target.value})}}/></label>
        <div className="sd-row"><button className="sd-primary">Save profile</button><button type="button" onClick={()=>setPreview(true)}>Preview profile</button></div></form>}
    </section>
    <section className="sd-panel"><h2>Privacy</h2><label className="sd-check"><input type="checkbox" checked={form.discoverable} onChange={e=>save({...form,discoverable:e.target.checked})}/>Show my profile in member discovery</label>
      <div className="ap-row"><span>Blocked users</span><button onClick={()=>setBlocked(true)}>Manage</button></div></section>
    <section className="sd-panel"><h2>Notifications</h2><details><summary>All notification settings</summary>
      <div className="ap-notices"><strong>Activity</strong><strong>In app</strong><strong>Discord</strong>
      {['Messages','Trades','Wishlist matches','Listings','Featured','Support','Account'].map(kind=><div className="ap-notice-row" key={kind}><span>{kind}</span>
        {['In app','Discord'].map(channel=>{const key=kind+' · '+channel;return <input key={key} aria-label={key} type="checkbox" checked={key==='Messages · In app'?form.alerts:preferences[key]!==false} onChange={()=>toggleNotice(key)}/>})}</div>)}</div>
      <small>Discord choices are recorded in this local profile.</small></details></section>
    <section className="sd-panel"><h2>Achievements</h2><label>Profile badge<select value={form.badge} onChange={e=>save({...form,badge:e.target.value})}>{['Collector','Trader','None'].map(b=><option key={b}>{b}</option>)}</select></label></section>
    {saved&&<p role="status">{saved}</p>}{blocked&&<Dialog title="Blocked users" close={()=>setBlocked(false)}><Empty title="No blocked users"/></Dialog>}
    {preview&&<Dialog title="Profile preview" close={()=>setPreview(false)}><h3 className="profile-identity"><ProfileAvatar name={state.role} size={48} />{form.display}</h3><p>{form.bio||'No bio yet.'}</p>{form.badge!=='None'&&<small>{form.badge}</small>}</Dialog>}</>
}
function preferenceMap(section:string,role:string):Record<string,boolean> {
  const value=read('rotfinders.demo.'+section+'.'+role)
  if(!value||typeof value!=='object'||Array.isArray(value))return {}
  return Object.fromEntries(Object.entries(value).filter(([,v])=>typeof v==='boolean'))
}
function Support({ state }: PageProps) {
  const key = 'rotfinders.demo.support.' + state.role;
  const [tickets, setTickets] = useState<Ticket[]>(() => {
    const data = read(key);
    return Array.isArray(data) ? data.filter(t => t && ['id','kind','title','body'].every(field => typeof t[field] === 'string')) : [];
  });
  const [form, setForm] = useState('');
  const [category, setCategory] = useState('All tickets');
  const [error, setError] = useState('');
  const rows=tickets.filter(t=>category==='All tickets'||(category==='Appeals')===(t.kind==='Appeal'));
  return <><div className="sd-heading"><h1>Support</h1><div className="sd-row"><button onClick={() => setForm('Appeal')}>Submit an appeal</button><button className="sd-primary" onClick={() => setForm('Ticket')}>New ticket</button></div></div>
    <Tabs values={['All tickets','Support tickets','Appeals']} active={category} set={setCategory}/><section className="sd-panel"><h2>My tickets</h2>{rows.length ? rows.map(t => <details key={t.id}><summary>{t.title} · Open</summary><small>{t.kind}</small><p>{t.body}</p></details>) : <Empty title="No support tickets" />}</section>
    {form && <Dialog title={form === 'Appeal' ? 'Submit an appeal' : 'New support ticket'} close={() => setForm('')}><form onSubmit={e => {
      e.preventDefault(); const fields = new FormData(e.currentTarget);
      const title = String(fields.get('title') || '').trim(), body = String(fields.get('body') || '').trim();
      if (!title || !body) return;
      const next = [{ id: crypto.randomUUID(), title, body, kind: form }, ...tickets];
      try { localStorage.setItem(key, JSON.stringify(next)); setTickets(next); setCategory('All tickets'); setForm(''); setError(''); } catch { setError('Storage unavailable. Your draft is still open.'); }
    }}><p>Saved on this device for the demo.</p><label>Subject<input name="title" required maxLength={100} /></label><label>Description<textarea name="body" required maxLength={2000} /></label><button className="sd-primary">Save {form.toLowerCase()}</button>{error&&<p role="alert">{error}</p>}</form></Dialog>}</>;
}
type AccountProps=PageProps&{section:string,downloadCsv?:(name:string,rows:(string|number)[][])=>void}
type MembershipProps=PageProps&{gold:boolean,changeGold:(gold:boolean)=>void}
function Membership({state,gold,changeGold,go}:MembershipProps) {
  const [history,showHistory]=useState(false)
  const active=state.items.filter(i=>i.owner===state.role&&i.status==='listed').length
  return <><h1>Membership &amp; Perks</h1><section className="sd-panel ap-plan-current"><small>CURRENT MEMBERSHIP</small><h2>{gold?'Gold · local preview':'Free'}</h2><div className="ap-row"><span>{active} active listings</span><b>{gold?20:5} listing slots</b></div></section>
    <div className="ap-plans">{[['Free','5 listings','7-day listings','Single items'],['Silver','12 listings','14-day listings','1 weekly bump'],['Gold','20 listings','30-day listings','1 daily bump']].map(([name,...perks])=><section className="sd-panel" key={name}><h2>{name}</h2><ul>{perks.map(v=><li key={v}>{v}</li>)}</ul></section>)}</div>
    <section className="sd-panel"><div className="ap-row"><div><h2>Membership perks</h2><p>Preview Gold controls for this demo account.</p></div><button className="sd-primary" onClick={()=>changeGold(!gold)}>{gold?'Return to Free':'Preview Gold locally'}</button></div>
    <button onClick={()=>go('/shop/memberships')}>Compare Silver and Gold</button></section>
    <section className="sd-panel"><div className="ap-row"><h2>Membership history</h2><button onClick={()=>showHistory(!history)} aria-expanded={history}>View history</button></div>{history&&<Empty title="No membership purchases"/>}</section></>
}
function Analytics(props:AccountProps&{gold:boolean}) {
  const {state,go,gold,downloadCsv}=props
  const [range,setRange]=useState('30 Days'),[gate,setGate]=useState(false)
  const own=state.items.filter(i=>i.owner===state.role&&i.status==='listed')
  const sales=state.sales.filter(s=>s.owner===state.role&&(range==='All time'||Date.parse(s.date)>=Date.now()-parseInt(range)*864e5))
  const total=sales.reduce((v,s)=>v+s.price,0)
  return <><h1>Analytics</h1><div className="ap-row"><h2>Sales overview</h2><button onClick={()=>{if(!gold){setGate(true);return}if(downloadCsv)downloadCsv('sales-analytics',[['Date','Item','Sale price'],...sales.map(s=>[s.date,state.items.find(i=>i.id===s.itemId)?.name||'Sale',s.price])]);else go('/dashboard/sales')}}>Export sales CSV {gold?'':'· Gold'}</button></div>
    <Tabs values={['7 Days','30 Days','90 Days','All time']} active={range} set={setRange}/>
    <div className="ap-metrics">{[['Sales recorded',sales.length],['Total sold','$'+total.toFixed(2)],['Active listings',own.length]].map(([name,value])=><div className="sd-panel" key={name}><small>{name}</small><b>{value}</b></div>)}</div>
    <section className="sd-panel"><div className="ap-row"><h2>Recent sales</h2><button onClick={()=>go('/dashboard/sales')}>Sold History</button></div>
    {sales.length?<ul className="ap-ledger">{sales.slice(0,5).map(s=><li key={s.id}><span>{state.items.find(i=>i.id===s.itemId)?.name||'Sale'}</span><b>${s.price.toFixed(2)}</b></li>)}</ul>:<Empty title="No sales in this range"/>}</section>
    {gold?<section className="sd-panel"><h2>Listing performance</h2><ul className="ap-ledger">{own.slice(0,8).map(i=><li key={i.id}><span>{i.name}</span><small>{state.messages.filter(m=>m.itemId===i.id&&m.to===state.role).length} messages</small></li>)}</ul></section>:
    <section className="sd-panel ap-gate"><h2>Listing performance</h2><p>Silver and Gold members can view listing performance.</p><button onClick={()=>go('/dashboard/membership')}>View membership perks</button></section>}
    {gate&&<Dialog title="Gold sales export" close={()=>setGate(false)}><p>Sales CSV export is available with Gold.</p><button onClick={()=>go('/dashboard/membership')}>View membership perks</button></Dialog>}</>
}
function Storefront({state,go,gold}:PageProps&{gold:boolean}) {
  const profile=profileFor(state.role)
  const key='rotfinders.demo.storefront.'+state.role
  const [headline,setHeadline]=useState(()=>{const v=read(key);return typeof v==='string'?v:''})
  const [preview,setPreview]=useState(false),[notice,setNotice]=useState('')
  const listed=state.items.filter(i=>i.owner===state.role&&i.status==='listed')
  return <><h1>My Storefront</h1><div className="ap-row"><span>{profile.display}</span><button onClick={()=>setPreview(true)}>Preview storefront</button></div>
    <section className="sd-panel"><div className="ap-row"><div><h2>Edit profile</h2><p>{profile.bio||profile.display}</p></div><button onClick={()=>go('/dashboard/settings')}>Edit profile</button></div></section>
    <section className="sd-panel"><h2>Storefront</h2><p>{listed.length} active listings</p>
    {gold?<form onSubmit={e=>{e.preventDefault();try{localStorage.setItem(key,JSON.stringify(headline.trim()));setNotice('Storefront saved.')}catch{setNotice('Storage unavailable. Please try again.')}}}>
      <label>Storefront headline<input maxLength={90} value={headline} onChange={e=>{setHeadline(e.target.value);setNotice('')}}/></label><button className="sd-primary">Save storefront</button>{notice&&<p role="status">{notice}</p>}</form>:
      <div className="ap-row"><p>Membership unlocks extra storefront options.</p><button onClick={()=>go('/dashboard/membership')}>View membership perks</button></div>}
    <button onClick={()=>go('/dashboard/listings')}>Manage listings</button></section>
    {preview&&<Dialog title={profile.display+' · Storefront'} close={()=>setPreview(false)}>{gold&&headline&&<h3>{headline}</h3>}{listed.map(i=><div className="sd-review" key={i.id}><Art art={i}/><strong>{i.name}</strong></div>)}{!listed.length&&<Empty title="No active listings"/>}</Dialog>}</>
}
export function AccountPage(props:AccountProps) {
  const {state,go,section}=props
  const goldKey='rotfinders.demo.gold.'+state.role
  const [gold,setGold]=useState(()=>{try{return localStorage.getItem(goldKey)==='on'}catch{return false}})
  const [tab,setTab]=useState(section==='promotions'?'Featured':'All')
  const [filter,setFilter]=useState('All')
  const readKey='rotfinders.demo.noticeRead.'+state.role
  const [seen,setSeen]=useState<string[]>(()=>{const v=read(readKey);return Array.isArray(v)?v.filter(x=>typeof x==='string'):[]})
  const [issue,setIssue]=useState('')
  const profile=profileFor(state.role)
  const sales=state.sales.filter(s=>s.owner===state.role)
  const incoming=profile.alerts?state.messages.filter(m=>m.to===state.role):[]
  function changeGold(next:boolean) {
    try{localStorage.setItem(goldKey,next?'on':'off');setGold(next);setIssue('')}catch{setIssue('Storage unavailable. Please try again.')}
  }
  function markRead(ids:string[]) {
    const next=[...new Set([...seen,...ids])]
    try{localStorage.setItem(readKey,JSON.stringify(next));setSeen(next)}catch{setIssue('Storage unavailable. Please try again.')}
  }
  switch(section){
    case 'settings':return <Settings {...props}/>
    case 'support':return <Support {...props}/>
    case 'membership':return <><Membership {...props} gold={gold} changeGold={changeGold}/>{issue&&<p role="alert">{issue}</p>}</>
    case 'analytics':return <Analytics {...props} gold={gold}/>
    case 'storefront':return <Storefront {...props} gold={gold}/>
    case 'promotions':return <><h1>My Promotions</h1><div className="ap-two"><button className="sd-panel ap-promo" onClick={()=>setTab('Featured')}><small>Featured placements</small><b>0 running</b></button>
      <button className="sd-panel ap-promo" onClick={()=>setTab('Bumps')}><small>Available bumps</small><b>{gold?'1 · Gold preview':'0'}</b></button></div>
      <Tabs values={['Featured','Bumps','History']} active={tab} set={setTab}/>
      {tab==='Bumps'?<section className="sd-panel"><h2>Bumps</h2><p>{gold?'Daily bump included in the Gold preview.':'Get bumps for your active listings.'}</p><button onClick={()=>go('/shop/upgrades')}>View bump packs</button></section>:<section className="sd-panel"><h2>{tab==='History'?'Promotion history':'Running promotions'}</h2><Empty title={tab==='History'?'No past promotions':'No running promotions'}/>{tab==='Featured'&&<button onClick={()=>go('/shop/featured')}>View featured spots</button>}</section>}</>
    case 'transactions':return <><h1>Transactions</h1><Tabs values={['All','Pending','Completed','Cancelled']} active={tab} set={setTab}/>
      <section className="sd-panel">{(tab==='All'||tab==='Completed')&&sales.length?<ul className="ap-ledger">{sales.map(s=><li key={s.id}><div><b>{state.items.find(i=>i.id===s.itemId)?.name||'Sale'}</b><p>Completed · {s.date.slice(0,10)}</p></div><strong>${s.price.toFixed(2)}</strong></li>)}</ul>:<Empty title={tab==='All'?'No transactions':'No '+tab.toLowerCase()+' transactions'}/>}</section></>
    case 'notifications':{
      const entries=incoming.filter(m=>filter!=='Unread'||!seen.includes(m.id))
      return <><h1>Notifications</h1><div className="ap-filter"><label>Filter notifications<select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option><option>Unread</option><option>Messages</option></select></label><button disabled={!incoming.some(m=>!seen.includes(m.id))} onClick={()=>markRead(incoming.map(m=>m.id))}>Mark all as read</button></div>
      <section className="sd-panel">{entries.length?entries.map(m=><div className="ap-row" key={m.id}><span>{!seen.includes(m.id)&&<b>New · </b>}Message about {state.items.find(i=>i.id===m.itemId)?.name||'an item'}</span><button onClick={()=>{markRead([m.id]);go('/inbox')}}>Open inbox</button></div>):<Empty title={profile.alerts?'No notifications':'Message notifications are off'}/>}</section>{issue&&<p role="alert">{issue}</p>}</>
    }
    default:return <><h1>Dashboard</h1><button onClick={()=>go('/dashboard')}>Return to Overview</button></>
  }
}
