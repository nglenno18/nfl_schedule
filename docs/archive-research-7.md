# Batch 7 • Historical stadium images and team marks

December 29, 2026. [Checkpoint](superpowers/plans/2026-12-29-archive-7.md) · [Prior batch](archive-research-6.md) · [Recomputed coverage](verified-coverage.json)

The schedule archive contains 16,492 APFA/NFL games from 1920 through 2022. The identity catalog extends through 2026. No game, franchise, venue, coordinate, discrepancy notice or access rule changed.

| Measure | Before | After |
| --- | ---: | ---: |
| Game cards with at least one eligible image | 650 | 1,188 |
| Regular-season cards with an image | 634 | 1,146 |
| 1920s cards with an image, out of 766 | 1 | 149 |
| Games with a photo of that particular event | 8 | 59 |
| Cards with a photo, postcard or venue context | 650 | 1,161 |
| Dated team designs selected by the app | 27 | 48 |
| Team-seasons with a dated design through 2026 | 436 | 798 |
| Participant appearances with a dated mark through 2022 | 6,732 | 11,892 |

## What the numbers mean

- The [image register](../data/history/period-photos.json) adds 133 files across 37 facilities. There are 51 event photos, 54 other photos or postcards, 27 program covers and one illustration. Eight covers share a game with a stadium view. Eight games can show the proposed Cubs Park expansion, explicitly labeled as a drawing. Each card counts once in the union. The venue image totals exclude drawings and programs.
- The 1920s gained 50 files, including 39 specific game photos. The [1925 Canton–Frankford kick](https://commons.wikimedia.org/wiki/File:Tex_Hamer_of_Frankford_kicks_the_ball_vs._Canton,_Oct._10,_1925.jpg) and [Frankford aerial](https://commons.wikimedia.org/wiki/File:Frankford_Stadium.jpg) can be viewed together. The latter is dated only to the 1920s. Its display begins with Frankford’s first NFL season. The [Cycledrome picture](https://commons.wikimedia.org/wiki/File:Football_game_at_Providence_Cycledrome_1928.jpg) has a November 26 file date, insufficient to identify the November 25 game. The [1927 program](https://commons.wikimedia.org/wiki/File:Providence_Steam_Roller_program.jpg) belongs only to Dayton at Providence.
- The [portrait supplement](period-media-supplement.json) adds seven team references. The 1920, 1921 and 1925 Chicago Cardinals, 1921 Columbus Panhandles, 1922 Canton Bulldogs, 1923 Rock Island Independents and 1924 Bears have source links. These links are excluded from the image count. The original 46 program references remain available, including items without sufficient evidence for an embedded cover.
- The [new marks](historical-marks-7.json) add 22 distinct designs across 18 franchises, including 11 primary designs. The Oilers derrick spans Houston and Tennessee with separate date windows. It replaces the Houston wordmark in the active selection. Chicago’s helmet mark from 2002 and Minnesota’s alternate from 1998 shorten two previous wordmark windows. The [previous evidence](historical-marks-6.json) remains intact. Of the 48 selected designs, 47 have participants in the game archive, covering 743 team-seasons through 2022. The Jets’ 2024 alternate lies beyond the historical results window.
- Eligibility requires a matching identity or venue. Image intervals include their last year. Team and portrait intervals exclude the end year. An event requires its exact stored key, even for the [January 1966 championship](https://commons.wikimedia.org/wiki/File:1965_NFL_Championship_program.jpg) in the 1965 season. Venue-only timeline stops never receive a game cover. The existing viewer changes the image, caption, alternative text, credit, license and source together. A failed primary request falls back to the other eligible image, if any.

## Verification and reuse

Three independent searches covered the 1920s, later venues and team marks. Additional checks covered program scans and stadium views. Reviewers inspected the linked originals or exact previews, compared descriptions with visible content and matched each eligible record to the schedule or franchise period. Day-specific claims use the opponents and date or a corroborating schedule. Baseball, other sports, practices, proposed work and program artwork are identified as such.

Confidence describes the depiction and its permitted date range. Of 133 additions, 121 have high confidence and 12 have medium confidence. The latter include approximate dates, an issue date, a later digital record and incomplete publication histories. Rights are assessed separately. The register preserves credits, sources, availability checks and restrictions. Forty-three new views carry a Creative Commons attribution or attribution-sharealike license. Other records carry the source’s public domain assessment or a collection-specific rights statement. Trademark rights remain separate. The repository contains metadata and remote links only. Remote availability can change.

## Conflicts and next searches

- The [NFL guide](https://www.nfl.info/download/2012MediaGuides/2014%20NFL%20Kickoff%20Guide.pdf#page=98) places Ernie Nevers’ 1929 Thanksgiving game at Comiskey Park. A [second account](https://media.eagles.1rmg.com/wp-content/uploads/2022/02/28132233/1929.pdf#page=11) says Wrigley Field. Keep the existing game and its disputed home designation. The photo is linked by event and makes no independent location claim.
- Ten [image holds](period-photo-holds-7.json) include two Kezar rights conflicts, a conflicting Candlestick date and the unverified rights to a 1962 program. The [Chicago Tribune clipping](https://commons.wikimedia.org/wiki/File:Hal_Erickson_of_Chicago_Cardinals_catches_pass_for_touchdown,_Oct._4,_1925.jpg) names Normal Park and matches the 34–0 result for `1925-10-04-milwaukee-ARI`. The venue workstream can review the caption and keyed handoff before enabling that photo. The venue counts remain 16,346 mapped, 121 named without points and 25 unresolved.
- Nine team-mark leads remain on hold, including Chicago Tigers, Buffalo and Providence. Seek contemporary usage evidence for early clubs and 1940s–60s primary designs. No new pre-1970 logo qualified in this batch. Of 766 games in the 1920s, 617 still lack images. Next targets include defunct-team grounds, early Green Bay and the thin 1960s coverage.

## Reproduction

Use the repository root. The photo and mark builders and coverage script check committed files by default. Pass `--write` to regenerate. The link-only media projection also needs the existing private media research directory.

```sh
node scripts/build-period-photos.mjs
node scripts/build-period-marks.mjs
node scripts/build-period-media.mjs "$MEDIA_DIR" --check
node scripts/test-archive-photos.mjs
node scripts/test-archive-7.mjs
node scripts/test-historical-marks.mjs
node scripts/test-period-media.mjs
node scripts/verified-coverage.mjs
node scripts/stamp-assets.js --check
```

Serve the repository on localhost port 8124. With Playwright and CHROMIUM set, run `python scripts/test-archive-7-ui.py`. The default intercept uses synthetic image bytes. Set ARCHIVE7_PREVIEWS to a private cache of verified responses keyed by the URL’s final component to repeat the visual replay. Do not commit the cache.
