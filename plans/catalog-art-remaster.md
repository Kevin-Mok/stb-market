# Remaster the marketplace artwork

Make the characters read clearly on large listing cards. Redraw the two featured characters and the other game's Strawberry Elephant, reconstruct the rest of the catalog, then inspect the assets in Chrome at desktop and phone sizes.

## Scope and decisions

- Keep the existing game-specific URLs, transparent backgrounds, square 1080-pixel WebPs, mutations and download behavior. The user allows artistic reinterpretation. Uploaded photos belong to the seller and are outside this asset library.
- The initial working tree contained edits to the sales replay, Sold Comps and market stylesheet. Other sessions are updating gallery and listing flows. Preserve their work and limit this task to artwork, its rendering and its documentation.
- The reference screenshot and a 600-pixel rendering of the prior STB elephant reproduce the complaint. The silhouette has irregular dark fringes, and the eyes and seeds merge into the face. The original is already 1080 pixels wide. Incident-memory lookup for “soft pixelated catalog art” found `catalog-upscale-source-grid`. Its guidance to compare actual edges at fixed display size applies. The earlier restoration already recovered the source grid.

## Implementation and verification

- [x] Inspect the catalog, legacy drawings and seasonal icons. The 503 catalog WebPs include nine supplemental giveaway assets. The three seasonal PNGs already exceed their maximum display density at 3×.
- [x] Redraw the STB elephant, STB shark and Go Up elephant using their own references. Keep a release master for each so ordinary regeneration can reproduce the artwork.
- [x] Render the 15 fallback illustrations from their drawing code at 1440 × 1080. Verify transparency and comparable framing.
- [x] Keep the snowfall visible in market gutters and clear of the characters. Compare paint order in Chrome at 390 and 1280 pixels.
- [x] Reconstruct and inspect the other 500 WebPs. Verify that every output decodes and that its alpha and source identity survive. Refresh the nine giveaway output hashes.
- [x] Run `npm test`, `npm run build`, the picker replay, and the served-art and download check. Compare the featured card with the prior artwork at the same size in Chrome.

## Review notes

The three redesigned characters have inferred geometry and lighting. Art direction can be revised by replacing the corresponding master and bundled WebP together. For batch assets the earlier generator and derivatives form a matched rollback point in Git. Manual review should include tiny mutation sources, transparent glows, and diagonals in a large card as well as the inventory picker.

## Observed checks

- Chrome rendered the featured STB elephant at viewport widths of 390 and 1440 pixels. In both cases the document fit the viewport. Intercepting the same card's image request with the previous Git blob gives a fixed-scale [before-and-after comparison](featured-elephant-comparison.webp).
- At card scale, Cupcake Koala's wrapper and eyes have clearer boundaries, and the Pumpkin trait has a continuous mouth outline. Their silhouettes at 50% opacity overlapped the previous versions by 99.84% and 99.59%, respectively.
- Every one of the 503 WebPs decoded at 1080 × 1080. The 500 restored silhouettes overlapped their previous versions by 99.74% at the median and 98.59% at the minimum. Twelve translucent effects preserved their exact alpha channels. Seven sample rebuilds from original sources reproduced their release bytes. The 15 fallback images decoded at 1440 × 1080.
- `node tests/art-release.test.mjs` failed as intended on the old Christmas giveaway output hash, then passed both checks after updating the nine hashes. `npm test` passed all 13 test files. `npm run build` passed. The production bundle contains the same bytes for all 521 PNG and WebP assets as the source tree.
- On the local server, `npm run check:catalog-art` decoded all 363 picker entries offline and `node scripts/check-deployed-art.mjs` verified both games, sold comps, portraits, prizes and a listing download; both exited 0. These results cover local delivery.
- `npm run smoke` exited 0 against the production bundle in isolated Chrome at 1440 and 390 pixels. Both viewports passed the seller, gallery, wishlist, trading, reset and offline asset checks.

## Release milestone

The release commit groups the remastered catalog, fallback renders, source masters, generator, tests and comparison. The staged privacy scan flagged a compressed byte sequence in the Go Up rainbow Demon Ship. The WebP contained only image and opacity chunks. Regenerated that variant with the existing lossless option. The publication checks are the staged privacy gate and the production artwork replay after push.
