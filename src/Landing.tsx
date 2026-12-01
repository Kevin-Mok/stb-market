import { useState, useRef, useEffect, useId } from 'react'
import { Brand, Wordmark } from './Brand'
import { communityServers } from './communityServers'
import { DayOnePreview } from './DayOnePrizes'
import { formatIncome } from './income'
import { Art } from './art'
import { createListingPath } from './seller-actions'
import { demoSubjects, rainbowMobytron, type Game, type PageProps } from './store'
export function Welcome({
  close,
  go,
  initialTour = false,
}: {
  close: () => void
  go: PageProps['go']
  initialTour?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null),
    [tour, setTour] = useState(initialTour ? 1 : 0)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  const tourSteps = [
    'How RotFinders works',
    'Browse the marketplace',
    'Sell your Brainrots',
    'Get seen first',
    'Save what you want',
    'Know what it’s worth',
    'Trade with a middleman',
    'Sell more with Silver and Gold',
    'Unlock exclusive tags',
    'Ready to start?',
  ]
  const tourRoutes = [
    '/',
    '/market/stb',
    '/dashboard/listings',
    '/shop/featured',
    '/wishlist',
    '/sold/stb',
    '/middleman',
    '/shop/memberships',
    '/communities',
    '/account',
  ]
  const tourCopy = [
    'Take a quick tour of the marketplace.',
    'Find items by game, mutation, income and price.',
    'Add an item to your inventory to create a listing.',
    'Explore featured placements at the top of the market.',
    'Keep a wishlist and see new matches.',
    'Compare reported prices with verified sales.',
    'Preview a middleman ticket for your trade.',
    'Explore membership perks and seller tools.',
    'Visit the community directory.',
    'Choose a local session or keep browsing.',
  ]
  return (
    <dialog
      ref={ref}
      className="rf-welcome"
      aria-labelledby="welcome-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect()
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
        }
      }}
    >
      <div className="rf-intro-brand">
        <Brand />
        <button autoFocus className="rf-close" onClick={close} aria-label="Close welcome">
          ×
        </button>
      </div>
      <div className="rf-radar">
        <span className="rf-sweep" />
        {[0, 1, 2, 5, 6, 7].map((n, i) => (
          <span key={n} className={'radar-item radar-' + i}>
            <Art art={demoSubjects[n]} />
          </span>
        ))}
        <Wordmark />
      </div>
      <h1 id="welcome-title">{tour ? tourSteps[tour - 1] : 'Welcome to RotFinders!'}</h1>
      <p>
        {tour
          ? tourCopy[tour - 1]
          : 'Discover, buy, and sell Brainrots, connect with other players, and explore a marketplace built for the community.'}
      </p>
      {tour ? (
        <>
          {tour === 10 ? (
            <>
              <button
                className="discord-action"
                onClick={() => {
                  close()
                  go('/account')
                }}
              >
                Sign in with Discord
              </button>
              <button onClick={close}>Explore as a guest</button>
            </>
          ) : (
            <>
              {tour > 1 && (
                <button
                  onClick={() => {
                    close()
                    go(tourRoutes[tour - 1])
                  }}
                >
                  Try it →
                </button>
              )}
              <button className="discord-action" onClick={() => setTour(tour + 1)}>
                {tour === 1 ? "Let's go" : 'Next'}
              </button>
              {tour > 1 && <button onClick={() => setTour(tour - 1)}>← Back</button>}
              <button onClick={close}>{tour === 1 ? 'Skip tutorial' : 'Skip the tour'}</button>
            </>
          )}
        </>
      ) : (
        <>
          <button
            className="discord-action"
            onClick={() => {
              close()
              go('/account')
            }}
          >
            ☁ &nbsp; Sign in with Discord
          </button>
          <button onClick={close}>Explore as a guest</button>
          <button onClick={() => setTour(1)}>▶ Watch how it works</button>
        </>
      )}
      <small>
        You can browse without an account. Reopen this any time from “Getting started” at the bottom of the page.
      </small>
      <span className="rf-lang">🇺🇸 &nbsp;English</span>
    </dialog>
  )
}
const homeShopOffers = [
  {
    tier: 'gold', label: 'Full-base seller', name: 'Gold Status', price: '$10', period: '/ month',
    details: [['Active listings', '20'], ['Listing duration', '30 days'], ['Format', 'Full bases'], ['Bump', 'Daily']],
    action: 'Explore Gold', href: '/shop/memberships',
  },
  {
    tier: 'silver', label: 'Bundle seller', name: 'Silver Status', price: '$5', period: '/ month',
    details: [['Active listings', '12'], ['Listing duration', '14 days'], ['Format', 'Bundles of up to 6'], ['Bump', 'Weekly']],
    action: 'Explore Silver', href: '/shop/memberships',
  },
  {
    tier: 'founder', label: 'Supporter edition', name: 'RotFounder', price: '$25', period: 'once',
    details: [['Availability', 'Sold out'], ['Edition size', '25 seats'], ['Recognition', 'Founders Wall'], ['Includes', '30 days of Gold']],
    action: 'View Founders Wall', href: '/leaderboard?tab=founders',
  },
]

