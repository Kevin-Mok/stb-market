# Marketplace interactions

This release follows how a visitor moves from a Brainrot listing to its seller, price history or share card. It also restores the seasonal prize list and the reactions visible on featured listings. Each working feature ships separately on the production branch.

## Reference and acceptance

- Open a seller from the member directory, an ordinary listing card or a listing detail. Follow the seller, browse their active stock and open a completed sale. Use the existing fictional community and 1080-pixel game portraits.
- Open a listing’s Discord card and switch between the 1080 × 1350 single post and 1080 × 1080 collage. Save the composed image and keep the standalone illustration available.
- For a single sold comp, calculate the median of the matching active asking prices. For a bundle or full base, show the group total and its contents without pricing it as an individual item.
- Show the first four Day 1 prizes on the home page. Open the calendar, expand the remaining prizes and return. Future doors retain their locked response.
- Surface Fire and Skull reactions on occupied featured cards. Let a guest dismiss the sign-in prompt or choose a demo account. Keep signed-in reactions isolated by fictional account and listing.
- Verify the primary controls by keyboard and touch, check the published commit on Vercel, and exercise the production routes in Chrome.

## Release evidence

- Seller profiles now open from directory rows, market cards and listing details. The desktop and mobile Chrome replays covered keyboard focus, return navigation and original 1080px portraits. The production build and ten unit suites passed.

- Sold Comps separates verified sale, user report and asking-price medians and ranges. Bundles show their roster and full price. The STB bundle was observed publicly. Go Up groups and full bases follow the same convention in the fictional demo. Both games passed desktop and mobile sales replays, the build and eleven unit suites.

- Discord listing cards export a tall 1080 × 1350 image or a square 1080 × 1080 image. The square places the lead photo beside the listing details. Desktop and phone Chrome verified both PNG downloads, first-photo selection, clipboard content and Escape focus. The original illustration remains downloadable as WebP.

- Day 1 previews four prizes and expands to ten. Nine additional original game and perk WebPs reproduced byte for byte at 1080 × 1080. The catalog now contains 503 WebPs. Keyboard and touch Chrome replays verified the artwork, roster and locked door at both widths.

- Featured listings have Fire and Skull buttons with account-specific, switchable votes. The Flames & Skulls leaderboard reflects votes by seller and period. Production-build Chrome covered both widths, guest dismissal, sign-in, separate accounts, persistence and keyboard focus. All twelve test files passed.

- Sold comps now link to the recorded seller. The original STB and Go Up dialogs exposed View profile on phone and desktop. The local build and both games passed the sales replay, including the return to the exact comp.

- Listings with uploads show the first photo, thumbnails, a position counter and wrapping arrows. Enter or tap opens a larger viewer with keyboard navigation. A distinct catalog control opens the original WebP. Chrome covered zero, one and two photos, downloads, focus return and both screen sizes.

- The home Create a Listing action asks which game to list for. The chosen game survives account selection into inventory. The original mobile navigation shortcut enters STB directly. Chrome verified keyboard cancellation, focus restoration, both games and 1080px picker art.

- Christmas Cannelloni Dragoni, Aqua Marionarch and Gothic Sunculus Ferris use their matching restored prize variants throughout normal catalog views and share cards. Each previously selected its base image. All three mappings and their base fallbacks now pass the catalog regression.

## Five-minute reference sprint

Compare the home page, community directory, search and Discover controls with the public RotFinders interface. Ship each verified interaction independently.

- Home and directory cards open the two community invitations published by RotFinders. Chrome checked both exact destinations at 1440px and 390px; the build and 13 test files passed.

- Discover provides Request a Middleman on both game markets. Guest listing creation returns to My Listings after sign-in. Desktop keyboard and phone touch replays covered both flows.

- Market autocomplete exposes matches, keyboard selection, a clear action and per-game counts. Desktop STB and mobile Go Up Chrome replays covered Enter, Escape, arrow navigation and focus restoration.

- Both game markets now show six shortcuts matching the visible reference. Search focuses the current market input, and Sold Comps and listing creation retain the game. Chrome checked STB desktop and Go Up mobile.

- Escape dismisses market search suggestions while retaining the typed query. Verified in Chrome on desktop STB and phone Go Up.

- Sold Comps now exposes a named native search field. Chrome verified that Escape clears its value and retains focus at both widths.
