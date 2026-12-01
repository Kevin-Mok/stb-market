import { useState } from 'react'
import { artImages, hasCatalogArt, type ArtSubject } from './catalogArt'

export function artUrl(art: ArtSubject, mutation?: string) {
  return artImages(art, mutation, hasCatalogArt)[0].src
}

export function Art({ art, mutation, onLoadSource, decorative = false }: {
  art: ArtSubject
  mutation?: string
  decorative?: boolean
  onLoadSource?: (src: string) => void
}) {
  const [failed, setFailed] = useState<string[]>([])
  const images = artImages(art, mutation, hasCatalogArt)
  const fallback = images[images.length - 1]
  const image = images.find(({ src }) => !failed.includes(src)) ?? fallback
  return <img className="item-art" src={image.src} alt={decorative ? '' : image.alt} width="640" height={image.src.endsWith('.webp') ? 640 : 480}
    onError={() => { if (image !== fallback) setFailed(previous => [...previous, image.src]) }}
    onLoad={() => onLoadSource?.(image.src)}
    style={{objectFit:'contain',maxWidth:'100%',maxHeight:'100%',filter:image.filter}} />
}
