# STB Market

STB Market lets buyers and sellers try a complete Brainrot trade on one device. Browse either game, list an item, message its seller, and record the sale using two demo accounts.
The GitHub-linked deployment lets you try the same workflow on the [live marketplace](https://stb-market.vercel.app/). Listings and messages stay in the browser profile that created them.

## Tech Stack

React and TypeScript share the same item and sale types across the marketplace, inventory and price history. Browser storage keeps demo transactions on-device. Vite builds a static site that Vercel deploys on pushes to `main`. Keep each UX feature and its checks in one commit so the release history shows what changed.

## Install and run

Use Node 22.12 or newer and npm in this directory. Install the pinned dependencies once. The local Chrome browser is required only for browser replays.

npm ci

npm run dev

Open the local address Vite prints, normally http://127.0.0.1:5173. An occupied port makes Vite print the next available address. Use the same host, port and browser profile across visits to keep the same demo state.

## Character artwork

The local checkout holds the RotFinders character renders in `public/catalog-art/`. Each inventory picker entry uses the image for that character in the selected game. A captured mutation uses its own render when available. Other mutations display the character’s base image. Mundialo Campiono uses its Football render.

The cache contains 494 distinct images and a `manifest.json` receipt with the source paths, dimensions and file hashes. Game artwork belongs to its respective owners. Git and Vercel uploads exclude this private reference cache. A local production build includes the cache for offline use. To restore it in another local checkout, copy the complete `public/catalog-art/` directory and restart Vite. The Vercel build loads the original character images directly from RotFinders. Unavailable images fall back to the bundled illustration for that character or a labeled placeholder. A source-only local checkout uses the bundled illustrations without contacting RotFinders. [RotFinders terms, section 14](https://www.rotfinders.com/terms/)

With the local dev server running, set `DEMO_URL` to its address and run `npm run check:catalog-art` to check all 363 rendered picker images in Chrome with external requests blocked.

## Demo marketplace activity

The two games open with 5,000 fictional members, 6,321 active listings and 8,432 recorded sales. The browser creates a dated snapshot on first use. Its compact save keeps the snapshot date and local changes, so saved listings, nicknames and recorded deals survive a refresh. Resetting local data starts a fresh sample market.

Visit [Members](https://stb-market.vercel.app/members) to find a trader, or open [STB Sold Comps](https://stb-market.vercel.app/sold/stb) and [Go Up Sold Comps](https://stb-market.vercel.app/sold/go-up) to compare prices. Open a comp to see related sales, the contents of a bundle or base, and current asking prices. The demo seller’s Sold History includes date filters and an export in the Gold preview.

Member portraits use original game illustrations and stable fictional handles. Listing details count opens on the current device. The demo keeps these counts and marketplace activity local to the browser.

## Usage · Complete a trade

1. From Welcome choose **Sign in with Discord** to open the local session chooser. You can also reach **My Account** from the footer. Select **Continue as demo seller**.
2. Open **My Inventory → + Add Item**. Pick a game and a brainrot, choose its mutation and traits, enter a level, skip Photos or choose up to eight local images, then give the item a distinctive name. Save it. On its inventory card, select **Publish**, enter a price and choose **Publish listing**.
3. Switch to the demo buyer using the account menu or footer. Search the same game for the distinctive name. Alternatively open **Wishlist → My Wishlist**, enter the name under the same game, and open **Matches**.
4. Open the listing, choose **Message**, enter a message and send. Switch back to the demo seller, open **Inbox** and select the conversation.
5. Open the item's card in **My Inventory**, select **Record sale**, enter a price and confirm. Find the item in **Sold History**. The active listing leaves buyer search and wishlist matches.

To inspect the paid-feature simulation, open **Membership & Perks → Preview Gold locally**. This enables income, level and trait filters in Sold Comps, a sale price chart, CSV export, and a storefront preview for the selected identity. **Return to Free** restores the free-tier gates.

The guest welcome, buyer, and seller share the same public fixture market on this origin. The dashboard, saved items, wishlist, follows and inbox use the selected identity. State survives a refresh. The sessions model marketplace behavior on one device. No real sign-in, message, purchase or payment occurs.

## Reset

Open **My Account → Reset local data → Confirm reset**. The welcome screen reopens with the original seeded market. Reset applies to both identities on this browser origin. Clearing browser storage also removes local changes. The footer’s Light and Dark controls save the appearance preference separately for the guest, buyer and seller. Reduced motion follows the browser or operating-system setting.

## Review and verification

- Use the home page marketplace chooser to preview both games. In a market, choose **Buy Now** or **Auctions**, and remove individual filters directly from the applied filters row. On phones, the Filters button shows how many filters are applied.
- Use **Seasonal snow** in the lower-left corner to turn the snowfall on or off. Small soft dots and six-armed crystals drift sideways as they fall. The preference survives refresh. With reduced motion enabled, the snow stays still.
- RotShop on the home page compares the demo seller plans and links to the existing previews. The snow control icon and gift PNG are Twemoji graphics used under CC BY 4.0. See the [artwork credits](public/art/credits.txt) for sources and display changes.
The following reference documents and captures are available in the research checkout.

- [Coverage and discovery queue](docs/coverage.md) links source evidence, routes, replay outcomes and remaining work.
- [Visual comparison](docs/reference/compare.html) includes 16 desktop/mobile pairs, side-by-side and overlay controls. Open it from the project, or at /docs/reference/compare.html on the dev server.
- [Private layout comparison](docs/reference/private-compare.html) contains six pairs of sanitized source wireframes and local fixture screenshots for Overview, My Inventory and the intake wizard.
- [Reference measurements and source ledger](docs/reference/README.md), [market behavior](docs/market.md), [seller behavior](docs/seller.md), [secondary dashboard panels](docs/seller-secondary.md), [ancillary public pages](docs/public.md), and [asset manifest](docs/assets.md) provide supporting detail.
- [Manual smoke procedures](docs/smoke-tests.md) cover navigation, keyboard controls, and the two-account trade.
- [Implementation plan](plans/rotfinders.md) records verification and handoff.

## Command Reference

Run type checking and bundle production files, test the store/market/seller logic, then run the isolated production replay. The replay starts its own preview server and blocks all external requests.

npm run build

npm test

npm run smoke

With the dev server running, these additional Chrome replays exercise market controls, responsive thresholds and seller sections. Set DEMO_URL to the printed local origin if Vite selected a different port.

node scripts/market-replay.mjs

node scripts/seller-replay.mjs

node scripts/public-replay.mjs

node scripts/session-replay.mjs

node scripts/comp-filter-replay.mjs

node --experimental-strip-types scripts/sales-depth-replay.mjs

node scripts/theme-replay.mjs

After a production push, run the following check to open the live public routes in Chrome and verify original artwork on both markets and the giveaway.

node scripts/check-deployed-art.mjs

The seller replay writes local fixture screenshots and measurements under docs/reference/private-local. All browser tests use disposable sessions. The generated dist directory contains the app and its runtime assets. Research screenshots stay in docs.
