import { Art } from './art'
import { formatIncome } from './income'
import { createListingPath } from './seller-actions'
import type { Game, State } from './store'
import './market-capabilities.css'

export function MarketCapabilities({ game, state }: { game: Game; state: State }) {
  const sample = state.items.find(item => item.game === game && item.status === 'listed')
  const sold = state.items.find(item => item.game === game && item.status === 'sold')
  const sale = sold && state.sales.find(sale => sale.itemId === sold.id)
  const watched = state.wishes[state.role]?.length ?? 0
  const features = [
    { title: 'Find the right Brainrot', copy: 'Search by name, mutation, traits, level, income or price.', action: 'Search listings', href: '/market/' + game,
      preview: sample && <><Art art={sample} decorative /><span>{sample.mutation}</span><b>{formatIncome(sample.income)}</b></> },
    { title: 'Check what it’s worth', copy: 'Compare reported and verified sales before you trade.', action: 'Open Sold Comps', href: '/sold/' + game,
      preview: sale ? <><span>{sale.verified ? 'Verified sale' : 'Reported sale'}</span><b>${sale.price}</b></> : <span>Sale prices</span> },
    { title: 'Get alerts for your wishlist', copy: 'Save the Brainrots you want and check your matching listings.', action: 'Open Wishlist', href: '/wishlist/my-wishlist',
      preview: <><i>♡</i><span>{watched ? watched + ' on your wishlist' : 'Wishlist matches'}</span></> },
    { title: 'Message the seller', copy: 'Open your Inbox to continue a conversation about a listing.', action: 'Open Inbox', href: '/inbox',
      preview: <span className="home-cap-bubble">Still available?</span> },
    { title: 'List yours in a minute', copy: 'Pick your Brainrot, add it to inventory and set a listing price.', action: 'Create a listing', href: createListingPath(game, state.role),
      preview: sample && <><Art art={sample} decorative /><span>LVL {sample.level}</span><b>＋ List</b></> },
    { title: 'Trade safely', copy: 'Request a TRX or YGG middleman for your trade.', action: 'Request a middleman', href: '/middleman',
      preview: <><span>Middleman</span><b>TRX</b><b>YGG</b></> },
  ]
  return (
  <section className="home-capabilities" aria-labelledby="home-features-title">
    <h2 id="home-features-title">Everything in one place</h2>
    <p>Find a Brainrot, check what it’s worth, talk to the seller and trade safely, all on RotFinders.</p>
    <div className="home-cap-grid">
      {features.map(({ title, copy, action, href, preview }) => (
        <article key={title}>
          <div className="home-cap-preview" aria-hidden="true">{preview}</div>
          <h3>{title}</h3>
          <p>{copy}</p>
          {action === 'Search listings'
            ? <button onClick={() => document.querySelector<HTMLInputElement>('[aria-label="Marketplace search"]')?.focus()}>{action}<span aria-hidden="true"> →</span></button>
            : <a href={href}>{action}<span aria-hidden="true"> →</span></a>}
        </article>
      ))}
    </div>
  </section>
  )
}
