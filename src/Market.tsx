import { listingReaction, toggleReaction, type Reaction } from './listingReactions'
import { sellerPath } from './memberDirectory'
import { ListingViews } from './ListingViews'
import { ProfileAvatar } from './ProfileAvatar'
import { catalogOptions, listingKinds } from './catalogOptions'
import { Fragment, useEffect, useRef, useMemo, useState, type FormEvent, type MouseEvent } from 'react'
import type { Game, Item, PageProps } from './store'
import { Art, artUrl } from './art'
import { emptyFilters, selectListings, type Filters } from './marketFilters'
import {games,money,active,Empty,Modal,Pick,ItemCard,toggle} from './MarketUI'
import Comps from './SoldComps'
import './market.css'

import { ListingCardDialog } from './ListingCardDialog'
import { formatIncome as income } from './income'
const wishKey = (game: Game, name: string) => game + '|' + name.trim().toLowerCase()
type Props = PageProps
function Available({ slot, open }: { slot: number; open: () => void }) {
  const top = slot < 3
  return (
    <article className="mk-slot">
      <div className="mk-slot-illustration">
        <b>Available · spot #{slot}</b>
        <div>
          <s>${top ? 10 : 5}</s> <strong>${top ? 6 : 3}</strong> /day
        </div>
        <em>EARLY PRICE</em>
      </div>
      <div>
        <small>
          {top ? 'TOP ROW · MOST SEEN' : 'FEATURED'} · SPOT {slot}
        </small>
        <button className="mk-gold" onClick={open}>
          ★ &nbsp;Reserve this spot
        </button>
      </div>
    </article>
  )
}

function Featured({
  game,
  props,
  open,
}: {
  game: Game
  props: Props
  open: (item: Item) => void
}) {
  const { state, go, update, path } = props
  const { role, items } = state
  const [gate, setGate] = useState(false)
  function react(id: string, kind: Reaction) {
    if (role === 'guest') setGate(true)
    else update(current => current.role === role ? toggleReaction(current, id, kind) : current)
  }
  const [expanded, setExpanded] = useState(true)
  const [spots, setSpots] = useState(false)
  const create = () => go(role === 'guest' ? '/account' : '/dashboard/listings')
  const reserve = () => go('/shop/featured')
  const featured = game === 'stb' ? items.filter((i) => i.status === 'listed' && i.game === game).slice(0, 2) : []
  return (
    <section className="mk-featured">
      <div className="mk-feature-head">
        <h2>
          <i>★</i> Featured
        </h2>
        <small>{5 - featured.length} open · from $3/day</small>
        <div className="mk-feature-actions">
          <button className="mk-gold" onClick={reserve}>
            Feature a listing
          </button>
          <button className="mk-primary" onClick={create}>
            ＋ Create a listing
          </button>
          <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Hide ﹀' : 'Show ﹀'}
          </button>
        </div>
      </div>
      {expanded && (
        <>
          <b className={'mk-top-spots ' + (featured.length ? '' : 'no-feature')}>★ TOP SPOTS</b>
          <div className={'mk-spots ' + (!featured.length ? 'no-feature' : '') + (spots ? ' show-all' : '')}>
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className={(i < 2 ? 'top-slot' : 'low-slot') + (featured[i] ? ' filled' : '')}>
                {featured[i] ? (
                  <ItemCard item={featured[i]} featured open={() => open(featured[i])}>
                    <ReactionButtons item={featured[i]} role={role} votes={state.reactions} react={react} />
                  </ItemCard>
                ) : (
                  <Available slot={i + 1} open={reserve} />
                )}
              </div>
            ))}
          </div>
          <button className="mk-mobile-spots" onClick={() => setSpots(!spots)} aria-expanded={spots}>
            {5 - featured.length} open spots, from $3/day <b>{spots ? 'Hide ↑' : 'Reserve →'}</b>
          </button>
        </>
      )}
      {gate && (
        <Modal label="Sign in to continue" kind="mk-reaction-gate" close={() => setGate(false)}>
          <h2>Sign in to continue</h2>
          <p>Sign in with Discord to react. Here you can choose a local demo account.</p>
          <button className="mk-primary" onClick={() => go('/account?next=' + encodeURIComponent(path))}>Choose demo account</button>
          <button onClick={() => setGate(false)}>Keep browsing</button>
        </Modal>
      )}
    </section>
  )
}

