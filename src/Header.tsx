import './header-search.css'
import { ProfileAvatar } from './ProfileAvatar'
import { useState, useEffect, useRef } from 'react'
import { matchesSearch } from './marketFilters'
import { Brand, Icon } from './Brand'
import type { PageProps } from './store'
import { SessionMenu } from './SessionMenu'
import { createListingPath } from './seller-actions'
const links = [
  ['Buy / Sell', 'market', '/market/stb', '#28be70'],
  ['RotShop', 'shop', '/shop', '#f770b3'],
  ['Members', 'members', '/members', '#32d2cb'],
  ['MM / Discord', 'mm', '/communities', '#8594ff'],
  ['Leaderboard', 'rank', '/leaderboard', '#f6bf45'],
  ['Inbox', 'mail', '/inbox', '#75b8ff'],
]
export default function Header(props: PageProps) {
  const { state, path, go } = props
  const [expanded, setExpanded] = useState(false),
    [account, setAccount] = useState(false),
    [q, search] = useState(''),
    [focused, focus] = useState(false),
    [highlight, setHighlight] = useState(-1)
  const searchInput = useRef<HTMLInputElement>(null)
  const nav = useRef<HTMLElement>(null),
    menu = useRef<HTMLButtonElement>(null),
    acc = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    setExpanded(false)
    setAccount(false)
    focus(false)
    search('')
    setHighlight(-1)
    if (path === '/' && history.state?.listingGame === 'menu') menu.current?.focus()
  }, [path])
  useEffect(() => {
    function outside(e: MouseEvent) {
      if (!nav.current?.contains(e.target as Node)) {
        setExpanded(false)
        setAccount(false)
      }
    }
    document.addEventListener('click', outside)
    return () => document.removeEventListener('click', outside)
  }, [])
  const home = path === '/',
    item = state.items.find((i) => path === '/listing/' + i.id)
  const listingHref = home ? createListingPath('stb', state.role) : '/dashboard/listings'
  const game = path.includes('go-up') || item?.game === 'go-up' ? 'go-up' : 'stb'
  const dashboard = path.startsWith('/dashboard')
  const market = /^\/(market|sold|listing)\//.test(path)
  const matches = q.trim()
    ? state.items
        .filter((i) => i.game === game && i.status === 'listed' && matchesSearch(i, q))
    : []
  const results = matches.slice(-5).reverse()
  const showResults = focused && Boolean(q.trim())
  const allResults = () => go('/market/' + game + (q.trim() ? '?q=' + encodeURIComponent(q.trim()) : ''))
  return (
    <header
      ref={nav}
      className={
        'rf-header ' +
        (home ? 'home-nav ' : 'small-nav ') +
        (market ? 'market-nav' : dashboard ? 'dashboard-nav' : '')
      }
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          if (account) acc.current?.focus()
          if (expanded) menu.current?.focus()
          setExpanded(false)
          setAccount(false)
          focus(false)
          setHighlight(-1)
        }
      }}
    >
      <nav aria-label="Main navigation">
        <button
          className="mobile-menu"
          ref={menu}
          aria-label="Open navigation"
          aria-expanded={expanded}
          onClick={() => {
            setExpanded(!expanded)
            setAccount(false)
          }}
        >
          <Icon name="menu" />
        </button>
        <a href="/" className="home-brand" aria-label="RotFinders home">
          <Brand />
        </a>
        {market && (
          <div className="header-discover">
            <div className="game-tabs">
              {['stb', 'go-up'].map((g, i) => (
                <button key={g} aria-pressed={g === game} onClick={() => go('/market/' + g)}>
                  {i ? 'Go Up' : 'Steal the Brainrot'} <span>▾</span>
                </button>
              ))}
            </div>
            <form
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) focus(false)
              }}
              onSubmit={(e) => {
                e.preventDefault()
                if (showResults && results[highlight]) go('/listing/' + results[highlight].id)
                else allResults()
                focus(false)
              }}
            >
              <span>⌕</span>
              <input
                ref={searchInput}
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={showResults}
                aria-controls={showResults ? 'header-search-results' : undefined}
                aria-activedescendant={showResults && highlight >= 0 ? 'header-result-' + highlight : undefined}
                aria-label="Marketplace search"
                onKeyDown={event => {
                  if (event.key === 'Escape' && showResults) {
                    event.preventDefault()
                    return
                  }
                  if (!q.trim() || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return
                  event.preventDefault()
                  focus(true)
                  const count = results.length + 1
                  setHighlight(index => index < 0 ? (event.key === 'ArrowUp' ? count - 1 : 0)
                    : (index + (event.key === 'ArrowDown' ? 1 : -1) + count) % count)
                }}
                placeholder="Search Brainrots, mutations, sellers…"
                value={q}
                onChange={(e) => {
                  search(e.target.value)
                  setHighlight(-1)
                  focus(true)
                }}
                onFocus={() => focus(true)}
              />
              {q && <button type="button" className="header-clear-search" aria-label="Clear search" onClick={() => {
                search('')
                setHighlight(-1)
                searchInput.current?.focus()
              }}>×</button>}
              {showResults && (
                <div className="rf-suggestions" id="header-search-results" role="listbox" aria-label="Search suggestions">
                  {results.map((i, index) => (
                    <button key={i.id} type="button" role="option" tabIndex={-1} id={'header-result-' + index} aria-selected={highlight === index} onClick={() => go('/listing/' + i.id)}>
                      {i.name} · {i.mutation}
                    </button>
                  ))}
                  <button type="button" role="option" tabIndex={-1} id={'header-result-' + results.length} aria-selected={highlight === results.length} onClick={allResults}>See results for “{q}” → <small>({matches.length.toLocaleString()} found)</small></button>
                </div>
              )}
            </form>
          </div>
        )}
        <div className="rf-nav-links">
          {links.map(([title, icon, url, color]) => (
            <a
              key={url}
              href={url}
              title={title}
              aria-label={title}
              data-icon={icon}
              style={{ '--accent': color } as React.CSSProperties}
            >
              <Icon name={icon} />
              <span>{title}</span>
            </a>
          ))}
        </div>
        {dashboard && (
          <div className="account-header-tools">
            <a href="/dashboard/notifications" aria-label="Notifications">
              ♢
            </a>
            <a href="/market/stb">← Back to STB</a>
          </div>
        )}
        <button
          ref={acc}
          className="rf-account"
          aria-label={state.role === 'guest' ? 'Log in with Discord' : 'Account menu'}
          aria-expanded={state.role === 'guest' ? undefined : account}
          onClick={() => {
            if (state.role === 'guest') go('/account')
            else {
              setAccount(!account)
              setExpanded(false)
            }
          }}
        >
          {state.role === 'guest' ? <Icon name="login" /> : <ProfileAvatar name={state.role} size={26} />}
          <span className="account-label">
            {state.role === 'guest'
              ? 'Log in with Discord'
              : state.role === 'buyer'
                ? 'Demo buyer ▾'
                : 'Demo seller ▾'}
          </span>
        </button>
        {expanded && (
          <div className="rf-drop left">
            <button
              onClick={() => {
                setExpanded(false)
                menu.current?.focus()
              }}
            >
              Close
            </button>
            {[
              ['Log in with Discord', '/account'],
              ['＋ Create a listing', listingHref],
              ['RotShop', '/shop'],
              ['Feature a listing', '/shop/featured'],
              ['Leaderboard', '/leaderboard'],
              ['Sold Comps', '/sold/' + game],
              ['Discords & Middlemen', '/communities'],
              ['Members', '/members'],
              ['Buy / Sell', '/market/stb'],
            ].map(([s, p]) => (
              <a key={p} href={p} onClick={home && p === listingHref ? () => {
                history.replaceState({ ...history.state, listingGame: 'menu' }, '')
              } : undefined}>
                {s}
              </a>
            ))}
          </div>
        )}
        {account && state.role !== 'guest' && <SessionMenu key={state.role} {...props} />}
      </nav>
      {market && <div className="rf-lights" />}
    </header>
  )
}
