# Marketplace UX release

This release ships five independently reviewable changes. The production branch is `main` and Vercel builds its pushes for [stb-market.vercel.app](https://stb-market.vercel.app/).

## Feature commits

- [x] Offer a snowfall toggle that remembers its setting and respects reduced motion.
- [x] Let visitors preview both marketplaces and enter the selected game.
- [x] Show RotShop plan limits, prices and destinations on the home page.
- [x] Show active filters and switch between Buy Now and Auctions in Discover.
- [x] Display the matching original game artwork throughout the catalog and giveaways.

## Verification

- The production build passed. The theme replay covers the snow setting, reload and reduced motion.
- The production build passed. The public replay selected Go Up from the home chooser.
- The production build passed. The desktop and mobile layout review covered the plan cards and gift link.
- The production build passed. The market replay covered filtering at desktop and mobile widths.
- Chrome matched 202 Steal the Brainrot and 161 Go Up picker entries to their original images in the cached build. The local test suite covers saved artwork identity and migration.

A build with the Vercel artwork setting loaded original images from RotFinders, downloaded a WebP through the listing dialog, and used local fallback images when the original host was unreachable.

After pushing the series, check the production deployment against the pushed Git SHA, open both game routes, and inspect the loaded images. A later fix can be delivered as a new commit on the same branch.
