import { useState } from 'react'
import { artImages, hasCatalogArt, legacyArtId } from './catalogArt'
import { pickerEntries } from './pickerEntries'
import type { Game } from './store'
import './profile-avatar.css'

const featured: Record<string, [Game, string]> = {
  seller: ['stb', 'Jetzilla'],
  buyer: ['go-up', 'Kitsune'],
  Orbit: ['stb', 'Dragonini Ananasini'],
  Nova: ['go-up', 'Kingorilla'],
  Frost: ['go-up', 'Cerberus'],
  Ember: ['stb', 'Strawberry Elephant'],
}
const portraits = (['stb', 'go-up'] as const).flatMap(game =>
  pickerEntries[game].map(([name]): [Game, string] => [game, name]),
)

function subjectFor(name: string) {
  let hash = 0
  for (const char of name) hash = (Math.imul(hash, 31) + char.codePointAt(0)!) >>> 0
  return Object.hasOwn(featured, name) ? featured[name] : portraits[hash % portraits.length]
}

export function ProfileAvatar({ name, size = 40 }: { name: string; size?: number }) {
  const [failed, setFailed] = useState<string[]>([])
  const [game, catalogName] = subjectFor(name)
  const candidates = artImages({ game, name: catalogName, catalogName, art: legacyArtId(catalogName) }, undefined, hasCatalogArt)
  const image = candidates.find(({ src }) => !src.endsWith('catalog-placeholder.svg') && !failed.includes(src))
  return <span className="profile-avatar" style={{ width: size, height: size }} aria-hidden="true">
    {image ? <img src={image.src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"
      onError={() => setFailed(previous => [...previous, image.src])} /> : name.trim().charAt(0).toUpperCase() || '?'}
  </span>
}
