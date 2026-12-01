import { useState, useRef, useMemo } from 'react'
import type { Game, Item, State, PageProps as Props } from './store'
import { goldPreview } from './store'
import SalesPager from './SalesPager'
import { priceSummary } from './soldPrices'
import { sellerPath } from './memberDirectory'
import { Art } from './art'
import { formatIncome as income, parseIncome } from './income'
import { games, money, active, Empty, Modal, Pick } from './MarketUI'
const kindLabels = { single: 'Single', bundle: 'Bundle', base: 'Full base' }
type CompsProps = { props: Props; game: Game; open: (i: Item) => void }
type Sale = State['sales'][number]
function groupSize(sale: Sale) {
  const size = sale.itemIds?.length
  return size ? size + (size === 1 ? ' Brainrot' : ' Brainrots') : 'Group sale'
}
const pageSize = 24
const day = 86_400_000
const emptyFilters = {
  query: '', kind: 'single' as keyof typeof kindLabels, source: 'All', mutation: '', sort: 'Newest sale',
  ranges: { minIncome: '', maxIncome: '', minLevel: '', maxLevel: '' }, traits: [] as string[],
}
const saleDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
function shortDate(date: string) {
  const timestamp = Date.parse(date)
  return Number.isFinite(timestamp) ? saleDate.format(timestamp) : 'Date unavailable'
}

export default function Comps(args: CompsProps) {
  const role = args.props.state.role
  return <CompsView key={role} {...args} paid={goldPreview(role)} />
}

