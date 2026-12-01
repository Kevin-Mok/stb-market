import { useState, useRef, useEffect } from 'react'
import { Brand, Wordmark } from './Brand'
import { formatIncome } from './income'
import { Art, artUrl } from './art'
import type { Game, PageProps } from './store'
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
            <Art art={n} />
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
export default function Landing({ state, go }: PageProps) {
  const [game, setGame] = useState<Game>('stb')
  const [lesson, setLesson] = useState(0),
    [slide, setSlide] = useState(0)
  const lessons = [
    ['Find it', 'Search listings by mutation, traits and income.', '/market/stb'],
    ['Deal it', 'Contact the seller or make an offer.', '/inbox'],
    ['Trade safely', 'Preview a ticket with a community middleman.', '/middleman'],
    ['Share it', 'Open the listing card and save its illustration.', '/market/go-up'],
  ]
  const listed = state.items.filter((i) => i.status === 'listed'),
    spotlight = [8, 9, 10].map((n, k) => listed.find((i) => i.art === n) || listed[k]).filter((i) => !!i)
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
                <Art art={item.art} mutation={item.mutation} />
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
          <Art art={1} mutation="Rainbow" />
        </div>
        <div>
          <small>♛ ROTFINDERS GIVEAWAY · 10 WINNERS</small>
          <h2>Day 1: Rainbow Mobytron + 9 more</h2>
          <p>25 Days of Giveaways</p>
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
            ['stb', 'STB', 'Steal the Brainrot', 8],
            ['go-up', 'GO UP', 'GoUp for Brainrots', 5],
          ] as const).map(([id, badge, title, art]) => (
            <button key={id} data-game={id} aria-pressed={game === id} onClick={() => setGame(id)}>
              <img src={artUrl(art)} width="640" height="480" alt="" />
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
            {[0, 1, 2, 3, 4].map((art, i) => (
              <button
                key={art}
                onClick={() => go(lessons[lesson][2])}
                aria-label={lessons[lesson][0] + ' · ' + state.items.find((it) => it.art === art)?.name}
              >
                <Art art={art} />
                <small>{state.items.find((it) => it.art === art)?.name}</small>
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
                <Art art={it.art} mutation={it.mutation} />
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
      <section className="home-shop">
        <small>ROTSHOP</small>
        <h2>Sell faster. Stand out.</h2>
        <div>
          {['Gold Status', 'Silver Status', 'RotFounder'].map((t, i) => (
            <article key={t}>
              <small>{['MOST POPULAR', 'STARTER', 'LIMITED'][i]}</small>
              <h3>{t}</h3>
              <b>${[10, 5, 25][i]}</b>
              <p>
                {
                  [
                    'Listing slots, featured placements and extra perks.',
                    'Access more filters, sales insights and seller tools.',
                    'Support the marketplace and join the supporter wall.',
                  ][i]
                }
              </p>
              <button onClick={() => go(i === 2 ? '/shop/supporters' : '/shop/memberships')}>
                {['Go Gold', 'Choose Silver', 'View the Wall'][i]}
              </button>
            </article>
          ))}
        </div>
        <a href="/shop/upgrades">Bumps and listing upgrades →</a>
      </section>
      <section className="home-community">
        <small>JOIN THE COMMUNITY</small>
        <h2>Our Trusted Discords</h2>
        <div>
          {['TRX', 'YGG'].map((n, i) => (
            <article key={n}>
              <strong>{n}</strong>
              <h3>{n}</h3>
              <p>{i ? 'Trading, middleman services and base painting.' : 'Safe trading and community support.'}</p>
              <a href="/communities">Explore community ↗</a>
            </article>
          ))}
        </div>
      </section>
      <section className="rf-chooser">
        <h2>Have something to sell?</h2>
        <p>List a Brainrot, a bundle, or an entire Full Base.</p>
        <button onClick={() => go('/dashboard/listings')}>＋ Create a Listing</button>
      </section>
    </main>
  )
}
