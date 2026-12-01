import { ProfileAvatar } from './ProfileAvatar'
import { useEffect, useRef, type ReactNode } from 'react'
import { sellerPath } from './memberDirectory'
import type { Item, PageProps } from './store'
import { Art } from './art'
import { formatIncome as income } from './income'
export const games = { stb: 'Steal the Brainrot', 'go-up': 'Go Up' }
export const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
export const active = (current: boolean) => (current ? 'is-active' : '')
type ListKind = 'saved' | 'following' | 'wishes'

export function toggle(props: PageProps, kind: ListKind, value: string) {
  if (props.state.role === 'guest') return props.go('/account?next=' + encodeURIComponent(props.path))
  props.update((s) => {
    if (s.role === 'guest') return s
    const previous = s[kind][s.role] ?? []
    return {
      ...s,
      [kind]: {
        ...s[kind],
        [s.role]: previous.includes(value) ? previous.filter((v) => v !== value) : [...previous, value],
      },
    }
  })
}

export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mk-empty">
      <strong>{children}</strong>
      {action}
    </div>
  )
}

export function Modal({
  label,
  children,
  close,
  kind = '',
}: {
  label: string
  children: ReactNode
  close: () => void
  kind?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    const previous = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      dialog.close()
      document.body.style.overflow = overflow
      previous?.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={'mk-modal ' + kind}
      onCancel={(e) => {
        e.stopPropagation()
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const b = e.currentTarget.getBoundingClientRect()
          if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) close()
        }
      }}
    >
      {children}
    </dialog>
  )
}

export function ItemCard({ item, open, featured = false, children }: { item: Item; open: () => void; featured?: boolean; children?: ReactNode }) {
  return (
    <article className={'mk-item ' + (featured ? 'mk-feature-card' : '')}>
      <button className="mk-card-link" onClick={open} aria-label={'View ' + item.name}>
        <div className={'mk-art-bed art-' + item.art}>
          <Art art={item} />
          <div className="mk-art-title">
            <strong>{item.name}</strong>
            <span>{item.mutation}</span>
          </div>
        </div>
        <div className="mk-card-stats">
          <b>LVL {item.level}</b>
          <b>{income(item.income)}</b>
          <strong>{item.mode === 'trade' ? 'Trade only' : money(item.price)}</strong>
        </div>
      </button>
      {children}
      <div className="mk-card-foot">
        <span><a className="mk-seller-link profile-identity" href={sellerPath(item.owner)} aria-label={'View ' + item.owner + '’s profile'}>
          <ProfileAvatar name={item.owner} size={24} />{item.owner}
        </a></span>
        <small>{item.mode === 'auction' ? 'Auction' : item.mode === 'trade' ? 'Open to trades' : 'Buy now'}</small>
      </div>
    </article>
  )
}

export function Pick({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: (string | [string, string])[]
}) {
  return (
    <label className="mk-field">
      {label}
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((option) => {
          const [id, title] = typeof option === 'string' ? [option, option] : option
          return (
            <option key={id} value={id}>
              {title}
            </option>
          )
        })}
      </select>
    </label>
  )
}
