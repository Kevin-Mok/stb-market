import { useEffect, useRef, useState } from 'react';
import type { Game, Item, PageProps } from './store';
import { Art } from './art';
import { Dialog } from './SellerUI';
import { LocalPhotos } from './LocalPhotos';
import { inventoryCatalog } from './inventoryCatalog';
import { formatIncome, parseIncome } from './income';

export const gameNames: Record<Game, string> = { stb: 'Steal the Brainrot', 'go-up': 'Go Up' };
const steps = ['Brainrot', 'Mutation', 'Traits', 'Level', 'Photos', 'Details'];
const wizardOptions = {
  stb: {
    mutations: ['Default','Gold','Diamond','Rainbow','Jungle','Dreamy','Aqua','Neon','Chocolate','Lovely','Toxic','Darkness','Christmas','Heaven','Void','Crystal','Magical','Gothic','Football','Summer','Rave','Spooky','Dia De Muertos','Bee'],
    traits: ['Lightning','Frozen','Fireworks','Cupid','Glitch','Wave','Tung','Carp','Bats','Forest','Pumpkin','Ghost','Birthday','Skibidi','Bee'],
    max: 350,
  },
  'go-up': {
    mutations: ['Default','Silver','Gold','Rainbow','Crystal','Blood Moon','Candy','Cyber','Party','Black & White','Aqua','Lava','Summer','Dreamy','Galaxy','Radioactive','Hacker','Fairy'],
    traits: ['Rain','Fire','Lightning','Wave','Lava','Asteroid','Hacker','Ghost','Pumpkin'],
    max: 500,
  },
};
export default function InventoryWizard({ state, update, go, path }: PageProps) {
  const [game,setGame] = useState<Game>(() => new URLSearchParams(path.split('?')[1]).get('game') === 'go-up' ? 'go-up' : 'stb');
  const [step,setStep] = useState(0), [search,setSearch] = useState(''), [sort,setSort] = useState('Biggest first');
  const [selected,setSelected] = useState<Item>(), [mutation,setMutation] = useState('Default'), [traits,setTraits] = useState<string[]>([]);
  const [level,setLevel] = useState('1'), [name,setName] = useState(''), [error,setError] = useState('');
  const [photos,setPhotos] = useState<string[]>([]), [rate,setRate] = useState('');
  const [acquisition,setAcquisition] = useState({paid:'',date:'',source:'',notes:''});
  const heading = useRef<HTMLHeadingElement>(null);
  const options = wizardOptions[game];
  const matches = inventoryCatalog(game).filter(i => i.name.toLowerCase().includes(search.trim().toLowerCase()));
  if (sort === 'A–Z') matches.sort((a,b) => a.name.localeCompare(b.name));
  useEffect(() => { heading.current?.focus({preventScroll:true}); }, [step]);
  const advance = (n:number) => { setError(''); setStep(n); };
  function cancel() {
    go('/dashboard/inventory');
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('[data-inventory-add]')?.focus());
  }
  function switchGame(g:Game) {
    if (g === game) return;
    setGame(g); setSearch(''); setSelected(undefined); setTraits([]); setMutation('Default'); setLevel('1'); setRate('');
    setAcquisition({paid:'',date:'',source:'',notes:''}); setPhotos([]); setName(''); advance(0);
  }
  function lockLevel() {
    if (!Number.isSafeInteger(Number(level)) || Number(level) < 1 || Number(level) > options.max) { setError('Choose a level from 1 to ' + options.max + '.'); return; }
    advance(4);
  }
  function save() {
    if (!selected || !name.trim()) { setError('Enter an item name.'); return; }
    const income = game === 'go-up' && rate.trim() ? parseIncome(rate) : selected.income;
    if (!Number.isFinite(income) || income < 0) { setError('Enter income such as 1.5M.'); return; }
    const item: Item = { ...selected, id: 'inv-'+crypto.randomUUID(), owner:state.role, name:name.trim(), trusted:false,
      status:'inventory', mutation, traits, level:Number(level), income, mode:'sale', price:0, photos };
    if (Object.values(acquisition).some(Boolean)) {
      try { localStorage.setItem('rotfinders.demo.acquired.'+state.role+'.'+item.id,JSON.stringify(acquisition)); }
      catch { setError('Browser storage could not save your private notes. Clear the optional details or free some space.'); return; }
    }
    update(s => s.role === state.role && s.role !== 'guest' ? {...s,items:[item,...s.items]} : s);
    go('/dashboard/inventory');
  }
  return <Dialog title="Add to inventory" className="sd-wizard" close={cancel} toolbar={<div className="sd-games">{(['stb','go-up'] as Game[]).map(g => <button key={g} aria-label={gameNames[g]} aria-pressed={game === g} onClick={() => switchGame(g)}>{g==='stb'?'STB':'Go Up'}</button>)}</div>}>
    <ol className="sd-steps" aria-label="Steps">{steps.map((s,i) => <li key={s} aria-current={step===i?'step':undefined}><button disabled={i>=step} onClick={() => advance(i)}><span>{i<step?'✓':i+1}</span>{s}</button></li>)}</ol>
    <div className="sd-wiz-panel"><h2 tabIndex={-1} ref={heading}>{step===0?'Pick a Brainrot':steps[step]}</h2>
    {step===0 && <>
      <div className="sd-toolbar"><input type="search" aria-label="Search Brainrots" placeholder={'Search '+gameNames[game]+' Brainrots'} value={search} onChange={e=>setSearch(e.target.value)} /></div>
      <div className="sd-row sd-order">{['Biggest first','A–Z'].map(t=><button key={t} aria-pressed={sort===t} onClick={()=>setSort(t)}>{t}</button>)}</div>
      <div className="sd-picker">{matches.slice(0,120).map(item=><button className="sd-pick" key={item.id} onClick={()=>{setSelected(item);setName(item.name);advance(1);}}>
        <Art art={item}/><strong>{item.name}</strong>{!!item.income && <small>{formatIncome(item.income)}</small>}</button>)}</div>
      {!matches.length && <p role="status">No Brainrots match your search.</p>}
    </>}
    {step===1 && selected && <div className="sd-choices sd-mutations">{options.mutations.map(m=><button key={m} aria-label={m} aria-pressed={mutation===m} onClick={()=>{setMutation(m);advance(2);}}>
      <Art art={selected} mutation={m}/>{m}</button>)}</div>}
    {step===2 && <><p>Pick all that apply</p><div className="sd-choices">{options.traits.map(t=><button key={t} aria-pressed={traits.includes(t)} onClick={()=>setTraits(old=>old.includes(t)?old.filter(x=>x!==t):[...old,t])}>{t}</button>)}</div>
      <div className="sd-row"><button onClick={()=>{setTraits([]);advance(3);}}>No traits</button><button className="sd-primary" onClick={()=>advance(3)}>Lock in traits</button></div></>}
    {step===3 && <><div className="sd-level"><button aria-label="Decrease level" onClick={()=>setLevel(String(Math.max(1,Number(level)-1)))}>−</button>
      <label>Item level<input type="number" min={1} max={options.max} step={1} value={level} onChange={e=>setLevel(e.target.value)} /></label>
      <button aria-label="Increase level" onClick={()=>setLevel(String(Math.min(options.max,Number(level)+1)))}>+</button></div>
      <input aria-label="Level slider" type="range" min={1} max={options.max} value={level} onChange={e=>setLevel(e.target.value)} />
      <div className="sd-row"><button onClick={()=>setLevel(String(options.max))}>Max ({options.max})</button><button className="sd-primary" onClick={lockLevel}>Lock in level</button></div></>}
    {step===4 && selected && <><div className="sd-review"><Art art={selected} mutation={mutation}/><div><strong>Catalog image</strong><p>Photos are optional · up to 8</p></div></div>
      <LocalPhotos photos={photos} onChange={setPhotos}/><div className="sd-row"><button onClick={()=>{setPhotos([]);advance(5);}}>Skip photos</button><button className="sd-primary" onClick={()=>advance(5)}>Done</button></div></>}
    {step===5 && selected && <><div className="sd-review"><Art art={selected} mutation={mutation}/><div><h3>{selected.name}</h3><p>{mutation} · Level {level}</p><small>{traits.join(' · ')||'No traits'}</small></div></div>
      <form onSubmit={e=>{e.preventDefault();save();}}>
      <label>Item name<input required maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label>
      <fieldset><legend>Inventory details · only you see these</legend>
      <label>What you paid ($)<input type="number" step="0.01" min="0" placeholder="Leave empty if unknown" value={acquisition.paid} onChange={e=>setAcquisition({...acquisition,paid:e.target.value})}/></label>
      <label>Date you got it<input type="date" max={new Date().toLocaleDateString('en-CA')} value={acquisition.date} onChange={e=>setAcquisition({...acquisition,date:e.target.value})}/></label>
      <label>Where you got it<input maxLength={120} value={acquisition.source} onChange={e=>setAcquisition({...acquisition,source:e.target.value})}/></label>
      <label>Notes<textarea maxLength={1200} value={acquisition.notes} onChange={e=>setAcquisition({...acquisition,notes:e.target.value})}/></label></fieldset>
      {game==='go-up'&&<label>Income per second (optional)<input placeholder="e.g. 1.5M" value={rate} onChange={e=>setRate(e.target.value)}/></label>}
      <button className="sd-primary">Save to Inventory</button></form></>}
    {error && <p role="alert" className="sd-error">{error}</p>}
    {step>0 && <button className="sd-back" onClick={()=>advance(step-1)}>Back</button>}
    </div>
  </Dialog>;
}
