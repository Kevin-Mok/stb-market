import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Header from './Header'
import Landing, { Welcome } from './Landing'
import { Brand } from './Brand'
import Market from './Market'
import Seller from './Seller'
import Public, { resources } from './Public'
import { Account, Inbox } from './Account'
import { decode, prefix, seed, storageKey, type State } from './store'
import { useTheme } from './useTheme'
import './site.css'
import './theme.css'
const url = () => (location.pathname.replace(/\/$/, '') || '/') + location.search
const aliases: Record<string, string> = {
  '/stb': '/market/stb',
  '/goup': '/market/go-up',
  '/middleman-ticket': '/middleman',
  '/middlemen': '/communities',
  '/stb/sold-comps': '/sold/stb',
  '/goup/sold-comps': '/sold/go-up',
}
const snowParticles = Array.from({ length: 52 }, (_, i) => {
  const depth = i % 3
  const duration = 22 - depth * 4 + i % 5
  const phase = (i * 61.803 + 13) % 100
  return (
    <span
      key={i}
      className={i % 4 === 1 ? 'rf-snow-flake' : 'rf-snow-dot'}
      style={{
        left: ((i * 56.984 + 7) % 100) + '%',
        fontSize: 11 + (i * 5) % 9,
        opacity: 0.34 + depth * 0.19,
        animationDuration: duration + 's',
        animationDelay: -(phase / 100) * duration + 's',
        '--drift': ((i * 13) % 55 - 27) + 'px',
        '--rest-y': phase + '%',
      } as React.CSSProperties}
    />
  )
})
function App() {
  const [rawPath, setPath] = useState(url),
    path = aliases[rawPath] || rawPath
  const [warning, warn] = useState(''),
    [state, setState] = useState(() => {
      try {
        const raw = localStorage.getItem(storageKey)
        return (raw && decode(raw)) || seed()
      } catch {
        return seed()
      }
    })
  const { theme, toggleTheme, resetTheme } = useTheme(state.role)
  const volatile = useRef(false),
    live = useRef(state),
    [welcome, showWelcome] = useState(() => {
      try {
        return (path === '/' && !localStorage.getItem(prefix + 'welcomed')) || path === '/?tour=1'
      } catch {
        return path === '/'
      }
    })
  const [snow, setSnow] = useState(() => {
    try {
      return localStorage.getItem(prefix + 'snow') !== 'off'
    } catch {
      return true
    }
  })
  const scroll = useRef(new Map<string, number>())
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      if (raw && !decode(raw))
        warn('Saved demo data could not be read. The sample catalog is open. Use My Account to reset.')
    } catch {
      warn('Storage unavailable. Changes last for this visit.')
    }
  }, [])
  const update = useCallback((change: (s: State) => State) => {
    let latest = live.current
    try {
      const saved = localStorage.getItem(storageKey)
      if (saved && !volatile.current) latest = decode(saved) || latest
    } catch {
      /* Session-only fallback. */
    }
    const next = change(latest)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      volatile.current = false
    } catch {
      volatile.current = true
      warn('Browser storage is full or unavailable. Changes may be lost on refresh.')
    }
    live.current = next
    setState(next)
  }, [])
  const go = useCallback((to: string) => {
    if (!to.startsWith('/') || new URL(to, location.origin).origin !== location.origin) return
    scroll.current.set(url(), window.scrollY)
    history.pushState(null, '', to)
    setPath(url())
    window.scrollTo(0, 0)
  }, [])
  useEffect(() => {
    const pop = () => {
      setPath(url())
      requestAnimationFrame(() => window.scrollTo(0, scroll.current.get(url()) || 0))
    }
    const sync = (e: StorageEvent) => {
      if (e.key === storageKey) {
        const next = e.newValue ? decode(e.newValue) : seed()
        if (next) {
          live.current = next
          setState(next)
        }
      }
    }
    addEventListener('popstate', pop)
    addEventListener('storage', sync)
    return () => {
      removeEventListener('popstate', pop)
      removeEventListener('storage', sync)
    }
  }, [])
  const close = () => {
    showWelcome(false)
    try {
      localStorage.setItem(prefix + 'welcomed', '1')
    } catch {
      /* Current visit still dismisses. */
    }
  }
  function reset() {
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith(prefix)) localStorage.removeItem(k)
    } catch {
      warn('Browser storage is unavailable. Only this visit could be reset.')
    }
    const next = seed()
    update(() => next)
    resetTheme()
    setSnow(true)
    go('/')
    showWelcome(true)
  }
  const props = { state, path, update, go },
    privatePage = path.startsWith('/dashboard') || path === '/inbox'
  function internal(e: React.MouseEvent<HTMLDivElement>) {
    const a = (e.target as HTMLElement).closest?.('a[href]') as HTMLAnchorElement | null
    if (
      !e.defaultPrevented &&
      a &&
      !a.download &&
      !a.target &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !e.shiftKey &&
      e.button === 0 &&
      a.origin === location.origin &&
      !a.hash
    ) {
      e.preventDefault()
      go(a.pathname + a.search)
    }
  }
  return (
    <div onClick={internal}>
      <Header {...props} />
      {path === '/' || path === '/?tour=1' ? (
        <Landing {...props} />
      ) : path.startsWith('/account') ? (
        <Account {...props} reset={reset} />
      ) : privatePage && state.role === 'guest' ? (
        <main className="rf-page">
          <h1>{path === '/inbox' ? 'Log in to see your messages' : 'My Account'}</h1>
          <button onClick={() => go('/account?next=' + encodeURIComponent(path))}>
            Choose a local demo session
          </button>
        </main>
      ) : path.startsWith('/dashboard') ? (
        <Seller key={state.role} {...props} />
      ) : path === '/inbox' ? (
        <Inbox key={state.role} {...props} />
      ) : ['/market/', '/sold/', '/listing/', '/wishlist'].some((k) => path.startsWith(k)) ? (
        <Market {...props} />
      ) : (
        <Public key={path} {...props} />
      )}
      <footer className="rf-footer">
        <Brand />
        <p>Built for collectors. Powered by the community.</p>
        <div>
          {resources.map(([s, p]) => (
            <a key={p} href={p}>
              {s}
            </a>
          ))}
        </div>
        <button onClick={() => showWelcome(true)}>Getting started</button>{' '}
        <a href="/account">Switch demo account</a>{' '}
        <button aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          onClick={toggleTheme}>{theme === 'dark' ? '☀ Light' : '☾ Dark'}</button>
        {theme === 'light' && <small className="theme-note">Light theme · local approximation</small>}
        <p>
          <small>Local recreation · Fictional listings and messages · No payments</small>{' '}
          <a href="/art/credits.txt" download>Artwork credits</a>
        </p>
      </footer>
      {snow && (
        <div className="rf-snow" aria-hidden="true">
          {snowParticles}
        </div>
      )}
      <button
        className="snow-toggle"
        aria-label="Seasonal snow"
        aria-pressed={snow}
        onClick={() => {
          setSnow(!snow)
          try {
            localStorage.setItem(prefix + 'snow', snow ? 'off' : 'on')
          } catch {
            /* session only */
          }
        }}
      >
        ❄
      </button>
      {warning && (
        <button role="alert" className="rf-toast" onClick={() => warn('')}>
          {warning} ×
        </button>
      )}
      {welcome && <Welcome close={close} go={go} initialTour={path === '/?tour=1'} />}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
