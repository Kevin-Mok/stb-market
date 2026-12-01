import { ProfileAvatar } from './ProfileAvatar'
import { useState } from 'react'
import type { PageProps, Role } from './store'
export function Account({ state, update, go, reset }: { reset: () => void } & PageProps) {
  const [confirm, setConfirm] = useState(false)
  const next = new URLSearchParams(location.search).get('next')
  const cameFromHome = !!next && history.state?.from === '/'
  function enter(role: Role) {
    update((s) => ({ ...s, role }))
    if (role === 'guest' && cameFromHome) {
      history.back()
      return
    }
    go(
      role === 'guest'
        ? '/'
        : next?.startsWith('/') && !next.startsWith('//')
          ? next
          : role === 'seller'
            ? '/dashboard'
            : '/market/stb',
    )
  }
  return (
    <main className="rf-page">
      <a href="/" onClick={(event) => {
        if (cameFromHome && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
          event.preventDefault()
          history.back()
        }
      }}>← Home</a>
      <h1>My Account</h1>
      <p>Choose a fictional local session. Inventory, wishlist and messages stay in this browser.</p>
      <div className="rf-panel">
        <h2>Demo sessions</h2>
        <p>Current session · {state.role}</p>
        {(['buyer', 'seller', 'guest'] as Role[]).map((r) => (
          <button className="session-choice" key={r} onClick={() => enter(r)}>
            {r === 'guest' ? 'Explore as a guest' : (
              <span className="profile-identity"><ProfileAvatar name={r} size={30} />Continue as demo {r}</span>
            )}
            <span>→</span>
          </button>
        ))}
      </div>
      <div className="rf-panel">
        <h2>Reset demo</h2>
        <p>Restore the sample listings and erase both demo identities’ changes.</p>
        {confirm ? (
          <>
            <button onClick={reset}>Confirm reset</button>{' '}
            <button onClick={() => setConfirm(false)}>Cancel</button>
          </>
        ) : (
          <button onClick={() => setConfirm(true)}>Reset local data</button>
        )}
      </div>
    </main>
  )
}
export function Inbox({ state, update, go }: PageProps) {
  const [active, setActive] = useState(''),
    [reply, setReply] = useState(''),
    [query, setQuery] = useState('')
  const grouped = new Map<string, typeof state.messages>()
  for (const m of state.messages.filter((m) => m.to === state.role || m.from === state.role)) {
    const other = m.from === state.role ? m.to : m.from,
      k = JSON.stringify([other, m.itemId])
    grouped.set(k, [...(grouped.get(k) || []), m])
  }
  const current = grouped.get(active),
    selected = current?.[0],
    other = selected && (selected.from === state.role ? selected.to : selected.from)
  const term = query.trim().toLowerCase()
  const threads = [...grouped.entries()].reverse().filter(([, messages]) => {
    const first = messages[0]
    const partner = first.from === state.role ? first.to : first.from
    const item = state.items.find((i) => i.id === first.itemId)
    return [partner, item?.name ?? ''].some((text) => text.toLowerCase().includes(term))
  })
  return (
    <main className="rf-page inbox-page">
      <div className={'inbox-layout' + (selected ? ' thread-open' : '')}>
        <section className="rf-panel">
          <h1>Inbox</h1>
          <input type="search" aria-label="Search conversations" placeholder="Search conversations"
            value={query} onChange={(e) => setQuery(e.target.value)} />
          {!grouped.size && <p>No messages yet. Open a marketplace listing to contact its seller.</p>}
          {grouped.size > 0 && !threads.length && <p role="status">No matching conversations.</p>}
          {threads.map(([k, ms]) => {
            const m = ms[ms.length - 1]
            return (
              <button
                className="thread"
                key={k}
                aria-pressed={k === active}
                onClick={() => {
                  setActive(k)
                  setReply('')
                }}
              >
                <b>
                  {m.from === state.role ? m.to : m.from} · {state.items.find((i) => i.id === m.itemId)?.name}
                </b>
                <span>{m.text}</span>
              </button>
            )
          })}
        </section>
        <section className="rf-panel">
          {current && selected && other ? (
            <>
              <button className="inbox-back" onClick={() => setActive('')}>← Conversations</button>
              <button onClick={() => go('/listing/' + selected.itemId)}>View listing ↗</button>
              <h2>Chat with {other}</h2>
              {current.map((m) => (
                <p className="bubble" key={m.id}>
                  <b>{m.from}</b>
                  <br />
                  {m.text}
                </p>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!reply.trim()) return
                  const m = {
                    id: crypto.randomUUID(),
                    from: state.role,
                    to: other,
                    itemId: selected.itemId,
                    text: reply.trim(),
                  }
                  update((s) => ({ ...s, messages: [...s.messages, m] }))
                  setReply('')
                }}
              >
                <label>
                  Reply
                  <textarea required value={reply} onChange={(e) => setReply(e.target.value)} />
                </label>
                <button>Send reply</button>
              </form>
            </>
          ) : (
            <p>Select a conversation to read it.</p>
          )}
        </section>
      </div>
    </main>
  )
}
