type Article = {
  title: string
  intro: string
  sections: [heading: string, text: string][]
  link: [label: string, path: string]
}

const articles: Record<string, Article> = {
  '/patch-notes': {
    title: 'Patch notes',
    intro: 'Selected releases visible in the December 1 reference snapshot.',
    sections: [
      ['v1.8.384 · Snowballs and leaderboards', 'Browse the local leaderboard by category.'],
      ['v1.8.355 · 25 Days of Giveaways', 'Open the December calendar to view the first day and inspect upcoming doors.'],
    ],
    link: ['Open the calendar', '/advent'],
  },
  '/terms': {
    title: 'Terms of Service',
    intro: 'How trading works in this local recreation.',
    sections: [
      ['Trading between members', 'The buyer and seller are fictional accounts on this device. Publishing and recording a sale update the shared local marketplace.'],
      ['Memberships and paid upgrades', 'Membership & Perks offers a Gold preview for each demo identity. You can return to Free at any time.'],
      ['Sold comps and market data', 'Comparisons use seeded sales and records entered through the local seller dashboard.'],
    ],
    link: ['Browse sold comps', '/sold/stb'],
  },
  '/privacy': {
    title: 'Privacy Policy',
    intro: 'Where the demo keeps your information.',
    sections: [
      ['Account and messages', 'The app stores the chosen identity, messages, wishlist and inventory in this browser. Anyone using the same browser profile can switch demo identities.'],
      ['Photos', 'Choosing a photo prepares a smaller preview on this device. Saved previews stay with the local item.'],
      ['Clear your data', 'My Account lets you reset both identities, clear their local changes and restore the sample market.'],
    ],
    link: ['Open My Account', '/account'],
  },
  '/refund-policy': {
    title: 'Refund & Cancellation Policy',
    intro: 'Purchases and membership previews in the demo.',
    sections: [
      ['Memberships', 'Opening a plan or previewing Gold has no charge. To end the preview, choose Return to Free in Membership & Perks.'],
      ['Recorded sales', 'A sale record changes the inventory and comparison history on this device. The account reset restores the sample data.'],
    ],
    link: ['Open Membership & Perks', '/dashboard/membership'],
  },
  '/community-guidelines': {
    title: 'Community Guidelines',
    intro: 'Practice the trading and support tools with fictional details.',
    sections: [
      ['Trading', 'Use a distinctive item name and describe its mutation, traits and level so the other demo identity can find it.'],
      ['Reports and appeals', 'The Support section provides separate local ticket and appeal forms. Each identity can review its own requests.'],
    ],
    link: ['Open Support', '/dashboard/support'],
  },
  '/middleman-standards': {
    title: 'Middleman Standards & Tipping Policy',
    intro: 'Preview how a middleman request is organized in the local ticket builder.',
    sections: [
      ['Before you request a middleman', 'Choose the game and server, then enter a fictional trading partner and inventory details.'],
      ['During the trade', 'Review the items and proposed price in the ticket summary. The preview stays on this device.'],
      ['Tipping', 'The demo does not collect tips or transfer funds.'],
    ],
    link: ['Open middleman ticket builder', '/middleman'],
  },
}

export const informationLinks = Object.entries(articles).map(([path, article]) => [article.title, path])

export function informationPage(path: string) {
  const article = Object.hasOwn(articles, path) ? articles[path] : undefined
  if (!article) return null
  return <main className="pub pub-article">
    <a href="/">← Back to RotFinders</a>
    <h1>{article.title}</h1>
    <p>{article.intro}</p>
    {article.sections.map(([heading, text]) => <section key={heading}>
      <h2>{heading}</h2><p>{text}</p>
    </section>)}
    <a href={article.link[1]}>{article.link[0]} →</a>
  </main>
}