export default function Landing({ state, go }: PageProps) {
  const [game, setGame] = useState<Game>('stb')
  const [listingChoice, setListingChoice] = useState<Game | null>(() => {
    const previous = history.state?.listingGame
    return previous === 'stb' || previous === 'go-up' ? previous : null
  })
  const listingId = useId()
  const listingTrigger = useRef<HTMLButtonElement>(null)
  const listingFocus = useRef<HTMLButtonElement>(null)
  useEffect(() => { listingFocus.current?.focus() }, [listingChoice])
  function closeListingChoice() {
    setListingChoice(null)
    history.replaceState({ ...history.state, listingGame: null }, '')
    listingTrigger.current?.focus()
  }
  function createListing(game: Game) {
    history.replaceState({ ...history.state, listingGame: game }, '')
    go(createListingPath(game, state.role))
  }
  const [lesson, setLesson] = useState(0),
    [slide, setSlide] = useState(0)
  const lessons = [
    ['Find it', 'Search listings by mutation, traits and income.', '/market/stb'],
    ['Deal it', 'Contact the seller or make an offer.', '/inbox'],
    ['Trade safely', 'Preview a ticket with a community middleman.', '/middleman'],
    ['Share it', 'Save a listing card or copy it to share.', '/market/go-up'],
  ]
  const listed = state.items.filter((i) => i.status === 'listed'),
    spotlight = ['spot-jet', 'spot-toilet', 'spot-hound'].map((id, k) => listed.find((i) => i.id === id) || listed[k]).filter((i) => !!i)
  return (
    <main className="rf-home">
      <section className="rf-advent">
        <span className="peeking">🎅</span>
        <div>
          <strong>25 Days of Giveaways</strong> <b className="day">DAY 1 OF 25</b>
          <p>
            Today’s prize: <b>Day 1: Rainbow Mobytron + 9 more</b>
          </p>
          <div className="days" aria-hidden="true">
            {Array.from({ length: 25 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
          <div className="emblems">❄️　🔥　🎯</div>
        </div>
        <button onClick={() => go('/advent')}>
          <span>🎁</span> Open Day 1<small>Today’s door</small>
        </button>
      </section>
      <section className="rf-hero">
        <div className="rf-hero-brand">
          <span className="elf">🧑‍🎄</span>
          <Wordmark />
          <div className="rf-tagline">THE HUNT STARTS HERE</div>
        </div>
        <div className="spotlight" aria-label="Marketplace spotlight">
          {spotlight.map((item) => (
            <button
              key={item.id}
              onClick={() => go('/listing/' + item.id)}
              aria-label={'View spotlight listing for ' + item.name}
            >
              <span className="spot-image">
                <b>{item.game === 'go-up' ? 'GO UP' : 'STB'}</b>
                <Art art={item} />
              </span>
              <span className="spot-info">
                <small>{item.mutation}</small> ⚡ ❄<strong>{item.name}</strong>
                <em>{formatIncome(item.income)}</em>
                <span>Level {item.level}</span>
                <b>${item.price}</b>
              </span>
            </button>
          ))}
        </div>
      </section>
      <section className="rf-give">
        <div className="give-art">
          <Art art={rainbowMobytron} />
        </div>
        <div className="day-one-summary">
          <small>♛ ROTFINDERS GIVEAWAY · 10 WINNERS</small>
          <h2>Day 1: Rainbow Mobytron + 9 more</h2>
          <p>25 Days of Giveaways</p>
          <DayOnePreview />
        </div>
        <aside>
          <strong>HOW TO ENTER</strong>
          <p>Open the giveaway for entry details.</p>
          {['TRX', 'YGG'].map((c) => (
            <div key={c}>
              <b>{c}</b>
              <button onClick={() => go('/giveaways')}>🎉 Enter</button>
            </div>
          ))}
        </aside>
      </section>
      <div className="rf-supporter">
        <strong>Support RotFinders</strong>
        <button onClick={() => go('/shop')}>Visit RotShop →</button>
      </div>
      <section className="rf-chooser" id="choose-game" data-game={game}>
        <h2>Choose your marketplace</h2>
        <div className="pick-game" role="group" aria-label="Game marketplaces">
          {([
            ['stb', 'STB', 'Steal the Brainrot', { game: 'stb', name: 'Jetzilla', catalogName: 'Jetzilla', art: 8 }],
            ['go-up', 'GO UP', 'GoUp for Brainrots', demoSubjects[5]],
          ] as const).map(([id, badge, title, art]) => (
            <button key={id} data-game={id} aria-pressed={game === id} onClick={() => setGame(id)}>
              <Art art={art} decorative />
              <strong>{badge}</strong>
              <span>{title}</span>
            </button>
          ))}
        </div>
        <div className="pick-actions">
          <button onClick={() => go('/market/' + game)}>
            Explore {game === 'stb' ? 'Steal the Brainrot' : 'Go Up'} ↗
          </button>
          <button onClick={() => go('/middleman')}>♢ Request a Middleman</button>
        </div>
      </section>
      <section className="rf-learn">
        <h2>How RotFinders works</h2>
        <div className="learn-stage">
          <b>{lessons[lesson][0]}</b>
          <div>
            {demoSubjects.slice(0, 5).map((art, i) => (
              <button
                key={art.name}
                onClick={() => go(lessons[lesson][2])}
                aria-label={lessons[lesson][0] + ' · ' + art.name}
              >
                <Art art={art} />
                <small>{art.name}</small>
                <strong>${45 + i * 12}</strong>
              </button>
            ))}
          </div>
        </div>
        <div className="learn-tabs">
          {lessons.map(([t, copy], i) => (
            <button aria-pressed={lesson === i} onClick={() => setLesson(i)} key={t}>
              <b>
                {i + 1}　{t}
              </b>
              <small>{copy}</small>
            </button>
          ))}
        </div>
      </section>
      <section className="home-feature">
        <small>FEATURED</small>
        <h2>Top spots right now</h2>
        <div>
          {Array.from({ length: Math.min(listed.length, 4) }, (_, i) => listed[(slide + i) % listed.length]).map(
            (it) => (
              <button key={it.id} onClick={() => go('/listing/' + it.id)}>
                <Art art={it} />
                <b>{it.name}</b>
                <small>
                  {it.game.toUpperCase()} · ${it.price}
                </small>
              </button>
            ),
          )}
        </div>
        <nav aria-label="Featured listings">
          <button
            aria-label="Previous featured listing"
            onClick={() => setSlide((slide + listed.length - 1) % listed.length)}
          >
            ‹
          </button>
          　
          <button aria-label="Next featured listing" onClick={() => setSlide((slide + 1) % listed.length)}>
            ›
          </button>
        </nav>
      </section>
      <section className="home-shop" aria-labelledby="home-shop-title">
        <small>RotShop</small>
        <h2 id="home-shop-title">Sell faster. Stand out.</h2>
        <p>Compare seller plans, supporter perks and listing upgrades in the demo catalog.</p>
        <div className="shop-offers">
          {homeShopOffers.map(({ tier, label, name, price, period, details, action, href }) => (
            <article key={tier} data-tier={tier}>
              <small>{label}</small>
              <h3>{name}</h3>
              <p className="shop-price"><strong>{price}</strong> {period}</p>
              <dl>
                {details.map(([term, value]) => (
                  <div key={term}><dt>{term}</dt><dd>{value}</dd></div>
                ))}
              </dl>
              <a href={href}>{action}<span aria-hidden="true">→</span></a>
            </article>
          ))}
        </div>
        <nav aria-label="More RotShop offers">
          <a href="/shop/upgrades"><i aria-hidden="true">↑</i><span>Bump packs<small>From $1.50</small></span></a>
          <a href="/shop/featured"><i aria-hidden="true">✦</i><span>Featured spots<small>From $3 / day</small></span></a>
          <a href="/shop/supporters"><i aria-hidden="true">ϟ</i><span>RotBooster<small>$5 / month</small></span></a>
        </nav>
        <a className="shop-gifts" href="/shop/memberships">
          <img src="/art/twemoji-gift.png" alt="" width="24" height="24" />
          <span>Preview membership gifts</span>
          <span aria-hidden="true">→</span>
        </a>
      </section>
      <section className="home-community">
        <small>JOIN THE COMMUNITY</small>
        <h2>Our Trusted Discords</h2>
        <div>
          {communityServers.map(({name, description, invite}) => (
            <article key={name}>
              <strong aria-hidden="true">{name}</strong>
              <h3>{name}</h3>
              <p>{description}</p>
              <a href={invite} target="_blank" rel="noopener noreferrer">Join {name} Discord ↗</a>
            </article>
          ))}
        </div>
      </section>
      <section className="rf-chooser home-sell" onKeyDown={(event) => {
        if (event.key === 'Escape' && listingChoice) {
          event.preventDefault()
          closeListingChoice()
        }
      }}>
        <h2>Have something to sell?</h2>
        <p>List a Brainrot, a bundle, or an entire Full Base.</p>
        <button ref={listingTrigger} aria-controls={listingId} aria-expanded={!!listingChoice}
          onClick={() => listingChoice ? closeListingChoice() : setListingChoice('stb')}>＋ Create a Listing</button>
        <div id={listingId} className="home-sell-choice" role="group" aria-labelledby={listingId + '-prompt'} hidden={!listingChoice}>
          <p id={listingId + '-prompt'}>Which game are you listing for?</p>
          <div>
            <button ref={listingChoice === 'stb' ? listingFocus : undefined} onClick={() => createListing('stb')}>Steal the Brainrot →</button>
            <button ref={listingChoice === 'go-up' ? listingFocus : undefined} onClick={() => createListing('go-up')}>Go Up →</button>
          </div>
        </div>
      </section>
    </main>
  )
}