function CompsView({ props, game, open, paid }: CompsProps & { paid: boolean }) {
  const { state, go } = props
  const [filters, setFilters] = useState(emptyFilters)
  const { query, kind, source, mutation, sort, ranges, traits } = filters
  const [page, setPage] = useState(1)
  const resultsHeader = useRef<HTMLDivElement>(null)
  function filter(next: Partial<typeof filters>) {
    setFilters(old => ({ ...old, ...next }))
    setPage(1)
  }
  const [drawer, setDrawer] = useState(false)
  const [gate, setGate] = useState('')
  const selected = new URLSearchParams(props.path.split('?')[1]).get('comp')
  const itemsById = useMemo(() => new Map(state.items.filter(i => i.game === game).map(i => [i.id, i])), [state.items, game])
  const sale = selected && state.sales.find(s => s.id === selected)
  const selectedItem = sale && itemsById.get(sale.itemId)
  function openComp(id: string) {
    const depth = selected ? history.state?.compDepth : 0
    go('/sold/' + game + '?comp=' + encodeURIComponent(id))
    if (typeof depth === 'number') history.replaceState({compDepth:depth + 1}, '')
  }
  function closeComp() {
    if (history.state?.compDepth) history.go(-history.state.compDepth)
    else if (history.state?.from?.startsWith('/seller/')) history.back()
    else go('/sold/' + game)
  }
  const gameSales = useMemo(() => state.sales.flatMap(sale => {
    const item = itemsById.get(sale.itemId)
    if (!item) return []
    const members = sale.kind !== 'single' && sale.itemIds?.length
      ? sale.itemIds.flatMap(id => itemsById.get(id) ?? []) : [item]
    return [{ item, sale, members }]
  }), [state.sales, itemsById])
  const mutations = useMemo(() => [...new Set(gameSales.flatMap(row => row.members.map(i => i.mutation)))].sort(), [gameSales])
  const soldTraits = useMemo(() => [...new Set(gameSales.flatMap(row => row.members.flatMap(i => i.traits)))].sort(), [gameSales])
  const rows = useMemo(() => {
    const search = query.trim().toLowerCase()
    const minIncome = ranges.minIncome.trim() ? parseIncome(ranges.minIncome) : 0
    const maxIncome = ranges.maxIncome.trim() ? parseIncome(ranges.maxIncome) : Infinity
    const minLevel = ranges.minLevel ? Number(ranges.minLevel) : 0
    const maxLevel = ranges.maxLevel ? Number(ranges.maxLevel) : Infinity
    return gameSales.filter(({ sale, members }) =>
      sale.kind === kind && (source === 'All' || (source === 'Verified') === !!sale.verified) &&
      members.some(item => item.name.toLowerCase().includes(search) && (!mutation || mutation === item.mutation) &&
        (!paid || (item.income >= minIncome && item.income <= maxIncome && item.level >= minLevel &&
          item.level <= maxLevel && traits.every(trait => item.traits.includes(trait)))))
    ).sort((a, b) => sort === 'Highest price' ? b.sale.price - a.sale.price
      : sort === 'Lowest price' ? a.sale.price - b.sale.price : b.sale.date.localeCompare(a.sale.date))
  }, [gameSales, query, kind, mutation, paid, ranges, traits, source, sort])
  const pages = Math.ceil(rows.length / pageSize)
  const current = Math.min(page, pages) || 1
  const reset = () => filter(emptyFilters)
  const fields = (
    <>
      <label className="mk-field">
        Brainrot
        <input type="search" aria-label="Search by Brainrot name" value={query} onChange={(e) => filter({query:e.target.value})} placeholder="Search by name" />
      </label>
      <div className="mk-field">
        Type
        <div className="mk-segment">
          {(Object.keys(kindLabels) as (keyof typeof kindLabels)[]).map((k) => (
            <button aria-pressed={kind === k} className={active(kind === k)} key={k} onClick={() => filter({kind:k})}>
              {kindLabels[k]}
            </button>
          ))}
        </div>
      </div>
      <div className="mk-field">
        Source
        <div className="mk-segment">
          {['All', 'Verified', 'User-Reported'].map((v) => (
            <button key={v} aria-pressed={source === v} className={active(source === v)} onClick={() => filter({source:v})}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <Pick
        label="Mutation"
        value={mutation}
        onChange={v => filter({mutation:v})}
        options={[['', 'All mutations'], ...mutations]}
      />
      {paid ? <div className="mk-field">
        More filters
        <details><summary>MPS range</summary>
          <label className="mk-field">Minimum MPS<input placeholder="e.g. 24M" value={ranges.minIncome} onChange={e => filter({ranges:{ ...ranges, minIncome:e.target.value }})}/></label>
          <label className="mk-field">Maximum MPS<input placeholder="No maximum" value={ranges.maxIncome} onChange={e => filter({ranges:{ ...ranges, maxIncome:e.target.value }})}/></label>
        </details>
        <details><summary>Level range</summary>
          <label className="mk-field">Minimum level<input type="number" min="1" step="1" value={ranges.minLevel} onChange={e => filter({ranges:{ ...ranges, minLevel:e.target.value }})}/></label>
          <label className="mk-field">Maximum level<input type="number" min="1" step="1" value={ranges.maxLevel} onChange={e => filter({ranges:{ ...ranges, maxLevel:e.target.value }})}/></label>
        </details>
        <details><summary>Trait combos</summary>
          <fieldset><legend>Match all selected traits</legend>{soldTraits.map(trait => (
            <label key={trait} style={{display:'flex',alignItems:'center',gap:6}}><input type="checkbox" style={{width:'auto'}} checked={traits.includes(trait)} onChange={e => filter({traits:e.target.checked ? [...traits,trait] : traits.filter(t => t !== trait)})}/>{trait}</label>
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
        <b className="mk-verified">✓ Verified</b> marks a middleman-confirmed price.<br />
        <b className="mk-pill">User-Reported</b> marks a seller’s own report.
      </p>
      <div className="mk-comps-intro">
        <div>
          <b>Check past sales to price your Brainrots.</b>
          <small>Fictional demo sales and reports saved on this device.</small>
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
          <div className="mk-comps-tools" ref={resultsHeader}>
            <span aria-live="polite">{rows.length.toLocaleString('en-US')} sold comps</span>
            <button className="mk-mobile-filter" onClick={() => setDrawer(true)}>
              ☰ Filters
            </button>
            <select aria-label="Sort sold comps" value={sort} onChange={(e) => filter({sort:e.target.value})}>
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
                {rows.slice((current - 1) * pageSize, current * pageSize).map(({ sale, item }) => (
                  <article key={sale.id} className="mk-comp-card">
                    <button
                      className="mk-card-link"
                      aria-label={sale.kind === 'single' ? 'Open sold comp for ' + item.name
                        : 'Open ' + kindLabels[sale.kind] + ' including ' + item.name}
                      onClick={() => openComp(sale.id)}
                    >
                      <div className={'mk-comp-picture mk-art-bed art-' + item.art}>
                        <em>SOLD</em>
                        <span className={sale.verified ? 'mk-verified' : 'mk-pill'}>
                          {sale.verified ? '✓ Verified' : 'User-Reported'}
                        </span>
                        <Art art={item} />
                        <div className="mk-art-title">
                          <strong>{sale.kind === 'single' ? item.name : kindLabels[sale.kind]}</strong>
                          <span>{sale.kind === 'single' ? item.mutation : 'Includes ' + item.name}</span>
                        </div>
                      </div>
                      <div className="mk-card-stats">
                        {sale.kind === 'single' ? <><b>LVL {item.level}</b><b>{income(item.income)}</b></>
                          : <b>{groupSize(sale)}</b>}
                      </div>
                      <div className="mk-sale-line">
                        <small>SOLD</small> {money(sale.price)} ·{' '}
                        {shortDate(sale.date)}
                      </div>
                      <div className="mk-card-foot">
                        {sale.owner}
                        <small>{kindLabels[sale.kind]}</small>
                      </div>
                    </button>
                  </article>
                ))}
              </div>
              <SalesPager label="Sold comp pages" page={current} pages={pages} change={next => {
                setPage(next)
                resultsHeader.current?.scrollIntoView({block:'start'})
              }} />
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
          itemsById={itemsById}
          close={closeComp}
          openComp={openComp}
          open={open}
          plans={() => go('/shop/memberships')}
        />
      )}
    </section>
  )
}

function SalePriceChart({ sales, start }: { sales: State['sales']; start: number }) {
  const days = new Map<string, { total: number; count: number }>()
  for (const sale of sales) {
    const date = new Date(sale.date).toISOString().slice(0, 10)
    const bucket = days.get(date) ?? { total: 0, count: 0 }
    bucket.total += sale.price
    bucket.count++
    days.set(date, bucket)
  }
  const prices = [...days].sort(([a], [b]) => a.localeCompare(b))
    .map(([date, {total, count}]) => ({date, count, price:total / count}))
  const peak = Math.max(1, ...prices.map(row => row.price))
  const points = prices.map(row => ({
    ...row, x:48 + (Date.parse(row.date) - start) / (13 * day) * 264, y:78 - row.price / peak * 70,
  }))
  const description = (row: typeof points[number]) =>
    row.date + ' · ' + money(row.price) + ' · ' + row.count + (row.count === 1 ? ' sale' : ' sales')
  return (
    <figure className="mk-price-chart" data-chart aria-label="Local sale price chart">
      <figcaption>Average sale price per day <small>Gold preview · last 14 days (UTC)</small></figcaption>
      {points.length ? <>
        <svg viewBox="0 0 320 84" aria-hidden="true">
          <path d="M48 78 H312 M48 8 H312" stroke="#495064" strokeDasharray="2 3" />
          <text x="1" y="11">{money(peak)}</text>
          <text x="1" y="80">$0</text>
          <polyline points={points.map(({ x, y }) => x + ',' + y).join(' ')} fill="none" stroke="#a48bfa" strokeWidth="2" />
          {points.map(row => <circle key={row.date} cx={row.x} cy={row.y} r="3" fill="#cebfff"><title>{description(row)}</title></circle>)}
        </svg>
        <div className="mk-chart-dates"><small>{saleDate.format(start)}</small><small>{saleDate.format(start + 13 * day)}</small></div>
        <details><summary>Daily averages · {sales.length} {sales.length === 1 ? 'sale' : 'sales'}</summary>
          <ul>{points.map(row => <li key={row.date}>{description(row)}</li>)}</ul>
        </details>
      </> : <p>No matching single sales in the last 14 days.</p>}
    </figure>
  )
}

function PriceHistory({
  item,
  sale,
  state,
  itemsById,
  close,
  open,
  openComp,
  plans,
}: {
  item: Item
  sale: State['sales'][number]
  state: State
  itemsById: Map<string, Item>
  close: () => void
  open: (i: Item) => void
  openComp: (id: string) => void
  plans: () => void
}) {
  const groupSale = sale.kind !== 'single'
  return (
    <Modal label="Sold comp" close={close} kind="mk-history">
      <div className="mk-history-title">
        <h2>Sold comp</h2>
        <button aria-label="Close sold comp" onClick={close}>
          ×
        </button>
      </div>
      <div className="mk-history-summary">
        <span className="mk-pill">{groupSale ? groupSize(sale) : item.mutation}</span> <small>{games[item.game]}</small>
        <h2>{groupSale ? kindLabels[sale.kind] : item.name}</h2>
        {!groupSale && <div className="mk-chips">
          <b>LVL {item.level}</b>
          <b>{income(item.income)}</b>
        </div>}
      </div>
      <div className="mk-history-sale">
        <div>
          <small>{groupSale ? (sale.kind === 'bundle' ? 'BUNDLE TOTAL' : 'FULL BASE TOTAL') : 'SOLD FOR'}</small>
          <strong>{money(sale.price)}</strong>
          <small>
            {shortDate(sale.date)} · {kindLabels[sale.kind]} sale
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
      <div className="mk-wish-row mk-comp-seller">
        <span>Sold by <b>{sale.owner}</b></span>
        <a href={sellerPath(sale.owner)}>View profile</a>
      </div>
      {groupSale ? <GroupContents sale={sale} itemsById={itemsById} sales={state.sales} openComp={openComp} />
        : <SingleComparisons {...{ item, sale, state, itemsById, openComp, open, plans }} />}
    </Modal>
  )
}

const detailSize = 6
function slicePage<T>(rows: T[], page: number) {
  return rows.slice((page - 1) * detailSize, page * detailSize)
}

function GroupContents({ sale, itemsById, sales, openComp }: {
  sale: Sale; itemsById: Map<string, Item>; sales: Sale[]; openComp: (id: string) => void
}) {
  const [page, setPage] = useState(1)
  const [relatedPage, setRelatedPage] = useState(1)
  const ids = sale.itemIds?.length ? sale.itemIds : [sale.itemId]
  const label = sale.kind === 'bundle' ? 'bundle' : 'base'
  const related = useMemo(() => {
    // Old reports can hold just the lead item. Only compare complete, known rosters.
    function rosterKey(ids?: string[]) {
      if (!ids?.length) return null
      const names = ids.map(id => itemsById.get(id)?.name)
      return names.every(Boolean) ? JSON.stringify(names.sort()) : null
    }
    const key = rosterKey(sale.itemIds)
    return key ? sales.filter(other => other.id !== sale.id && other.kind === sale.kind &&
      other.itemIds?.length === sale.itemIds?.length && rosterKey(other.itemIds) === key)
      .sort((a, b) => b.date.localeCompare(a.date)) : []
  }, [sale, sales, itemsById])
  return <>
    <section className="mk-group-contents">
      <h3>Items in this sale</h3>
      <ul>{slicePage(ids, page).map((id, index) => {
        const member = itemsById.get(id)
        return <li key={id + '-' + index}>{member ? <>
          <Art art={member} decorative />
          <span><strong>{member.name}</strong><small>{member.mutation} · LVL {member.level} · {income(member.income)}</small></span>
        </> : <span>Item details unavailable</span>}</li>
      })}</ul>
      <SalesPager label="Sale item pages" page={page} pages={Math.ceil(ids.length / detailSize)} change={setPage} />
      <p>The sale price covers the whole {label}.</p>
    </section>
    <section className="mk-related-comps">
      <h3>Related comps <small>same {label} contents</small></h3>
      {related.length ? <div className="mk-history-rows">
        {slicePage(related, relatedPage).map(other => <button key={other.id} onClick={() => openComp(other.id)}>
          <span>{money(other.price)} · {shortDate(other.date)}</span><small>{kindLabels[other.kind]} ›</small>
        </button>)}
        <SalesPager label="Related comp pages" page={relatedPage} pages={Math.ceil(related.length / detailSize)} change={setRelatedPage} />
      </div> : <p>No other sales with the same recorded contents.</p>}
    </section>
  </>
}

function SingleComparisons({ item, sale, state, itemsById, openComp, open, plans }: {
  item: Item; sale: Sale; state: State; itemsById: Map<string, Item>; openComp: (id: string) => void
  open: (item: Item) => void; plans: () => void
}) {
  const [exact, setExact] = useState(false)
  const [relatedPage, setRelatedPage] = useState(1)
  const [askingPage, setAskingPage] = useState(1)
  const [now] = useState(Date.now)
  const start = Math.floor(now / day) * day - 13 * day
  const { comps, asking } = useMemo(() => {
    const matches = (other: Item) => other.name === item.name && (!exact || other.mutation === item.mutation)
    const comps = state.sales.filter(row => {
      const subject = itemsById.get(row.itemId)
      const soldAt = Date.parse(row.date)
      return row.kind === 'single' && subject && matches(subject) && soldAt >= start && soldAt <= now
    }).sort((a, b) => b.date.localeCompare(a.date))
    const asking = [...itemsById.values()].filter(other => other.status === 'listed' &&
      (!other.kind || other.kind === 'Single Item') && matches(other))
    return { comps, asking }
  }, [state.sales, itemsById, item, exact, start, now])
  const related = comps.filter(s => s.id !== sale.id)
  function mutationFilter(value: boolean) {
    setExact(value)
    setRelatedPage(1)
    setAskingPage(1)
  }
  const data = [
    { title: 'Verified', values: comps.filter((s) => s.verified).map((s) => s.price) },
    { title: 'User-Reported', values: comps.filter((s) => !s.verified).map((s) => s.price) },
    { title: 'Asking now', values: asking.filter((i) => i.mode === 'sale').map((i) => i.price) },
  ]
  return <>
      <h3>
        Price trend <small>sold prices · last 14 days</small>
      </h3>
      <div className="mk-segment">
        <button className={active(!exact)} aria-pressed={!exact} onClick={() => mutationFilter(false)}>
          All mutations
        </button>
        <button className={active(exact)} aria-pressed={exact} onClick={() => mutationFilter(true)}>
          {item.mutation} only
        </button>
      </div>
      <div className="mk-history-metrics">
        {data.map(({ title, values }) => {
          const summary = priceSummary(values)
          const noun = title === 'Asking now' ? 'listing' : 'sale'
          return <div key={title}>
            <small>{title}</small>
            <b>{summary ? money(summary.median) : '—'}</b>
            <small>{!summary ? 'None yet' : values.length === 1 ? '1 ' + noun : 'Median of ' + values.length + ' ' + noun + 's'}</small>
            {summary && values.length > 1 && <small className="mk-price-range">{money(summary.low)} to {money(summary.high)}</small>}
          </div>
        })}
      </div>
      {goldPreview(state.role) ? <SalePriceChart sales={comps} start={start} /> : <div className="mk-history-lock">
        <span>
          <b>Price charts come with Silver.</b> View sales over time.
        </span>
        <button onClick={plans}>See plans</button>
      </div>}
      <small>Single sales only. Bundles and full bases are left out.</small>
      <section className="mk-related-comps">
        <h3>Related comps <small>{related.length} sold</small></h3>
        {related.length ? <div className="mk-history-rows">
          {slicePage(related, relatedPage).map(s => <button key={s.id} onClick={() => openComp(s.id)}>
            <span>{money(s.price)} · {s.date.slice(0, 10)}</span><small>{s.verified ? '✓ Verified' : 'User-Reported'} ›</small>
          </button>)}
          <SalesPager label="Related comp pages" page={relatedPage} pages={Math.ceil(related.length / detailSize)} change={setRelatedPage} />
        </div> : <p>No other matching single sales in the last 14 days.</p>}
      </section>
      <section className="mk-asking-listings">
        <h3>Current listings <small>{asking.length} listed</small></h3>
        {asking.length ? <div className="mk-history-rows">
          {slicePage(asking, askingPage).map(i => <button key={i.id} onClick={() => open(i)}>
            <span>{i.name} · {i.mutation}</span><small>{i.mode === 'trade' ? 'Trade only'
              : i.mode === 'auction' ? 'Auction from ' + money(i.price) : money(i.price)} ›</small>
          </button>)}
          <SalesPager label="Current listing pages" page={askingPage} pages={Math.ceil(asking.length / detailSize)} change={setAskingPage} />
        </div> : <p>No current listings.</p>}
      </section>
  </>
}
