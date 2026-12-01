import { useState, type KeyboardEvent } from 'react'
import { Art } from './art'
import { Modal } from './MarketUI'
import type { Item } from './store'
import './listing-gallery.css'

function PhotoArrows({ move }: { move: (delta: number) => void }) {
  return <>
    <button type="button" className="gallery-arrow previous" aria-label="Previous photo" onClick={() => move(-1)}>‹</button>
    <button type="button" className="gallery-arrow next" aria-label="Next photo" onClick={() => move(1)}>›</button>
  </>
}

export function ListingGallery({ item, illustration, onArtLoad }: {
  item: Item; illustration: string; onArtLoad: (src: string) => void
}) {
  const photos = item.photos ?? []
  const [selected, select] = useState(photos.length ? 0 : -1)
  const [enlarged, enlarge] = useState<number | null>(null)
  const multiple = photos.length > 1
  const step = (index: number, delta: number) => (index + delta + photos.length) % photos.length
  const moveInline = (delta: number) => select(index => step(index, delta))
  const moveViewer = (delta: number) => enlarge(index => index === null ? null : step(index, delta))
  function navigate(event: KeyboardEvent, move: (delta: number) => void) {
    if (!multiple || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    move(event.key === 'ArrowLeft' ? -1 : 1)
  }
  return <>
    <div className={'mk-detail-art mk-art-bed art-' + item.art} onKeyDown={event => {
      if (selected >= 0) navigate(event, moveInline)
    }}>
      <a hidden={selected >= 0} className="mk-full-art" href={illustration} target="_blank" rel="noopener noreferrer"
        aria-label={'Open full-size artwork for ' + item.name + ' in a new tab'} title="Open full-size artwork">
        <Art art={item} onLoadSource={onArtLoad} />
      </a>
      {selected >= 0 && <>
        <button className="gallery-open" aria-label={'Enlarge listing photo ' + (selected + 1)} onClick={() => enlarge(selected)}>
          <img className="listing-photo" src={photos[selected]} alt="" />
        </button>
        {multiple && <>
          <PhotoArrows move={moveInline} />
          <span className="listing-photo-count" aria-live="polite" aria-atomic="true">{selected + 1} / {photos.length}</span>
        </>}
      </>}
    </div>
    {photos.length > 0 && <div className="photo-gallery" role="group" aria-label="Listing images">
      <button aria-pressed={selected === -1} onClick={() => select(-1)}>Catalog</button>
      {photos.map((src, index) =>
        <button key={index} aria-label={'Show listing photo ' + (index + 1)} aria-pressed={selected === index} onClick={() => select(index)}>
          <img src={src} alt="" />
        </button>)}
    </div>}
    {enlarged !== null && <Modal label="Listing photo viewer" kind="gallery-lightbox" close={() => enlarge(null)}>
      <div className="gallery-lightbox-stage" onKeyDown={event => navigate(event, moveViewer)}
        onClick={event => { if (event.target === event.currentTarget) enlarge(null) }}>
        <img src={photos[enlarged]} alt={'Listing photo ' + (enlarged + 1) + ' of ' + photos.length} />
        <button autoFocus type="button" className="gallery-close" aria-label="Close enlarged photo" onClick={() => enlarge(null)}>×</button>
        {multiple && <>
          <PhotoArrows move={moveViewer} />
          <span className="listing-photo-count" aria-live="polite" aria-atomic="true">{enlarged + 1} / {photos.length} photos</span>
        </>}
      </div>
    </Modal>}
  </>
}
