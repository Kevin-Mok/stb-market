import { useEffect, useRef, useState } from 'react'
import { recordListingView } from './listingViewCount'

export function ListingViews({ id }: { id: string }) {
  const [views, setViews] = useState<{ total: number; today: number } | null>(null)
  const visit = useRef<Promise<{ total: number; today: number }> | null>(null)
  useEffect(() => {
    let mounted = true
    const count = () => recordListingView(localStorage, id, new Date().toDateString())
    visit.current ??= navigator.locks
      ? navigator.locks.request('rotfinders-view-' + id, count)
      : Promise.resolve().then(count)
    visit.current.then(result => { if (mounted) setViews(result) }).catch(() => {})
    return () => { mounted = false }
  }, [id])
  if (!views) return null
  return <div className="mk-listing-views">
    <span aria-hidden="true">👁︎</span>
    <strong>{views.total.toLocaleString()} {views.total === 1 ? 'view' : 'views'}</strong>
    <span>{views.today.toLocaleString()} today</span>
    <small>On this device</small>
  </div>
}
