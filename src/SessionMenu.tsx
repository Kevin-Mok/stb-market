import { ProfileAvatar } from './ProfileAvatar'
import { useState } from 'react'
import { goldPreview, prefix, type PageProps } from './store'

const actions = [
  ['Create a Listing', '＋', '/dashboard/listings'],
  ['Add to Inventory', '▤', '/dashboard/inventory/add'],
  ['My Listings', '▦', '/dashboard/listings'],
  ['My Inventory', '▣', '/dashboard/inventory'],
  ['My Wishlist', '♡', '/wishlist'],
  ['Sold History', '↗', '/dashboard/sales'],
  ['Inbox', '✉', '/inbox'],
]
export function SessionMenu({ state, update, go }: PageProps) {
  const [panel, setPanel] = useState(''),
    key = prefix + 'quick.' + state.role
  const [quick, setQuick] = useState<string[]>(() => {
    try {
      const a = JSON.parse(localStorage.getItem(key) || 'null')
      if (Array.isArray(a) && a.every((x) => typeof x === 'string')) return a
    } catch {
      /* New menu. */
    }
    return actions.slice(0, 3).map(([label]) => label)
  })
  function toggle(name: string) {
    setPanel(panel === name ? '' : name)
  }
  return (
    <div className="session-menu rf-drop" aria-label="Account shortcuts">
      <div className="session-profile">
        <a href="/dashboard/settings">
          <ProfileAvatar name={state.role} size={34} />
          <span>
            <b>My Profile</b>
            <small>Local {state.role}</small>
          </span>
        </a>
        <a href="/dashboard/membership">{goldPreview(state.role) ? 'Gold preview' : 'Free'}</a>
      </div>
      <a className="session-dashboard" href="/dashboard">
        <b>Dashboard　→</b>
        <small>Overview, sales and storefront</small>
      </a>
      <div className="session-row">
        <b>Quick Actions</b>
        <button aria-expanded={panel === 'Edit'} onClick={() => toggle('Edit')}>
          Edit
        </button>
      </div>
      <div className="quick-grid">
        {actions
          .filter(([name]) => quick.includes(name))
          .map(([s, i, p]) => (
            <a key={s} href={p}>
              <span aria-hidden="true">{i}</span>
              {s}
            </a>
          ))}
      </div>
      {panel === 'Edit' && (
        <fieldset>
          <legend>Customize quick actions</legend>
          {actions.map(([name]) => (
            <label key={name}>
              <input
                type="checkbox"
                checked={quick.includes(name)}
                onChange={(e) => {
                  const next = e.target.checked ? [...quick, name] : quick.filter((x) => x !== name)
                  setQuick(next)
                  try {
                    localStorage.setItem(key, JSON.stringify(next))
                  } catch {
                    /* Current visit only. */
                  }
                }}
              />
              {name}
            </label>
          ))}
        </fieldset>
      )}
      <div className="session-row">
        <a href="/account">Switch demo account</a>
        <a href="/dashboard/settings" aria-label="Settings">
          ⚙
        </a>
        <button aria-label="Language" onClick={() => toggle('Language')}>
          ◎
        </button>
      </div>
      {panel === 'Language' && <p>Local interface language · English</p>}
      <div className="session-row">
        <button onClick={() => toggle('Invite')}>Invite Link</button>
        <button
          onClick={() => {
            update((s) => ({ ...s, role: 'guest' }))
            go('/')
          }}
        >
          Sign out
        </button>
      </div>
      {panel === 'Invite' && (
        <input
          aria-label="Local invite link"
          value={location.origin + '/account'}
          readOnly
          onFocus={(e) => e.target.select()}
        />
      )}
    </div>
  )
}
