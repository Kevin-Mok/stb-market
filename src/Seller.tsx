import { useMemo, useRef, useState, type FormEvent } from 'react';
import { goldPreview, type Item, type PageProps, type Role } from './store';
import SalesPager from './SalesPager';
import { Art } from './art';
import InventoryWizard, { gameNames } from './InventoryWizard';
import { publishItem, recordSale } from './seller-actions';
import { AccountPage } from './SellerAccount';
import { Dialog, Empty, Tabs } from './SellerUI';
import './seller.css';

const navigation = [
  ['', 'Overview'], ['listings', 'My Listings'], ['inventory', 'My Inventory'], ['sales', 'Sold History'],
  ['promotions', 'My Promotions'], ['analytics', 'Analytics'], ['storefront', 'My Storefront'], ['membership', 'Membership & Perks'],
  ['transactions', 'Transactions'], ['notifications', 'Notifications'], ['support', 'Support'], ['settings', 'Settings & Profile'],
];
const limitFor = (role: Role) => goldPreview(role) ? 20 : 5;
const money = (price: number) => price.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
function downloadCsv(name: string, rows: (string | number)[][]) {
  const text = rows.map(row => row.map(value => {
    const raw = String(value);
    const neutral = /^[=+@\-\t\r]/.test(raw) ? "'" + raw : raw;
    return '"' + neutral.replaceAll('"', '""') + '"';
  }).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  a.download = name + '.csv'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
function Publish({ item, update, close, limitReached }: { item: Item; update: PageProps['update']; close: () => void; limitReached:boolean }) {
  const [mode, setMode] = useState<Item['mode']>('sale');
  const [price, setPrice] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    if (limitReached) return;
    update(state => publishItem(state, item.id, mode === 'trade' ? 0 : Number(price), mode,limitFor(state.role)));
    close();
  }
  return <Dialog title="Publish listing" close={close}><form onSubmit={submit}>
    <div className="sd-review"><Art art={item} /><strong>{item.name}</strong></div>
    <label>Listing type<select value={mode} onChange={e => setMode(e.target.value as Item['mode'])}><option value="sale">For sale</option><option value="trade">Trade only</option><option value="auction">Auction</option></select></label>
    {mode !== 'trade' && <label>{mode === 'auction' ? 'Starting price' : 'Price'} ($)<input type="number" step="0.01" min="0.01" required value={price} onChange={e => setPrice(e.target.value)} /></label>}
    <button disabled={limitReached} className="sd-primary">Publish listing</button>{limitReached && <p role="alert">All listing slots are in use. Record a sale to free a slot.</p>}
  </form></Dialog>;
}
function SaleForm({ state, update, close, kind, initialId }: PageProps & { close: () => void; kind: 'base'|'single'; initialId?: string }) {
  const eligible = state.items.filter(item => item.owner === state.role && item.status !== 'sold');
  const [game, setGame] = useState(eligible.find(i => i.id === initialId)?.game || eligible[0]?.game || 'stb');
  const choices = eligible.filter(i => i.game === game);
  const [ids, setIds] = useState<string[]>(initialId ? [initialId] : []);
  const [price, setPrice] = useState('');
  const [error, setError] = useState('');
  return <Dialog title={kind === 'base' ? 'Full Base Sale' : 'Record a Sale'} close={close}>
    {!eligible.length ? <Empty title="No items available to record">Add an item to your inventory first.</Empty> :
    <form onSubmit={e => {
      e.preventDefault();
      if (!ids.length) { setError('Select an item to record this sale.'); return; }
      update(s => recordSale(s, ids, Number(price), kind)); close();
    }}>
      <label>Game<select aria-label="Game" value={game} onChange={e => { setGame(e.target.value as Item['game']); setIds([]); }}><option value="stb">{gameNames.stb}</option><option value="go-up">Go Up</option></select></label>
      <fieldset><legend>{kind === 'base' ? 'Items in this base' : 'Item sold'}</legend>
      {choices.map(i => <label key={i.id} className="sd-check"><input name="sold-item" type={kind === 'base' ? 'checkbox' : 'radio'} checked={ids.includes(i.id)} onChange={() => {
        setIds(old => kind === 'single' ? [i.id] : old.includes(i.id) ? old.filter(id => id !== i.id) : [...old, i.id]); setError('');
      }} />{i.name} · {i.mutation}</label>)}
      {!choices.length && <p>No eligible items in this game.</p>}</fieldset>
      <label>Sale price ($)<input required type="number" min="0.01" step="0.01" value={price} onChange={e => setPrice(e.target.value)} /></label>
      {error && <p role="alert">{error}</p>}
      <button className="sd-primary">Record sale</button>
    </form>}
  </Dialog>;
}
function Overview({ state, go }: PageProps) {
  const own = state.items.filter(i => i.owner === state.role);
  const recentSales = state.sales.filter(s => s.owner === state.role && Date.parse(s.date) > Date.now() - 30 * 86400000);
  const messages = state.messages.filter(m => m.to === state.role);
  return <>
    <div className="sd-heading"><h1>Overview</h1><button className="sd-primary" onClick={() => go('/dashboard/inventory/add')}>+ Add to Inventory</button></div>
    <div className="sd-stats">{[['Membership', goldPreview(state.role) ? 'Gold' : 'Free'], ['Available listing slots', Math.max(0, limitFor(state.role) - own.filter(i => i.status === 'listed').length)], ['Bumps', goldPreview(state.role) ? 1 : 0], ['Featured placements', 0]].map(([label, value]) => <div className="sd-panel" key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
    <section className="sd-panel"><div className="sd-heading"><h2>Seller Hub</h2><small>Last 30 days</small></div><div className="sd-stats sd-inline">
      <div><small>Recorded sales</small><strong>{recentSales.length}</strong></div><div><small>Sales total</small><strong>{money(recentSales.reduce((sum, sale) => sum + sale.price, 0))}</strong></div>
      <div><small>Active listings</small><strong>{own.filter(i => i.status === 'listed').length}</strong></div></div></section>
    <div className="sd-columns"><section className="sd-panel"><div className="sd-heading"><h2>Messages</h2><button onClick={() => go('/inbox')}>Open inbox</button></div><p>{messages.length ? messages[messages.length - 1].text : 'Your inbox is empty.'}</p></section>
      <section className="sd-panel"><h2>Activity</h2>{recentSales.length ? <p>Recorded a sale for {money(recentSales[0].price)}</p> : <p>No recent sales.</p>}</section></div>
  </>;
}
type Organization = { folders: string[]; byItem: Record<string, string>; Brainrots: string[] };
function blankOrg(): Organization { return { folders: [], byItem: {}, Brainrots: [] }; }
function readOrg(key: string): Organization {
  try {
    const obj = JSON.parse(localStorage.getItem(key) || 'null');
    if (obj && Array.isArray(obj.folders) && obj.folders.every((x: unknown) => typeof x === 'string') && obj.byItem && typeof obj.byItem === 'object' && Object.values(obj.byItem).every(x => typeof x === 'string') && Array.isArray(obj.Brainrots) && obj.Brainrots.every((x: unknown) => typeof x === 'string')) return obj;
  } catch { /* A corrupt optional preference starts empty. */ }
  return blankOrg();
}
function Acquisition({item}:{item:Item}) {
  try {
    const details=JSON.parse(localStorage.getItem('rotfinders.demo.acquired.'+item.owner+'.'+item.id)||'null');
    if (!details || typeof details!=='object') return null;
    return <dl>{[['paid','What you paid ($)'],['date','Date you got it'],['source','Where you got it'],['notes','Notes']].map(([key,label])=>typeof details[key]==='string' && details[key] ? <div key={key}><dt>{label}</dt><dd>{details[key]}</dd></div> : null)}</dl>;
  } catch { return null; }
}
function Inventory(props: PageProps & { listing: boolean }) {
  const { state, go, listing } = props;
  const own = state.items.filter(i => i.owner === state.role);
  const [tab, setTab] = useState(listing ? 'Active' : 'My Items');
  const [filter, setFilter] = useState('All items');
  const [query, setQuery] = useState('');
  const [folder, setFolder] = useState('');
  const [newFolder, setNewFolder] = useState('');
  const [folderOpen, setFolderOpen] = useState(false);
  const [csvGate,setCsvGate]=useState(false);
  const [sheet, setSheet] = useState(false);
  const [edit, setEdit] = useState<Item>();
  const [sell, setSell] = useState<Item>();
  const [organize, setOrganize] = useState<Item>();
  const key = 'rotfinders.demo.org.' + state.role;
  const [org, setOrg] = useState(() => readOrg(key));
  function persist(next: Organization) { localStorage.setItem(key, JSON.stringify(next)); setOrg(next); }
  const items = own.filter(i => {
    if (listing && i.status !== (tab === 'Active' ? 'listed' : tab === 'Drafts' ? 'inventory' : 'sold')) return false;
    if (tab === 'Collection' && !org.Brainrots.includes(i.id)) return false;
    if (folder && org.byItem[i.id] !== folder) return false;
    if (filter === 'Brainrots' && !org.Brainrots.includes(i.id)) return false;
    if (filter === 'Selling' && i.status !== 'listed') return false;
    if (filter === 'Unlisted' && i.status !== 'inventory') return false;
    if (filter === 'Trades' && i.mode !== 'trade') return false;
    if (filter === 'Sold' && i.status !== 'sold') return false;
    if (filter === 'Base paints') return false;
    return i.name.toLowerCase().includes(query.trim().toLowerCase());
  });
  const table = [['Item','Game','Mutation','Level','Status','Price'], ...items.map(i => [i.name, gameNames[i.game], i.mutation, i.level, i.status, i.price])];
  return <>
    <div className="sd-heading sd-inventory-heading"><h1>{listing ? 'My Listings' : 'My Inventory'}</h1><button data-inventory-add className="sd-primary" onClick={() => listing ? setTab('Drafts') : go('/dashboard/inventory/add')}>{listing ? 'Create Listing' : '+ Add Item'}</button>{!listing && <button onClick={()=>setSheet(true)}>Rot Sheet</button>}<button onClick={() => goldPreview(state.role) ? downloadCsv('inventory',table) : setCsvGate(true)}>Export CSV</button></div>
    {!listing && <div className="sd-stats sd-inventory-stats">{[['Total items',own.length],['Unlisted',own.filter(i=>i.status==='inventory').length],['Listed',own.filter(i=>i.status==='listed').length]].map(([label,v])=><div className="sd-panel" key={label}><small>{label}</small><strong>{v}</strong></div>)}</div>}
    <Tabs values={listing ? ['Active','Drafts','Sold'] : ['My Items','Collection']} active={tab} set={setTab} />
    {!listing && <><div className="sd-groups">{['All items','Selling','Brainrots','Base paints'].map(g=><button key={g} aria-pressed={filter===g} onClick={()=>setFilter(g)}>{g==='All items'?'All':g}</button>)}</div><div className="sd-row">{['Unlisted','Trades','Sold'].map(g=><button key={g} aria-pressed={filter===g} onClick={()=>setFilter(filter===g?'All items':g)}>{g}</button>)}</div></>}
    <div className="sd-panel"><div className="sd-toolbar"><label>Search<input type="search" placeholder="Search items…" value={query} onChange={e => setQuery(e.target.value)} /></label>
      {!listing && <><label>Filters<select value={filter} onChange={e => setFilter(e.target.value)}>{['All items','Selling','Brainrots','Base paints','Unlisted','Trades','Sold'].map(v => <option key={v}>{v}</option>)}</select></label>
      <label>Folder<select aria-label="Folder" value={folder} onChange={e => setFolder(e.target.value)}><option value="">All folders</option>{org.folders.map(f => <option key={f}>{f}</option>)}</select></label><button onClick={() => setFolderOpen(true)}>New folder</button></>}
    </div><div className="sd-inv-head"><small>{items.length} {items.length === 1 ? 'item' : 'items'}</small></div>
    {items.length ? <div className="sd-grid">{items.map(i => <article key={i.id} className="sd-card"><div className="sd-art"><Art art={i} /><span>{i.status === 'inventory' ? 'Unlisted' : i.status}</span></div>
      <div className="sd-card-body"><small>{gameNames[i.game]}</small><h3>{i.name}</h3><p>{i.mutation} · Level {i.level}</p>
      <div className="sd-row">{i.status === 'inventory' && <button className="sd-primary" onClick={() => setEdit(i)}>Publish</button>}{i.status === 'listed' && <button className="sd-primary" onClick={() => setSell(i)}>Record sale</button>}
      {!listing && <button onClick={() => setOrganize(i)}>Organize</button>}</div></div></article>)}</div> :
      <Empty title="No items here">{listing && tab === 'Drafts' ? <button onClick={() => go('/dashboard/inventory/add')}>Add to Inventory</button> : 'Change your filters or add an item.'}</Empty>}</div>
    {folderOpen && <Dialog title="New folder" close={() => setFolderOpen(false)}><form onSubmit={e => {
      e.preventDefault(); const name = newFolder.trim(); if (!name) return;
      persist({ ...org, folders: [...new Set([...org.folders, name])] }); setNewFolder(''); setFolderOpen(false);
    }}><label>Folder name<input maxLength={40} required value={newFolder} onChange={e => setNewFolder(e.target.value)} /></label><button className="sd-primary">Create folder</button></form></Dialog>}
    {organize && <Dialog title={organize.name} close={() => setOrganize(undefined)}><Acquisition item={organize}/><label>Folder<select aria-label="Folder" value={org.byItem[organize.id] || ''} onChange={e => persist({ ...org, byItem: { ...org.byItem, [organize.id]: e.target.value } })}><option value="">No folder</option>{org.folders.map(f => <option key={f}>{f}</option>)}</select></label>
    <label className="sd-check"><input type="checkbox" checked={org.Brainrots.includes(organize.id)} onChange={e => persist({ ...org, Brainrots: e.target.checked ? [...org.Brainrots, organize.id] : org.Brainrots.filter(id => id !== organize.id) })} />Add to Collection</label><button onClick={() => setOrganize(undefined)}>Done</button></Dialog>}
    {sheet && <Dialog title="Rot Sheet" close={() => setSheet(false)}><div className="sd-scroll"><table><thead><tr>{table[0].map(x => <th key={x}>{x}</th>)}</tr></thead><tbody>{table.slice(1).map((row, i) => <tr key={i}>{row.map((x, j) => <td key={j}>{x}</td>)}</tr>)}</tbody></table></div></Dialog>}
    {csvGate && <CsvGate go={go} close={()=>setCsvGate(false)}/>}
    {edit && <Publish limitReached={own.filter(i=>i.status==='listed').length>=limitFor(state.role)} item={edit} update={props.update} close={() => setEdit(undefined)} />}
    {sell && <SaleForm {...props} initialId={sell.id} kind="single" close={() => setSell(undefined)} />}
  </>;
}
function CsvGate({go,close}:{go:PageProps['go'];close:()=>void}) {
  return <Dialog title="Gold Status" close={close}><p>CSV export requires Gold Status.</p><button onClick={()=>go('/dashboard/membership')}>View membership perks</button></Dialog>;
}
function Sales(props: PageProps) {
  const [csvGate,setCsvGate]=useState(false);
  const [form, setForm] = useState<'single'|'base'>();
  const [range, setRange] = useState('30');
  const [page, setPage] = useState(1);
  const header = useRef<HTMLDivElement>(null);
  const { state, go } = props;
  const items = useMemo(() => new Map(state.items.map(i => [i.id, i])), [state.items]);
  const sales = useMemo(() => {
    const since = range === 'all' ? -Infinity : Date.now() - Number(range) * 86400000;
    return state.sales.filter(s => s.owner === state.role && (range === 'all' || Date.parse(s.date) >= since))
      .sort((a,b) => b.date.localeCompare(a.date));
  }, [state.sales, state.role, range]);
  const pageSize = 12;
  const pages = Math.ceil(sales.length / pageSize), current = Math.min(pages, page) || 1;
  function exportSales() {
    if (!goldPreview(state.role)) { setCsvGate(true); return; }
    downloadCsv('sold-history', [['Date','Item','Type','Price'], ...sales.map(s =>
      [s.date.slice(0,10), items.get(s.itemId)?.name || 'Item', s.kind, s.price])]);
  }
  return <><div className="sd-heading"><h1>Sold History</h1><div className="sd-row"><button onClick={() => setForm('base')}>Full Base Sale</button><button className="sd-primary" onClick={() => setForm('single')}>Record a Sale</button></div></div>
    <div className="sd-panel sd-sales"><div className="sd-heading" ref={header}><label>Date range<select value={range} onChange={e => { setRange(e.target.value); setPage(1); }}>
      <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="all">All time</option>
    </select></label><button onClick={exportSales}>Export CSV</button></div>
    <p className="sd-sales-count" aria-live="polite"><b>{sales.length.toLocaleString('en-US')} {sales.length === 1 ? 'sale' : 'sales'}</b> · Your demo account</p>
    {sales.length ? <><div className="sd-scroll"><table><thead><tr>{['Date','Item','Type','Price'].map(h => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{sales.slice((current - 1) * pageSize, current * pageSize).map(s => {
        const item = items.get(s.itemId);
        return <tr key={s.id}><td>{s.date.slice(0,10)}</td><td>{item ? <button className="sd-sale-link" onClick={() => go('/sold/'+item.game+'?comp='+encodeURIComponent(s.id))}>{item.name}</button> : 'Item'}</td>
          <td>{{single:'Single',bundle:'Bundle',base:'Full base'}[s.kind]}</td><td>{money(s.price)}</td></tr>;
      })}</tbody></table></div>
      <SalesPager label="Sold history pages" page={current} pages={pages} change={next => {
        setPage(next); header.current?.scrollIntoView({block:'start'});
      }} /></> : <Empty title="No sales in this period">Record a sale to add it to your sold history.</Empty>}</div>
    {csvGate && <CsvGate go={props.go} close={()=>setCsvGate(false)}/>}
    {form && <SaleForm {...props} kind={form} close={() => setForm(undefined)} />}</>;
}
export default function Seller(props: PageProps) {
  const { path, go, state } = props;
  const page = path.split(/[?#]/)[0].split('/').filter(Boolean).slice(1).join('/');
  if (state.role === 'guest') return <section className="sd-shell"><h1>Seller dashboard</h1><p>Choose a local buyer or seller session to open this dashboard.</p></section>;
  return <div className={'sd-shell '+(!page?'sd-overview':'sd-subpage')}>
    <div className="sd-account-title"><h2>My Account</h2><p>Local {state.role}</p></div>
    <nav className="sd-nav" aria-label="Dashboard"><small>QUICK ACTIONS</small>
      <button aria-current={!page?'page':undefined} onClick={()=>go('/dashboard')}>Overview</button><button onClick={()=>go('/inbox')}>Inbox</button><button onClick={()=>go('/wishlist')}>Wishlist</button>
      {['Seller','Account'].map((group,i)=><div className="sd-nav-group" key={group}><small>{group}</small>{navigation.slice(i===0?1:7,i===0?7:undefined).map(([route,label])=><button key={route} aria-current={page.split('/')[0]===route?'page':undefined} onClick={()=>go('/dashboard/'+route)}>{label}</button>)}</div>)}
    </nav>
    <div className="sd-main" key={state.role+'-'+page}>
      {page ? <button className="sd-mobile-back" onClick={()=>go('/dashboard')}>← Dashboard</button> : <MobileNavigation go={go}/>}
      {page==='inventory/add' ? <><Inventory {...props} listing={false}/><InventoryWizard {...props}/></> : ['inventory','listings'].includes(page) ? <Inventory {...props} listing={page==='listings'}/> : page==='sales' ? <Sales {...props}/> : !page ? <Overview {...props}/> : <AccountPage {...props} section={page} downloadCsv={downloadCsv}/>}
    </div></div>;
}
function MobileNavigation({go}:{go:PageProps['go']}) {
  const [group,setGroup]=useState('');
  return <nav className="sd-mobile-quick" aria-label="Dashboard actions"><div className="sd-quick-row"><button onClick={()=>go('/inbox')}>Inbox</button><button onClick={()=>go('/wishlist')}>Wishlist</button><button onClick={()=>go('/dashboard/listings')}>Listings</button></div>
      <div className="sd-row">{['Seller','Account'].map(g=><button key={g} aria-expanded={group===g} onClick={()=>setGroup(group===g?'':g)}>{g} ▾</button>)}</div>
      {group&&<div className="sd-mobile-links"><small>{group}</small>{navigation.slice(group==='Seller'?2:7,group==='Seller'?7:undefined).map(([r,n])=><button key={r} onClick={()=>go('/dashboard/'+r)}>{n}</button>)}</div>}</nav>;
}
