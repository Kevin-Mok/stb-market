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

## Share a listing

Open a listing and choose **Discord Listing Card**. **Single post** exports a 1080 × 1350 PNG. **Collage** exports a square 1080 × 1080 PNG with the artwork beside the listing details for a multi-image post. Both formats use the listing’s first photo when one is available, otherwise its catalog illustration. Save the image, copy it to the clipboard, or copy the direct listing link. **Share…** opens the device share sheet when available and otherwise copies the link. **Save item illustration** downloads the character art on its own.

## Character artwork

Marketplace cards, fictional trader portraits, the inventory picker, and image downloads use 1080 × 1080 WebPs in `public/art/hd/`. The original catalog contains 494 files. Nine additional Day 1 prize images bring the HD library to 503. The files preserve square framing and transparency. Known mutations have dedicated renders. Other mutations use the character’s base image, and Mundialo Campiono uses its Football render.

Listings with uploaded photos open on their first photo. Select a thumbnail or use the arrows to browse, then tap the photo or press Enter to enlarge it. In the viewer, Left and Right move between photos and Escape returns to the listing. Choose **Catalog** to view the character illustration and open its full-size file in a new tab.

Both versions of Strawberry Elephant and the STB Tralalero Tralala have new transparent 3D-style illustrations. Each was redrawn from its own game's reference. Their release masters live in `scripts/art-masters/`. The other 500 WebPs use two stages of Real-ESRGAN restoration. The first recovers the underlying pixel grid and shading. The second cleans up painted edges and silhouettes while retaining the soft opacity of ghosts and glows. Small facial details are approximate. The 15 fallback PNG illustrations are rendered from their original drawing code at 1440 × 1080. Game artwork belongs to its respective owners. [Artwork credits](public/art/credits.txt) · [RotFinders terms](https://www.rotfinders.com/terms/)

To regenerate the files on Linux, install Node 22.12+, ImageMagick with WebP support, and a Vulkan-capable GPU. Extract the Ubuntu `realesrgan-ncnn-vulkan-20220424-ubuntu.zip` from the official April 24, 2022 release. Give its executable permission to run. With the original catalog cache and `manifest.json` in `public/catalog-art`, pass the extracted directory to the command below. The generator checks hashes for the source art, executable and model before running. [Real-ESRGAN release](https://github.com/xinntao/Real-ESRGAN/releases) · [Artwork credits](public/art/credits.txt)

node scripts/upscale-catalog-art.mjs public/catalog-art /path/to/realesrgan-ncnn-vulkan

The home giveaway previews four prizes. Select **+6 more** to open Day 1, then **+ 9 more prizes** to see the full roster. Future doors show their opening date. This local preview accepts no entries.

The prize restore command verifies each source against its [recorded SHA-256 hash](scripts/giveaway-art-sources.json) and runs the same upscaler. Rainbow Mobytron is already in the original catalog.

node scripts/restore-giveaway-art.mjs /path/to/realesrgan-ncnn-vulkan

Run `npm run check:catalog-art` against a running local server using `DEMO_URL`. Run `node scripts/check-deployed-art.mjs` to compare representative live files and a listing download with this checkout. To inspect visual quality, open Coccoblade and Cupcake Koala at full size. Compare the diagonal collar, eye and transparent outlines at the same zoom level.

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
