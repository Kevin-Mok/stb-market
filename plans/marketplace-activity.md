# Marketplace activity and profile artwork

The release expands the two demo markets, public sales history and member directory, and matches the reference site's winter decoration and profile picture treatment. Each feature ships as a separate commit. GitHub pushes to `main` update production.

## Starting point

The opening build had 303 active Steal the Brainrot listings, 18 Go Up listings, 32 recorded sales and five directory entries. The supplied winter reference shows fine branched crystals among soft dots of unequal sizes.

## Acceptance checks

- Reproduce the screenshot's particle mix and the source animation in real Chrome at desktop and mobile widths. Check the toggle, reload and reduced motion.
- Show consistent profile artwork with a legible fallback wherever the same fictional trader appears.
- Browse, search and page through 5,000 distinct fictional members. Keep personal profile visibility and display-name preferences intact.
- Give both markets varied active listings from the demo community. Preserve existing listings, user edits and browser storage capacity.
- Make past sales, prices and timestamps browsable in both games and on the demo seller's history page. Keep charts, filters and real user-entered sales consistent with those records.
- Serve the same game and portrait artwork as square 1080-pixel WebPs. Check the served bytes, transparency, source identity and listing downloads.
- Check the pushed SHA on Vercel, then exercise the real production routes. Refresh must retain saved changes.

## Feature milestones

- Snowfall. The original 784 × 1214 reference crop showed 30 visible shapes and a largest flake 27 pixels wide. The revised frame measured 28 shapes with the same maximum width. Chrome verified motion, toggle persistence and reduced motion at 1440 and 390 pixels.

- Profile artwork. Stable fictional member IDs select original RotFinders catalog mascots. Real Chrome loaded the originals in the directory, listing and account surfaces at 1440 and 390 pixels and retained the initial fallback when artwork was unavailable.

- Member directory. All 5,000 handles are unique. Search and tag filters work across the full roster, and pagination limits the number of portraits rendered. Desktop and mobile checks cover avatar loading, the directory, and weekly and all-time rankings.

- Active markets. The two boards contain 3,903 STB and 2,418 Go Up listings. The market replay passed 154 checks. Compact saves preserve edits and deletions, and an older saved collection opens the newly added market at its current date.

- Listing views. Like the reference, the detail shows a total and a daily count below the artwork. Actual local opens drive both. Chrome verified reloads, simultaneous tabs and per-listing isolation at 1440 and 390 pixels; the unit check covers a new calendar day.

- Sales history. All 5,000 simulated traders appear in 8,432 sales across the two games. The public pages support bounded paging, bundle details and a 14-day chart; private history keeps date filters and export. The responsive replay checked 1440 and 390 pixels, and weekly ranks exclude out-of-range dates.

- HD WebP artwork. The 494 public derivatives retain the source paths and square composition. Each file is 1080 × 1080. The separate generation step checks the original source hash and output dimensions before replacing a file.

- Full-size listing artwork. The illustration uses the entire available detail frame. Selecting it opens the displayed artwork in a new tab, including when a fallback image has loaded. Check keyboard focus, mobile tap targets and switching to an uploaded listing photo.

- Artwork clarity. Plain enlargement preserved pixelated edges in the first 1080-pixel release. The source catalog contains 190 doubled and 158 tripled pixel grids. Recover those grids before restoration, preserve broad shading, compare close-ups of faces and diagonals at 100%, and verify both the local files and the Vercel responses. The 494 restored files total 30,262,652 bytes. Median silhouette overlap with the sources was 99.2%. Twelve predominantly translucent images retained source opacity within one 8-bit step. Nine repeated builds matched byte for byte.
