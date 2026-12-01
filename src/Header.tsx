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
    [focused, focus] = useState(false)
  const nav = useRef<HTMLElement>(null),
    menu = useRef<HTMLButtonElement>(null),
    acc = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    setExpanded(false)
    setAccount(false)
    focus(false)
    search('')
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
  const results = q.trim()
    ? state.items
        .filter((i) => i.game === game && i.status === 'listed' && matchesSearch(i, q))
        .slice(-5)
        .reverse()
    : []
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
                go('/market/' + game + (q.trim() ? '?q=' + encodeURIComponent(q.trim()) : ''))
                focus(false)
              }}
            >
              <span>⌕</span>
              <input
                aria-label="Marketplace search"
                placeholder="Search Brainrots, mutations, sellers…"
                value={q}
                onChange={(e) => {
                  search(e.target.value)
                  focus(true)
                }}
                onFocus={() => focus(true)}
              />
              {focused && q && (
                <div className="rf-suggestions">
                  {results.map((i) => (
                    <button key={i.id} type="button" onClick={() => go('/listing/' + i.id)}>
                      {i.name} · {i.mutation}
                    </button>
                  ))}
                  <button>See results for “{q}” →</button>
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
