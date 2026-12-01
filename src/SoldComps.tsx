import { useState, useRef } from 'react'
import type { Game, Item, State, PageProps as Props } from './store'
import { goldPreview } from './store'
import { Art } from './art'
import { formatIncome as income, parseIncome } from './income'
import { games, money, active, Empty, Modal, Pick } from './MarketUI'
const kindLabels = { single: 'Single', bundle: 'Bundle', base: 'Full base' }
type CompsProps = { props: Props; game: Game; open: (i: Item) => void }
const emptyRanges = { minIncome: '', maxIncome: '', minLevel: '', maxLevel: '' }

export default function Comps(args: CompsProps) {
  const role = args.props.state.role
  return <CompsView key={role} {...args} paid={goldPreview(role)} />
}

function CompsView({ props, game, open, paid }: CompsProps & { paid: boolean }) {
  const { state, go } = props
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<'single' | 'bundle' | 'base'>('single')
  const [source, setSource] = useState('All')
  const [mutation, setMutation] = useState('')
  const [sort, setSort] = useState('Newest sale')
  const [ranges, setRanges] = useState(emptyRanges)
  const [traits, setTraits] = useState<string[]>([])
  const [drawer, setDrawer] = useState(false)
  const [gate, setGate] = useState('')
  const opened = useRef(false)
  const selected = new URLSearchParams(props.path.split('?')[1]).get('comp')
  const sale = state.sales.find((s) => s.id === selected)
  const selectedItem = sale && state.items.find((i) => i.id === sale.itemId && i.game === game)
  function openComp(id: string) {
    opened.current = true
    go('/sold/' + game + '?comp=' + encodeURIComponent(id))
  }
  function closeComp() {
    if (opened.current) history.back()
    else go('/sold/' + game)
  }
  const gameItems = state.items.filter((i) => i.game === game)
  const soldTraits = [...new Set(gameItems.filter(i => i.status === 'sold').flatMap(i => i.traits))].sort()
  const minIncome = ranges.minIncome.trim() ? parseIncome(ranges.minIncome) : 0
  const maxIncome = ranges.maxIncome.trim() ? parseIncome(ranges.maxIncome) : Infinity
  const minLevel = ranges.minLevel ? Number(ranges.minLevel) : 0
  const maxLevel = ranges.maxLevel ? Number(ranges.maxLevel) : Infinity
  const rows = state.sales
    .flatMap((sale) => {
      const item = gameItems.find((i) => i.id === sale.itemId)
      return item &&
        sale.kind === kind &&
        item.name.toLowerCase().includes(query.trim().toLowerCase()) &&
        (!mutation || mutation === item.mutation) &&
        (!paid || (
          item.income >= minIncome && item.income <= maxIncome &&
          item.level >= minLevel && item.level <= maxLevel &&
          traits.every(trait => item.traits.includes(trait))
        )) &&
        (source === 'All' || (source === 'Verified') === !!sale.verified)
        ? [{ item, sale }]
        : []
    })
    .sort((a, b) =>
      sort === 'Highest price'
        ? b.sale.price - a.sale.price
        : sort === 'Lowest price'
          ? a.sale.price - b.sale.price
          : b.sale.date.localeCompare(a.sale.date),
    )
  function reset() {
    setQuery('')
    setKind('single')
    setSource('All')
    setMutation('')
    setSort('Newest sale')
    setRanges(emptyRanges)
    setTraits([])
  }
  const fields = (
    <>
      <label className="mk-field">
        Brainrot
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name" />
      </label>
      <div className="mk-field">
        Type
        <div className="mk-segment">
          {(Object.keys(kindLabels) as (keyof typeof kindLabels)[]).map((k) => (
            <button className={active(kind === k)} key={k} onClick={() => setKind(k)}>
              {kindLabels[k]}
            </button>
          ))}
        </div>
      </div>
      <div className="mk-field">
        Source
        <div className="mk-segment">
          {['All', 'Verified', 'User-Reported'].map((v) => (
            <button key={v} className={active(source === v)} onClick={() => setSource(v)}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <Pick
        label="Mutation"
        value={mutation}
        onChange={setMutation}
        options={[['', 'All mutations'], ...new Set(gameItems.map((i) => i.mutation))]}
      />
      {paid ? <div className="mk-field">
        More filters
        <details><summary>MPS range</summary>
          <label className="mk-field">Minimum MPS<input placeholder="e.g. 24M" value={ranges.minIncome} onChange={e => setRanges({ ...ranges, minIncome:e.target.value })}/></label>
          <label className="mk-field">Maximum MPS<input placeholder="No maximum" value={ranges.maxIncome} onChange={e => setRanges({ ...ranges, maxIncome:e.target.value })}/></label>
        </details>
        <details><summary>Level range</summary>
          <label className="mk-field">Minimum level<input type="number" min="1" step="1" value={ranges.minLevel} onChange={e => setRanges({ ...ranges, minLevel:e.target.value })}/></label>
          <label className="mk-field">Maximum level<input type="number" min="1" step="1" value={ranges.maxLevel} onChange={e => setRanges({ ...ranges, maxLevel:e.target.value })}/></label>
        </details>
        <details><summary>Trait combos</summary>
          <fieldset><legend>Match all selected traits</legend>{soldTraits.map(trait => (
            <label key={trait} style={{display:'flex',alignItems:'center',gap:6}}><input type="checkbox" style={{width:'auto'}} checked={traits.includes(trait)} onChange={e => setTraits(e.target.checked ? [...traits,trait] : traits.filter(t => t !== trait))}/>{trait}</label>
          ))}{!soldTraits.length && <small>No traits recorded in this game.</small>}</fieldset>
        </details>
      </div> : <><div className="mk-field">
        More filters
        <div className="mk-gates">
          {['MPS range', 'Level range', 'Trait combos'].map((v) => (
            <button key={v} onClick={() => setGate(v)}>
              ♙ &nbsp;{v} <b>Silver</b>
            </button>
          ))}
        </div>
      </div>
      <small>Silver and Gold members can filter by MPS, level and traits.</small></>}
      <button onClick={reset}>Clear filters</button>
    </>
  )
  return (
    <section className="mk-comps">
      <div className="mk-eyebrow">{games[game]}</div>
      <h1>Sold Comps</h1>
      <p>
        What Brainrots actually sold for. <b className="mk-verified">✓ Verified</b> means a middleman confirmed the
        price;
        <br />
        <b className="mk-pill">User-Reported</b> means the seller told us.
      </p>
      <div className="mk-comps-intro">
        <div>
          <b>Check past sales to price your Brainrots right.</b> Verified means a middleman confirmed it.
          <small>Trades do not need to be posted here.</small>
        </div>
        <button onClick={() => go('/market/' + game)}>‹ Listings</button>
        <button
          className="mk-primary"
          onClick={() => go(state.role === 'guest' ? '/account' : '/dashboard/sales')}
        >
          ＋ Report a sale
        </button>
      </div>
      <div className="mk-comps-layout">
        {!drawer && <aside>{fields}</aside>}
        <div className="mk-comps-results">
          <div className="mk-comps-tools">
            <span>{rows.length} sold comps</span>
            <button className="mk-mobile-filter" onClick={() => setDrawer(true)}>
              ☰ Filters
            </button>
            <select aria-label="Sort sold comps" value={sort} onChange={(e) => setSort(e.target.value)}>
              {['Newest sale', 'Highest price', 'Lowest price'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </div>
          {drawer && (
            <Modal label="Sold comp filters" close={() => setDrawer(false)} kind="mk-filter-dialog">
              {fields}
              <button className="mk-primary" onClick={() => setDrawer(false)}>
                Show results
              </button>
            </Modal>
          )}
          {gate && (
            <Modal label="Membership perks" close={() => setGate('')} kind="mk-filter-dialog">
              <h2>{gate}</h2>
              <p>Available to Silver and Gold members.</p>
              <button onClick={() => setGate('')}>Close</button>
            </Modal>
          )}
          {rows.length ? (
            <>
              <div className="mk-comp-grid">
                {rows.map(({ sale, item }) => (
                  <article key={sale.id} className="mk-comp-card">
                    <button
                      className="mk-card-link"
                      aria-label={'Open sold comp for ' + item.name}
                      onClick={() => openComp(sale.id)}
                    >
                      <div className={'mk-comp-picture mk-art-bed art-' + item.art}>
                        <em>SOLD</em>
                        <span className={sale.verified ? 'mk-verified' : 'mk-pill'}>
                          {sale.verified ? '✓ Verified' : 'User-Reported'}
                        </span>
                        <Art art={item.art} mutation={item.mutation} />
                        <div className="mk-art-title">
                          <strong>{item.name}</strong>
                          <span>{item.mutation}</span>
                        </div>
                      </div>
                      <div className="mk-card-stats">
                        <b>LVL {item.level}</b>
                        <b>{income(item.income)}</b>
                      </div>
                      <div className="mk-sale-line">
                        <small>SOLD</small> {money(sale.price)} ·{' '}
                        {new Date(sale.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          timeZone: 'UTC',
                        })}
                      </div>
                      <div className="mk-card-foot">
                        {sale.owner}
                        <small>RotFinders listing</small>
                      </div>
                    </button>
                  </article>
                ))}
              </div>
            </>
          ) : (
            <Empty action={<button onClick={reset}>Clear filters</button>}>
              No sold comps match this selection.
            </Empty>
          )}
        </div>
      </div>
      {sale && selectedItem && (
        <PriceHistory
          key={sale.id}
          item={selectedItem}
          sale={sale}
          state={state}
          close={closeComp}
          open={open}
          plans={() => go('/shop/memberships')}
        />
      )}
    </section>
  )
}

function SalePriceChart({ sales }: { sales: State['sales'] }) {
  const latest = Date.now()
  const start = latest - 14 * 86400000
  const peak = Math.max(1, ...sales.map((s) => s.price))
  const points = [...sales].sort((a, b) => Date.parse(a.date) - Date.parse(b.date)).map((s) => ({
    sale: s,
    x: 8 + Math.min(1, Math.max(0, (Date.parse(s.date) - start) / (latest - start))) * 304,
    y: 78 - s.price / peak * 72,
  }))
  return (
    <figure className="mk-price-chart" data-chart aria-label="Local sale price chart">
      <figcaption>Sale prices <small>Local Gold preview · last 14 days</small></figcaption>
      {points.length ? <>
        <svg viewBox="0 0 320 84" aria-hidden="true">
          <path d="M8 78 H312" stroke="#495064" />
          <polyline points={points.map(({ x, y }) => x + ',' + y).join(' ')} fill="none" stroke="#a48bfa" strokeWidth="2" />
          {points.map(({ x, y, sale }) => <circle key={sale.id} cx={x} cy={y} r="3" fill="#cebfff"><title>{sale.date.slice(0, 10)} · {money(sale.price)}</title></circle>)}
        </svg>
        <details><summary>Sales in this chart ({points.length})</summary>
          <ul>{points.map(({ sale }) => <li key={sale.id}>{sale.date.slice(0, 10)} · {money(sale.price)}</li>)}</ul>
        </details>
      </> : <p>No matching single sales in the last 14 days.</p>}
    </figure>
  )
}

function PriceHistory({
  item,
  sale,
  state,
  close,
  open,
  plans,
}: {
  item: Item
  sale: State['sales'][number]
  state: State
  close: () => void
  open: (i: Item) => void
  plans: () => void
}) {
  const [exact, setExact] = useState(false)
  const matching = state.items.filter(
    (i) => i.game === item.game && i.name === item.name && (!exact || i.mutation === item.mutation),
  )
  const comps = state.sales.filter(
    (s) =>
      s.kind === 'single' &&
      matching.some((i) => i.id === s.itemId) &&
      Date.parse(s.date) >= Date.now() - 14 * 86400000,
  )
  const asking = matching.filter((i) => i.status === 'listed')
  const related = comps.filter((s) => s.id !== sale.id)
  const data = [
    { title: 'Verified', values: comps.filter((s) => s.verified).map((s) => s.price) },
    { title: 'User-Reported', values: comps.filter((s) => !s.verified).map((s) => s.price) },
    { title: 'Asking now', values: asking.filter((i) => i.mode === 'sale').map((i) => i.price) },
  ]
  return (
    <Modal label="Sold comp" close={close} kind="mk-history">
      <div className="mk-history-title">
        <h2>Sold comp</h2>
        <button aria-label="Close sold comp" onClick={close}>
          ×
        </button>
      </div>
      <div className="mk-history-summary">
        <span className="mk-pill">{item.mutation}</span> <small>{games[item.game]}</small>
        <h2>{item.name}</h2>
        <div className="mk-chips">
          <b>LVL {item.level}</b>
          <b>{income(item.income)}</b>
        </div>
      </div>
      <div className="mk-history-sale">
        <div>
          <small>SOLD FOR</small>
          <strong>{money(sale.price)}</strong>
          <small>
            {new Date(sale.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · sold on a
            RotFinders listing
          </small>
        </div>
        <div>
          <b className={sale.verified ? 'mk-verified' : 'mk-pill'}>
            {sale.verified ? '✓ Verified' : 'User-Reported'}
          </b>
          <p>
            {sale.verified
              ? 'A RotFinders middleman confirmed the final price.'
              : 'The seller reported the final price.'}
          </p>
        </div>
      </div>
      <div className="mk-wish-row">
        <span>
          Sold by <b>{sale.owner}</b>
        </span>
      </div>
      <h3>
        Price trend <small>sold prices · last 14 days</small>
      </h3>
      <div className="mk-segment">
        <button className={active(!exact)} onClick={() => setExact(false)}>
          All mutations
        </button>
        <button className={active(exact)} onClick={() => setExact(true)}>
          {item.mutation} only
        </button>
      </div>
      <div className="mk-history-metrics">
        {data.map(({ title, values }) => (
          <div key={title}>
            <small>{title}</small>
            <b>{values.length ? money(values.reduce((a, b) => a + b, 0) / values.length) : '—'}</b>
            <small>
              {values.length ? values.length + (title === 'Asking now' ? ' listed' : ' sold') : 'None yet'}
            </small>
          </div>
        ))}
      </div>
      {goldPreview(state.role) ? <SalePriceChart sales={comps} /> : <div className="mk-history-lock">
        <span>
          <b>Price charts come with Silver.</b> View sales over time.
        </span>
        <button onClick={plans}>See plans</button>
      </div>}
      <small>Single sales only. Bundles and full bases are left out.</small>
      <h3>Related comps</h3>
      {related.length ? (
        related.map((s) => (
          <p key={s.id}>
            {money(s.price)} · {s.date.slice(0, 10)}
          </p>
        ))
      ) : (
        <p>No other sales of this Brainrot yet.</p>
      )}
      <h3>Current listings</h3>
      {asking.length ? (
        asking.map((i) => (
          <button key={i.id} onClick={() => open(i)}>
            {i.name} ·{' '}
            {i.mode === 'trade'
              ? 'Trade only'
              : i.mode === 'auction'
                ? 'Auction from ' + money(i.price)
                : money(i.price)}
          </button>
        ))
      ) : (
        <p>No current listings.</p>
      )}
    </Modal>
  )
}
