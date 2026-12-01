import { useId, useState } from 'react'
import './day-one-prizes.css'

const prizes = [
  ['Rainbow Mobytron', 'stb-rainbow/mobytron.webp'],
  ['Christmas Cannelloni Dragoni', 'stb-m/69/christmas.webp'],
  ['Aqua Marionarch', 'stb-m/345/aqua.webp'],
  ['Gothic Sunculus Ferris', 'stb-m/296/gothic.webp'],
  ['7 Days Of Gold Status', 'advent-icons/gold.webp'],
  ['Discord Nitro', 'advent-icons/nitro.webp'],
  ['1 Free Middleman Token', 'advent-icons/mmtoken.webp'],
  ['1 Free Bump', 'advent-icons/bumps.webp'],
  ['+1 Listing Slot', 'advent-icons/slot.webp'],
  ['A Base Paint', 'advent-icons/basepaint.webp'],
] as const

function PrizeRows({ count }: { count: number }) {
  return prizes.slice(0, count).map(([name, path], index) => (
    <li key={path}>
      <span className="day-one-rank" aria-hidden="true">{index === 0 ? '🏆' : '#' + (index + 1)}</span>
      <img alt="" src={'/art/hd/' + path} width="1080" height="1080" />
      <span>{name}</span>
    </li>
  ))
}

export function DayOnePreview() {
  return <div className="day-one-preview">
    <ol role="list" aria-label="Day 1 prize preview"><PrizeRows count={4} /></ol>
    <a href="/advent">+6 more</a>
  </div>
}

export function DayOneRoster() {
  const [expanded, setExpanded] = useState(false)
  const id = useId()
  return <div className="day-one-roster">
    <small>10 prizes</small>
    <ol id={id} role="list" aria-label="Day 1 prizes"><PrizeRows count={expanded ? prizes.length : 1} /></ol>
    <button type="button" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}>
      {expanded ? 'Show less' : '+ 9 more prizes'} <span aria-hidden="true">{expanded ? '▴' : '▾'}</span>
    </button>
  </div>
}