function ReactionButtons({ item, role, votes, react }: {
  item: Item
  role: Props['state']['role']
  votes: Props['state']['reactions']
  react: (id: string, kind: Reaction) => void
}) {
  const counts = listingReaction(votes, item.id, role)
  return <div className="mk-reactions" role="group" aria-label={'Reactions to ' + item.name}>
    {(['fire', 'skull'] as const).map(kind => {
      const label = kind === 'fire' ? 'Fire' : 'Skull'
      return <button key={kind} type="button" aria-label={label + ' ' + counts[kind]} aria-pressed={counts.selected === kind}
        disabled={role === item.owner} title={role === item.owner ? 'Reactions on your listing' : label} onClick={() => react(item.id, kind)}>
        <span aria-hidden="true">{kind === 'fire' ? '🔥' : '💀'}</span>{counts[kind] > 0 && <span aria-hidden="true">{counts[kind]}</span>}
      </button>
    })}
  </div>
}

function MultiFilter({
  label,
  options,
  value,
  change,
}: {
  label: string
  options: string[]
  value: string
  change: (v: string) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const selected = value ? value.split('|') : []
  useEffect(() => {
    if (!expanded) return
    const close = (e: PointerEvent) => {
      if (!container.current?.contains(e.target as Node)) setExpanded(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [expanded])
  return (
    <div
      className="mk-field mk-multi"
      ref={container}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && expanded) {
          e.stopPropagation()
          e.preventDefault()
          setExpanded(false)
          button.current?.focus()
        }
      }}
    >
      {label}
      <button ref={button} aria-label={label} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {selected.length ? selected.join(', ') : 'All ' + (label === 'Mutation' ? 'mutations' : 'traits')} ▾
      </button>
      {expanded && (
        <div className="mk-multi-menu" role="group" aria-label={'Select ' + label.toLowerCase()}>
          <button onClick={() => change('')}>Clear</button>
          {options.map((option) => (
            <label key={option}>
              <input
                type="checkbox"
                checked={selected.includes(option)}
                onChange={() =>
                  change(
                    (selected.includes(option)
                      ? selected.filter((s) => s !== option)
                      : [...selected, option]
                    ).join('|'),
                  )
                }
              />
              {option}
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

function Listings({ props, game, open }: { props: Props; game: Game; open: (item: Item) => void }) {
  const { state, go, path } = props
  const requested = new URLSearchParams(path.split('?')[1]).get('q') ?? ''
  const [filters, setFilters] = useState<Filters>({ ...emptyFilters, q: requested, mode: 'priced' })
  const [drawer, setDrawer] = useState(false)
  const [view, setView] = useState('Normal')
  const [page, setPage] = useState(1)
  const discover = useRef<HTMLElement>(null)
  const discoverHeading = useRef<HTMLHeadingElement>(null)
  const filterBtn = useRef<HTMLButtonElement>(null)
  const change = (field: keyof Filters, value: string) => {
    setPage(1)
    setFilters((f) => ({ ...f, [field]: value }))
  }
  useEffect(() => {
    if (path.startsWith('/market/')) {
      setPage(1)
      setFilters((f) => ({ ...f, q: requested }))
      if (requested) discover.current?.scrollIntoView()
    }
  }, [requested, game, path.startsWith('/market/')])
  const results = useMemo(() => selectListings(state.items, game, filters), [state.items, game, filters])
  const saleMode = !filters.trusted && filters.mode !== 'trade'
  const pages = Math.ceil(results.length / 32)
  const current = Math.min(page, pages) || 1
  const visiblePages = [...new Set([1, current - 1, current, current + 1, pages])]
    .filter(n => n > 0 && n <= pages).sort((a, b) => a - b)
  const move = (n: number) => {
    setPage(n)
    discover.current?.scrollIntoView({ block: 'start' })
  }
  const clear = () => {
    setPage(1)
    setFilters({ ...emptyFilters, mode: 'priced' })
  }
  const scalarFilters = [
    ['q', 'Search', filters.q.trim()],
    ['kind', 'Type', filters.kind],
    ['days', 'Date posted', filters.days && `Last ${filters.days === '1' ? '24 hours' : filters.days + ' days'}`],
    ['min', 'Min price', filters.min && money(Number(filters.min))],
    ['max', 'Max price', filters.max && money(Number(filters.max))],
    ['income', 'Min Income', filters.income],
  ] as const
  const appliedFilters = [
    ...scalarFilters.filter(([, , value]) => value).map(([field, label, value]) => ({ field, label, value, next: '' })),
    ...(['mutation', 'trait'] as const).flatMap((field) => {
      const selected = filters[field].split('|').filter(Boolean)
      return selected.map((value) => ({
        field,
        label: field === 'mutation' ? 'Mutation' : 'Trait',
        value,
        next: selected.filter((entry) => entry !== value).join('|'),
      }))
    }),
  ]
  const fields = (
    <>
      <label className="mk-field">
        Search
        <input
          aria-label="Search listings"
          placeholder="Search listings…"
          value={filters.q}
          onChange={(e) => change('q', e.target.value)}
        />
      </label>
      <Pick
        label="Type"
        value={filters.kind}
        onChange={(v) => change('kind', v)}
        options={[['', 'All Types'], ...listingKinds]}
      />
      <MultiFilter
        label="Mutation"
        value={filters.mutation}
        change={(v) => change('mutation', v)}
        options={catalogOptions[game].mutation}
      />
      <MultiFilter
        label="Traits"
        value={filters.trait}
        change={(v) => change('trait', v)}
        options={catalogOptions[game].traits}
      />
      <Pick
        label="Date Posted"
        value={filters.days}
        onChange={(v) => change('days', v)}
        options={[
          ['', 'Any time'],
          ['1', 'Last 24 hours'],
          ['7', 'Last 7 days'],
          ['30', 'Last 30 days'],
        ]}
      />
      {(
        [
          ['min', 'Min Price'],
          ['max', 'Max Price'],
          ['income', 'Min Income'],
        ] as const
      ).map(([key, label]) => (
        <label className="mk-field" key={key}>
          {label}
          <input
            aria-label={label}
            type={key === 'income' ? 'text' : 'number'}
            min="0"
            value={filters[key]}
            placeholder={key === 'income' ? 'e.g. 5Qi' : key === 'max' ? 'No max' : '0'}
            onChange={(e) => change(key, e.target.value)}
          />
        </label>
      ))}
      <Pick
        label="Sort"
        value={filters.sort}
        onChange={(v) => change('sort', v)}
        options={[
          ['newest', 'Newest first'],
          ['price-asc', 'Price: low to high'],
          ['price-desc', 'Price: high to low'],
          ['income', 'Highest income'],
        ]}
      />
    </>
  )
  return (
    <>
      <h1 className="mk-slogan">THE HUNT STARTS HERE</h1>
      <Featured game={game} props={props} open={open} />
      <section className="mk-discover" ref={discover}>
        <div className="mk-eyebrow">{games[game]} · Fictional demo market</div>
        <h2 ref={discoverHeading} tabIndex={-1}>
          Discover listings <small>({results.length})</small>
        </h2>
        <button ref={filterBtn} className="mk-mobile-filter" onClick={() => setDrawer(true)}>
          ☰ &nbsp; Filters{appliedFilters.length > 0 && ` (${appliedFilters.length})`} <b aria-hidden="true">⌄</b>
        </button>
        {!drawer && (
          <div className="mk-filter-bar">
            {fields}
            <button onClick={clear}>Clear filters</button>
          </div>
        )}
        {drawer && (
          <Modal label="Listing filters" close={() => setDrawer(false)} kind="mk-filter-dialog">
            <h2>Filters</h2>
            {fields}
            <div className="mk-row">
              <button onClick={clear}>Clear filters</button>
              <button className="mk-primary" onClick={() => setDrawer(false)}>
                Show {results.length} listings
              </button>
            </div>
          </Modal>
        )}
        {appliedFilters.length > 0 && (
          <ul className="mk-applied" role="list" aria-label="Applied filters">
            {appliedFilters.map(({ field, label, value, next }) => (
              <li key={field + ':' + value}>
                <button
                  type="button"
                  aria-label={`Remove ${label}: ${value}`}
                  onClick={() => {
                    change(field, next)
                    discoverHeading.current?.focus({ preventScroll: true })
                  }}
                >
                  <span>{label}: <strong>{value}</strong></span>
                  <span aria-hidden="true">×</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mk-tools">
          <div className="mk-mode-tabs">
            {[
              ['priced', 'For Sale'],
              ['trusted', 'RF Trusted'],
              ['trade', 'Trade Only'],
              ['sold', 'Sold Comps'],
            ].map(([id, title]) => {
              const selected = id === 'priced' ? saleMode : id === 'trusted' ? !!filters.trusted : id === filters.mode
              return (
                <button
                  key={id}
                  className={active(selected)}
                  aria-pressed={id === 'sold' ? undefined : selected}
                  onClick={() => {
                    if (id === 'sold') return go('/sold/' + game)
                    setPage(1)
                    setFilters((f) => ({
                      ...f,
                      mode: id === 'trusted' ? '' : id,
                      trusted: id === 'trusted' ? 'yes' : '',
                    }))
                  }}
                >
                  {title}
                </button>
              )
            })}
          </div>
          <div className="mk-view">
            {['Large', 'Normal', 'List'].map((v) => (
              <button key={v} className={active(v === view)} onClick={() => setView(v)}>
                {v}
              </button>
            ))}
          </div>
        </div>
        {saleMode && (
          <div className="mk-purchase-format" role="group" aria-label="Purchase format">
            {([
              ['priced', 'All formats'],
              ['sale', 'Buy Now'],
              ['auction', 'Auctions'],
            ] as const).map(([mode, label]) => (
              <button
                key={mode}
                aria-pressed={filters.mode === mode}
                onClick={() => change('mode', mode)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <div className="mk-create">
          <div>
            <b>Have something to sell?</b>
            <small>List your Brainrots directly in this marketplace.</small>
          </div>
          <button
            className="mk-primary"
            onClick={() => go(state.role === 'guest' ? '/account' : '/dashboard/listings')}
          >
            ＋ Create a Listing
          </button>
        </div>
        {results.length ? (
          <div className={'mk-grid view-' + view.toLowerCase()}>
            {results.slice((current - 1) * 32, current * 32).map((i) => (
              <ItemCard key={i.id} item={i} open={() => open(i)} />
            ))}
          </div>
        ) : (
          <Empty action={<button onClick={clear}>Clear filters</button>}>No listings match your filters.</Empty>
        )}
        {pages > 1 && (
          <nav className="mk-pages" aria-label="Listing pages">
            <button disabled={current === 1} onClick={() => move(current - 1)}>
              Previous
            </button>
            {visiblePages.map((number, index) => (
              <Fragment key={number}>
                {index > 0 && number > visiblePages[index - 1] + 1 && <span aria-hidden="true">…</span>}
                <button aria-label={'Page ' + number} aria-current={number === current ? 'page' : undefined}
                  onClick={() => move(number)}>{number}</button>
              </Fragment>
            ))}
            <button disabled={current === pages} onClick={() => move(current + 1)}>
              Next
            </button>
          </nav>
        )}
      </section>
    </>
  )
}

function Detail({ props, item, close }: { props: Props; item: Item; close: () => void }) {
  const { state, update, go } = props
  const [photo, setPhoto] = useState(-1)
  const [illustration, setIllustration] = useState(() => artUrl(item))
  const [action, setAction] = useState('')
  const [text, setText] = useState('')
  const [price, setPrice] = useState('')
  const [notice, setNotice] = useState('')
  const own = state.role === item.owner
  const sold = item.status === 'sold'
  const saved = state.saved[state.role]?.includes(item.id)
  const followed = state.following[state.role]?.includes(item.owner)
  const wished = state.wishes[state.role]?.includes(wishKey(item.game, item.name))
  function start(next: string) {
    if (state.role === 'guest') return go('/account?next=' + encodeURIComponent(props.path))
    setNotice('')
    setText('')
    setPrice('')
    setAction(next)
  }
  async function downloadIllustration(event: MouseEvent<HTMLAnchorElement>) {
    const { href, download } = event.currentTarget
    if (new URL(href).origin === location.origin) return
    event.preventDefault()
    try {
      const response = await fetch(href, { credentials: 'omit' })
      if (!response.ok) throw Error()
      const link = document.createElement('a')
      link.href = URL.createObjectURL(await response.blob())
      link.download = download
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    } catch {
      setNotice('The image host could not provide the download. Try again when it is available.')
    }
  }
  function send(event: FormEvent) {
    event.preventDefault()
    const message =
      action === 'Message'
        ? text.trim()
        : action === 'Make Offer'
          ? 'Offer ' + money(Number(price)) + (text.trim() ? ' · ' + text.trim() : '')
          : action + ' request for ' + item.name
    if (!message || own || sold || state.role === 'guest') return
    update((s) =>
      s.role === state.role && s.items.some((i) => i.id === item.id && i.status === 'listed')
        ? {
            ...s,
            messages: [
              ...s.messages,
              { id: crypto.randomUUID(), itemId: item.id, from: s.role, to: item.owner, text: message },
            ],
          }
        : s,
    )
    setAction('')
    setNotice('Sent to ' + item.owner + ' in the local inbox.')
  }
  return (
    <>
    <Modal label={item.name} close={close} kind={'mk-detail tint-' + item.art}>
      <div className="mk-detail-top">
        <div>
          <span className="mk-pill">{item.mutation}</span>
          <h2>{item.name}</h2>
        </div>
        <div className="mk-round-actions">
          <button
            aria-label={saved ? 'Remove saved listing' : 'Save listing'}
            aria-pressed={!!saved}
            onClick={() => toggle(props, 'saved', item.id)}
          >
            {saved ? '♥' : '♡'}
          </button>
          <button
            aria-label="Show local listing link"
            onClick={() => setNotice(location.origin + '/listing/' + encodeURIComponent(item.id))}
          >
            ↗
          </button>
          <button aria-label="Close listing" onClick={close}>
            ×
          </button>
        </div>
      </div>
      <p>{item.traits.join(' · ') || 'No traits'}</p>
      <div className="mk-chips">
        <b>LVL {item.level}</b>
        <b>{income(item.income)}</b>
      </div>
      <div className="mk-detail-grid">
        <div>
          <div className={'mk-detail-art mk-art-bed art-' + item.art}>
            {photo >= 0 && item.photos?.[photo] ? (
              <img className="listing-photo" src={item.photos[photo]} alt={'Listing photo ' + (photo + 1)} />
            ) : (
              <a className="mk-full-art" href={illustration} target="_blank" rel="noopener noreferrer"
                aria-label={'Open full-size artwork for ' + item.name + ' in a new tab'} title="Open full-size artwork">
                <Art art={item} onLoadSource={setIllustration} />
              </a>
            )}
          </div>
          {!!item.photos?.length && (
            <div className="photo-gallery">
              <button aria-pressed={photo === -1} onClick={() => setPhoto(-1)}>
                Catalog
              </button>
              {item.photos.map((src, i) => (
                <button
                  key={i}
                  aria-label={'Show listing photo ' + (i + 1)}
                  aria-pressed={photo === i}
                  onClick={() => setPhoto(i)}
                >
                  <img src={src} alt="" />
                </button>
              ))}
            </div>
          )}
          <ListingViews key={item.id} id={item.id} />
          <small className="mk-detail-caption">
            {games[item.game]} · {item.mutation}
          </small>
        </div>
        <div className="mk-detail-info">
          <span className="mk-eyebrow">
            {games[item.game]} ·{' '}
            {sold ? 'Sold' : item.mode === 'sale' ? 'Buy Now' : item.mode === 'trade' ? 'Trade Only' : 'Auction'}
          </span>
          <strong className="mk-price">{item.mode === 'trade' ? 'Trade only' : money(item.price)}</strong>
          <small>DESCRIPTION</small>
          <p>
            {item.mutation} {item.name} · Level {item.level}
          </p>
          {own ? (
            <button onClick={() => go('/dashboard/listings')}>My Listings</button>
          ) : (
            !sold && (
              <>
                <div className="mk-buy-row">
                  {[
                    item.mode === 'auction' ? 'Place Bid' : item.mode === 'trade' ? 'Trade Request' : 'Buy Now',
                    'Make Offer',
                    'Message',
                  ].map((label, i) => (
                    <button key={label} onClick={() => start(label)}>
                      <b aria-hidden="true">{['▢', '◇', '☏'][i]}</b>
                      {label}
                    </button>
                  ))}
                </div>
                <button className="mk-middle" onClick={() => start('Middleman')}>
                  ♢ &nbsp; Request Middleman Now
                </button>
              </>
            )
          )}
          <button onClick={() => setAction('card')}>Discord Listing Card</button>
          {action && action !== 'card' && (
            <form className="mk-compose" onSubmit={send}>
              <strong>{action}</strong>
              {action === 'Make Offer' && (
                <label>
                  Offer amount
                  <input
                    required
                    type="number"
                    min=".01"
                    step=".01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                </label>
              )}
              {action === 'Make Offer' || action === 'Message' ? (
                <label>
                  Message to {item.owner}
                  <textarea
                    autoFocus
                    required={action === 'Message'}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    maxLength={1500}
                  />
                </label>
              ) : (
                <p>Send a local request to {item.owner}.</p>
              )}
              <div className="mk-row">
                <button type="button" onClick={() => setAction('')}>
                  Cancel
                </button>
                <button className="mk-primary" disabled={action === 'Message' && !text.trim()}>
                  {action === 'Message' ? 'Send message' : 'Send request'}
                </button>
              </div>
            </form>
          )}
          {notice && (
            <p role="status" className="mk-notice">
              {notice}
            </p>
          )}
        </div>
      </div>
      <div className="mk-sold-by">
        <a className="mk-seller-link profile-identity" href={sellerPath(item.owner)} aria-label={'View ' + item.owner + '’s profile'}>
          <ProfileAvatar name={item.owner} />
          <span><small>SOLD BY</small><strong>{item.owner}</strong></span>
        </a>
        <button onClick={() => toggle(props, 'following', item.owner)}>
          {followed ? 'Unfollow seller' : 'Follow seller'}
        </button>
        <button onClick={() => toggle(props, 'wishes', wishKey(item.game, item.name))}>
          {wished ? 'Remove from wishlist' : 'Add to wishlist'}
        </button>
      </div>
    </Modal>
    {action === 'card' && (
      <ListingCardDialog
        item={item}
        illustration={illustration}
        salePrice={sold ? state.sales.find(s => s.itemId === item.id && s.kind === 'single')?.price : undefined}
        close={() => setAction('')}
        original={
          <a href={illustration} onClick={downloadIllustration} download={item.name + illustration.slice(illustration.lastIndexOf('.'))}>
            Save item illustration
          </a>
        }
      />
    )}
    </>
  )
}

function Wishlist({ props, open }: { props: Props; open: (i: Item) => void }) {
  const { state, go, path } = props
  const [game, setGame] = useState<Game>('stb')
  const [query, setQuery] = useState('')
  const [result, setResult] = useState('')
  const tab = path.split('/')[2] || 'saved'
  if (state.role === 'guest')
    return (
      <Empty
        action={
          <button className="mk-primary" onClick={() => go('/account')}>
            Choose demo account
          </button>
        }
      >
        Sign in to see your wishlist.
      </Empty>
    )
  const wishes = state.wishes[state.role] ?? []
  const following = state.following[state.role] ?? []
  const items = state.items.filter((i) => i.status === 'listed')
  const saved = state.saved[state.role] ?? []
  const selected = items.filter((i) =>
    tab === 'saved' ? saved.includes(i.id) : wishes.includes(wishKey(i.game, i.name)),
  )
  const choices = Array.from(new Set(items.filter((i) => i.game === game).map((i) => i.name)))
  return (
    <section className="mk-wishlist">
      <h1>Wishlist</h1>
      <div className="mk-wish-tabs">
        {[
          ['saved', 'Saved Listings'],
          ['my-wishlist', 'My Wishlist'],
          ['matches', 'Matches'],
          ['following', 'Following'],
        ].map(([k, l]) => (
          <button key={k} aria-pressed={k === tab} className={active(k === tab)} onClick={() => go('/wishlist/' + k)}>
            {k === 'saved' || k === 'my-wishlist' ? <>
              <span className="wish-long">{l}</span><span className="wish-short">{k === 'saved' ? 'Saved' : 'Wishlist'}</span>
            </> : l}
          </button>
        ))}
      </div>
      {tab === 'my-wishlist' ? (
        <>
          <form
            className="mk-wish-form"
            onSubmit={(e) => {
              e.preventDefault()
              if (!query.trim()) return
              const key = wishKey(game, query)
              if (wishes.includes(key)) {
                setResult('Already on your wishlist.')
                return
              }
              toggle(props, 'wishes', key)
              setResult('Added to My Wishlist.')
              setQuery('')
            }}
          >
            <Pick
              label="Game"
              value={game}
              onChange={(v) => setGame(v as Game)}
              options={[
                ['stb', games.stb],
                ['go-up', games['go-up']],
              ]}
            />
            <label className="mk-field">
              Brainrot name
              <input
                required
                maxLength={120}
                list="mk-wish-items"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <datalist id="mk-wish-items">
                {choices.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </label>
            <button className="mk-primary">Add to wishlist</button>
            {result && <span role="status">{result}</span>}
          </form>
          {wishes.length ? (
            wishes.map((w) => {
              const split = w.indexOf('|')
              const name = w.slice(split + 1)
              return (
                <div className="mk-wish-row" key={w}>
                  <span>
                    <strong>{items.find((i) => wishKey(i.game, i.name) === w)?.name ?? name}</strong>
                    <small>{games[w.slice(0, split) as Game]}</small>
                  </span>
                  <button onClick={() => toggle(props, 'wishes', w)}>Remove</button>
                </div>
              )
            })
          ) : (
            <Empty>Your wishlist is empty.</Empty>
          )}
        </>
      ) : tab === 'following' ? (
        following.length ? (
          following.map((owner) => (
            <div className="mk-wish-row" key={owner}>
              <strong>{owner}</strong>
              <button onClick={() => toggle(props, 'following', owner)}>Unfollow</button>
            </div>
          ))
        ) : (
          <Empty>No followed sellers yet.</Empty>
        )
      ) : selected.length ? (
        <div className="mk-grid">
          {selected.map((i) => (
            <ItemCard key={i.id} item={i} open={() => open(i)} />
          ))}
        </div>
      ) : (
        <Empty
          action={
            <button onClick={() => go(tab === 'matches' ? '/wishlist/my-wishlist' : '/market/stb')}>
              {tab === 'matches' ? 'Edit wishlist' : 'Browse listings'}
            </button>
          }
        >
          {tab === 'matches' ? 'No wishlist matches yet.' : 'No saved listings yet.'}
        </Empty>
      )}
    </section>
  )
}

export default function Market(props: Props) {
  const { path, state, go } = props
  const isDetail = path.startsWith('/listing/')
  const id = path.split('/')[2]?.split('?')[0]
  const item = isDetail ? state.items.find((i) => i.id === id && i.status !== 'inventory') : undefined
  const origin = useRef('')
  const contentPath = isDetail ? origin.current || '/market/' + (item?.game ?? 'stb') : path
  const game = contentPath.split('?')[0].endsWith('/go-up') ? 'go-up' : 'stb'
  const open = (i: Item) => {
    origin.current = path
    go('/listing/' + i.id)
  }
  const close = () => {
    if (origin.current || history.state?.from?.startsWith('/seller/')) history.back()
    else go('/market/' + (item?.game ?? game))
  }
  return (
    <main className={'mk mk-' + game}>
      {contentPath.startsWith('/wishlist') ? (
        <Wishlist props={{ ...props, path: contentPath }} open={open} />
      ) : contentPath.startsWith('/sold/') ? (
        <Comps key={'sold-' + game} props={props} game={game} open={open} />
      ) : (
        <Listings key={game} props={{ ...props, path: contentPath }} game={game} open={open} />
      )}
      {isDetail &&
        (item ? (
          <Detail key={item.id} props={props} item={item} close={close} />
        ) : (
          <Modal label="Listing unavailable" close={close}>
            <Empty action={<button onClick={close}>Back to listings</button>}>Listing unavailable.</Empty>
          </Modal>
        ))}
    </main>
  )
}
