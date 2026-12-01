// Original angular lettering drawn on a shared cap-height grid.
const glyphs: Record<string, string> = {
  R: 'M0 0H28L34 6V18L28 23H23L34 34H22L9 19H24V9H0ZM0 13H8V34H0Z',
  O: 'M5 0H29L34 5V29L29 34H5L0 29V5ZM9 9V25H25V9Z',
  T: 'M0 0H34V9H21V34H12V9H4Z',
  F: 'M0 0H34L30 9H0ZM0 13H28L25 21H9V34H0Z',
  I: 'M0 0H10V34H0Z',
  N: 'M0 0H8L25 18V0H34V34H26L9 16V34H0Z',
  D: 'M0 0H27L34 7V27L27 34H0V13H9V25H25V9H4Z',
  E: 'M0 0H33L30 9H0ZM0 13H28L25 21H9V25H33V34H0Z',
  S: 'M6 0H34L30 9H10V13H28L34 19V28L28 34H0L4 25H24V21H6L0 15V6Z',
}
export function Wordmark() {
  let x = 0
  return (
    <svg role="img" aria-label="RotFinders" viewBox="0 0 302 34" className="rf-wordmark">
      {[...'ROTFINDERS'].map((c, i) => {
        const left = x
        x += c === 'I' ? 11 : 32.3
        return (
          <path
            key={i}
            d={glyphs[c]}
            transform={'translate(' + left + ' 0) scale(.93 1)'}
            fillRule="evenodd"
            fill={i < 3 ? '#fff' : '#e00021'}
          />
        )
      })}
    </svg>
  )
}
export function Brand() {
  return (
    <span className="rf-brand">
      <span className="rf-mark">
        <img src="/mark.svg" alt="" />
        <i>🎅</i>
      </span>
      <span className="rf-brand-text">
        <Wordmark />
        <small>BUILT &amp; DESIGNED BY A JACOB</small>
      </span>
    </span>
  )
}
export function Icon({ name }: { name: string }) {
  const d: Record<string, string> = {
    market: 'M3 7h16m-4-4 4 4-4 4M21 17H5m4-4-4 4 4 4',
    shop: 'M5 7h14l-1 14H6L5 7Zm4 0V5a3 3 0 0 1 6 0v2',
    members: 'M15 20v-2a5 5 0 0 0-10 0v2M17 5a4 4 0 0 1 0 8m1 1a5 5 0 0 1 4 5M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
    mm: 'M4 8q8-6 16 0l2 9-5 2-2-3H9l-2 3-5-2Z M8 12h1m6 0h1',
    rank: 'M7 3h10v6a5 5 0 0 1-10 0V3Zm0 2H3v3q0 4 5 4m9-7h4v3q0 4-5 4m-4 3v5m-5 1h10',
    mail: 'M3 5h18v14H3ZM3 6l9 7 9-7',
    menu: 'M4 6h16M4 12h16M4 18h16',
    login: 'M13 3h7v18h-7m-9-9h12m-5-5 5 5-5 5',
  }
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d[name]} />
    </svg>
  )
}
