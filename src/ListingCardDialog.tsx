import { useEffect, useState, type ReactNode } from 'react'
import { games, Modal, money } from './MarketUI'
import { renderListingCard, type CardLayout } from './listingCard'
import { prefix, type Item } from './store'
import './listing-card.css'

export function ListingCardDialog({ item, illustration, salePrice, close, original }: {
  item: Item; illustration: string; salePrice?: number; close: () => void; original: ReactNode
}) {
  const [layout, setLayout] = useState<CardLayout>(() => {
    try { return localStorage.getItem(prefix + 'share-layout') === 'collage' ? 'collage' : 'single' }
    catch { return 'single' }
  })
  const [render, setRender] = useState<{ layout: CardLayout; src: string; blob: Blob }>()
  const [error, setError] = useState(false)
  const [notice, setNotice] = useState('')
  const [manualLink, setManualLink] = useState(false)
  const price = item.status === 'sold'
    ? salePrice === undefined ? 'Price unavailable' : money(salePrice)
    : item.mode === 'trade' ? 'Trade only' : money(item.price)
  const url = new URL('/listing/' + encodeURIComponent(item.id), location.origin).href
  const current = render?.layout === layout ? render : undefined
  const filename = (item.name.replace(/[^\p{L}\p{N}._ -]/gu, '').trim().slice(0, 80) || 'Listing') + '-' + layout + '.png'

  useEffect(() => {
    let live = true, objectUrl = ''
    setRender(undefined)
    setError(false)
    setNotice('')
    renderListingCard(item, layout, illustration, games[item.game], price).then(blob => {
      if (!live) return
      objectUrl = URL.createObjectURL(blob)
      setRender({ layout, src: objectUrl, blob })
    }).catch(() => { if (live) setError(true) })
    return () => {
      live = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [item, layout, illustration, price])

  function chooseLayout(next: CardLayout) {
    setLayout(next)
    try { localStorage.setItem(prefix + 'share-layout', next) } catch { /* Keep the choice for this dialog. */ }
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      setNotice('Listing link copied.')
    } catch {
      setManualLink(true)
      setNotice('Select the listing link to copy it.')
    }
  }
  async function copyImage() {
    if (!current) return
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': current.blob })])
      setNotice('Card image copied.')
    } catch {
      setNotice('Image copying is unavailable. Use Save image to download the card.')
    }
  }
  async function share() {
    if (!current) return
    if (typeof navigator.share !== 'function') {
      await copyLink()
      return
    }
    try {
      const file = new File([current.blob], filename, { type: 'image/png' })
      const data = navigator.canShare?.({files:[file]}) ? { files:[file], title:item.name } : { title:item.name, url }
      await navigator.share(data)
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setNotice('Sharing is unavailable. Save the image or copy the listing link.')
    }
  }

  return <Modal label="Share this listing" kind="mk-card-dialog" close={close}>
    <div className="card-dialog-heading"><h2>Share this listing</h2><button autoFocus aria-label="Close share preview" onClick={close}>×</button></div>
    <div className="card-formats" role="group" aria-label="Card format">
      {([['single','Single post','Tall · individual post'],['collage','Collage','Square · multi-image post']] as const).map(([key,label,hint])=>
        <button key={key} aria-pressed={layout===key} onClick={()=>chooseLayout(key)}><strong>{label}</strong><small>{hint}</small></button>)}
    </div>
    <div className="card-stage" aria-busy={!current && !error}>
      {current ? <img src={current.src} alt={`${item.name}, ${item.mutation}, level ${item.level}, ${price}, listed by ${item.owner} in ${games[item.game]}`} /> :
        <p role="status">{error ? 'The artwork could not be prepared for export. You can still copy the listing link.' : 'Preparing card…'}</p>}
    </div>
    <div className="card-share-actions">
      {current ? <a className="card-save" href={current.src} download={filename}>Save image</a> : <button disabled>Save image</button>}
      <button disabled={!current} onClick={copyImage}>Copy image</button>
      <button onClick={copyLink}>Copy link</button>
      <button disabled={!current} onClick={share}>Share…</button>
    </div>
    {manualLink && <input className="card-manual-link" aria-label="Listing link" readOnly value={url} onFocus={event=>event.target.select()} />}
    <p className="card-share-notice" role="status">{notice}</p>
    <div className="card-original">{original}</div>
  </Modal>
}
