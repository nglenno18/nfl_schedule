# Batch 10 • Period stadium photography and team marks

December 29, 2026 · [Current coverage](verified-coverage.json) · [Ranked gaps](batch-10/venue-seasons.csv) · [Projected coverage and game IDs](batch-10/coverage.json) · [Next queue](batch-10/remaining.csv)

**Research baseline, before [activation](#activation-after-pr-144).** The original archive qualified 1,668 games. In a disposable copy, 41 photographs raised this to 2,000. The separate New Jersey aerial added 18 in the projection. The research-only release in #144 left the app unchanged. See the activation section for the subsequent integration.

## What changed since Batch 9

The isolated clone at `/workspace/scratch/4f6c3923593b/research10` uses branch `research/period-sources-b10-n4f6`. The current dev-skills policy matched the recorded AGENTS.md blob `86b3b9e8d5e06d5a426862b766f9b648ba20307a`. Reviewed #140 (Batch 9), #141 (history presentation and thumbnails) and #142 (franchise research). Reproduced the baseline at `c23086dae9a98afaba8f6a59348265efd90ed2ec` before searching.

During research, #143 added a modern reference selector and changed map behavior. Fast-forwarded this isolated branch to verified main `df42b3c0f1a90c535632ba6315f01e15add4c228` and repeated the baseline. The research head before this checkpoint is `99cb7e0d04ae8661e0238e6d83143d3e34a54649`. Changes are confined to the local backlog, this checkpoint, the Batch 10 evidence folder and one offline research script.

## 1920–2022

The unit is a unique game ID. The image total includes eligible programs and illustrations. A general view is a photograph or postcard available without a game ID. No links or marks contribute to these totals.

| Metric | Verified main | 41 standard photos | Including NJ source |
|---|---:|---:|---:|
| Games with any image, of 16,492 | 1,668 | 2,000 | 2,018 |
| Games still missing any image | 14,824 | 14,492 | 14,474 |
| Missing at venues pictured in other years | 13,685 | 13,491 | 13,473 |
| Missing at named venues without general views | 1,114 | 976 | 976 |
| Missing with unknown venue | 25 | 25 | 25 |
| Named venues with general views, of 167 | 88 | 89 | 89 |
| Named venue-seasons with gaps | 2,047 | 2,012 | 2,011 |

The ranked CSVs omit 25 unknown locations. Their starting total is 14,799. Sort by missing games, then facility ID and season. The next queue assumes both photo groups. For the standard-only case, subtract the standard gain from the original missing count. The 121 games at named but unmapped sites still retain their IDs.

| Facility | Missing on main | Standard gain | Separate NJ gain | Left after both |
|---|---:|---:|---:|---:|
| Giants Stadium | 443 | 66 | 18 | 359 |
| Orchard Park, 1973 building | 392 | 33 | 0 | 359 |
| Arrowhead | 390 | 39 | 0 | 351 |
| Soldier Field | 386 | 117 | 0 | 269 |
| Lambeau Field | 383 | 71 | 0 | 312 |
| Original Kezar Stadium | 138 | 6 | 0 | 132 |

- [Standard records](batch-10/period-photos.json) follow the period-photos schema. There are 35 venue views and six game-specific photographs. Photograph-eligible cards rise from 1,641 to 1,973 and event photographs from 63 to 69. January games against Tennessee and Denver belong to the 2019 and 2022 seasons respectively. Calendar-year venue views carry their actual exposure year. Preserve captions that identify non-NFL settings.
- [Kezar](https://purl.dlib.indiana.edu/iudl/archives/cushman/P07688) gains its first general view. Indiana University’s indexed record for Charles Cushman’s frame 555.23 dates it March 13, 1955. Use the [licensed reproduction](https://commons.wikimedia.org/wiki/File:View_over_Kezar_stadium_from_Mt._Olympus_in_San_Francisco.jpg) with the edit credits. A Commons category says 1954. The live catalog blocked one client.
- [New Jersey](batch-10/external-photos.json) supplies a March 16, 1985 view. The complete crop intersects one flight-date feature. Preserve agency and derivative credits under the [NJGIN policy](https://geoapps.nj.gov/njgin/documents/NJGIN_Disclaimer.pdf). Supporting the exact metadata page, image and preview requires a separate builder allowlist decision. Never generalize the 1980–87 service range. A second 2002 image was independently matched to the state survey and passes the existing builder.
- Giants Stadium in 1986 remains first with 19 missing games. Its [state imagery license](https://geoapps.nj.gov/njgf/generalmeeting/2007_NJ_Orthos.pdf#page=3) is limited to partners. Seek a different source, then tackle 2000 and 2005 with 18 each. The 1995–97 mosaic still needs tile dates.

## References and exclusions

[Ten links](batch-10/period-media-supplement.json) use the supplement format. Four pass the current host filter for nine games, including two Kezar records, Franklin Field’s 1960 title game and the 1953 Giants visit to Los Angeles. The other six need source review. They cover Pontiac in 1994, a circa-1933 Fenway photograph and four 1925 press scans. The [schedule](https://www.profootballarchives.com/1925nflnyg.html) distinguishes Providence’s Cycledrome opener from the Polo Grounds rematch. Preserve the precise event IDs and prefer stable newspaper issue pages to forum links. Never use the audit URLs as embeds.

[27 additional photo holds](batch-10/period-photo-holds-10.json) include ambiguous dates, disputed game details, obscured venues and unrelated events. The Columbus clipping prints 16–0 while the ledger records 19–0. Neither record was rewritten. Low confidence on a hold concerns suitability for a game card. The four [Batch 9 Oakland County aerials](period-photo-holds-9.json) from 1980, 1990, 1997 and 2000 remain held for rights. Pontiac still lacks 212 images, Franklin Field 89 and Fenway 52. No newly verified postcard or permission justified filling those gaps.

## 2023–26

[Modern audit](batch-10/modern-audit.json) · [Six season-specific photos](batch-10/modern-photos.json) · [Additional Buffalo evidence](batch-10/buffalo-evidence.json)

| Season | Regular completed / scheduled | Playoffs counted once | Completed with specific site evidence | Proposed exact-year matches |
|---|---:|---:|---:|---:|
| 2023 | 272 / 272 | 13 | 18 | 0 |
| 2024 | 272 / 272 | 13 | 18 | 0 |
| 2025 | 272 / 272 | 13 | 37 | 11 |
| 2026 | 240 / 272 | 0 | 16 | 8 |
| Total | 1,056 / 1,088 | 39 | 89 | 19 |

Of 1,095 completed games, 26 have explicit regular venues, 24 have reviewed regular evidence and 39 have site-bearing matchup-history playoff records. Match the playoff tuples by season, round, sides and score. Keep six proposed label corrections alongside the original text. Preserve the 21 unresolved legacy venue IDs, using the explicit stadium names for the #143 photo lookup. The remaining 1,006 completed games lack specific site evidence in this audit. Exclude 32 unfinished games from verified matches. Home labels and previous bulk proposals do not prove locations.

The #143 regular card path selects older building references for all 1,088 regular records. It uses the current home label on 1,062, including the independently researched games. None of the selections is a same-year photo. Playoff tuples lack venue fields and cannot inherit a home building. The 19 potential matches require exact-season selection and include 18 regular games and one playoff. This is a gain in date specificity, not 19 previously blank live cards.

1. Philadelphia gains eight 2025 regular games and the January 2026 San Francisco visit. Wembley gains one. The old Buffalo approach photograph is restricted to Tampa Bay at Buffalo.
2. A 2026 [practice view](https://commons.wikimedia.org/wiki/File:HighmarkFieldLevel.jpg) shows the opened Buffalo building. The [Bills](https://www.buffalobills.com/schedule/2026/) name the ground for seven completed games. The October 4 [Patriots gamebook](https://static.clubs.nfl.com/image/upload/patriots/t5k1nv8ko3hldby4ob7i.pdf#page=1) also confirms the separate [event photograph](https://commons.wikimedia.org/wiki/File:HighmarkDay.jpg). Count that game once. Crosswalk `research-newhighmarkstadium` to `orchard-park-2026` only. Leave `orchard-park-1973` untouched.
3. The selected Melbourne image is a plaque. A [September 2026 exterior](https://commons.wikimedia.org/wiki/File:MCG_on_2026_AFL_Grand_Final_day_1.jpg) shows the building, photographed 15 days after the NFL game. Keep the date visible and use solely as venue context.
4. A direct append of historical rows would silently replace dated reference choices on 125 modern cards across Arrowhead, Soldier Field, old Buffalo and Lambeau. The audit lists the exact IDs. Isolate the selectors before integration. The modern reference path ignores game-specific rows and can carry older views forward. Keep event matches explicit and prevent exact-season rows from spilling into other years.

## Delivery and marks

[Historical probe](batch-10/delivery.json) found 13 of 17 existing URLs decodable, with four HTTP 429 responses. All four same-file 960px alternatives decoded. Three original URLs also worked in another client. The [modern probe](batch-10/modern-delivery.json) counted 42 of 43 distinct selected URLs decodable, reusing overlapping observations. The original Orchard Park URL rate limited on one client and is selected for 25 games. This can hide a card image even with a valid catalog match. The Melbourne plaque returned 200. No production outage was established.

[Mark evidence](batch-10/historical-marks-10.json) supports one 1922 Dayton program graphic. [Hammond](https://huntauctions.com/live/imageviewer.cfm?BP=&auction_num=97&lot_num=276&lot_qual=) and [Buffalo](https://huntauctions.com/live/imageviewer.cfm?BP=&auction_num=97&lot_num=277&lot_qual=) programs match the artwork. Retain the inconsistent auction year in the notes. The through-2026 catalog would rise from 52 to 53 distinct designs, 931 to 932 team-seasons and 14,008 to 14,016 archive participant appearances. The runtime already has an undated Dayton reference. Restrict the dated version to 1922 and keep it out of logo-change events. It establishes no primary-logo or debut date.

Both Detroit leads, the St. Louis script and the San Francisco design remain held. Chicago Cardinals, Baltimore Colts and Frankford also need better evidence. The [Hall of Fame](https://www.profootballhof.com/football-history/football-history/1940-1959/1948) dates the Rams horn concept to 1948. Two 1953 press photos show curved horns. Neither establishes the exact flat artwork or colors. Keep the two existing dated helmet designs. No new wordmark or helmet window qualifies.

## Verification and handoff

To reproduce the original projection, run `node scripts/verified-coverage.mjs` then `node scripts/research-batch-10.mjs` at the research merge `820aab6`. The second command checks frozen reports and probes offline and runs the original builders and selectors in a temporary directory. Its optional `--write` updates only the research reports. The link builder uses the supplement alone because the full private source dump is outside this checkout.

Targeted checks passed for results, archive photographs, Batches 7–9, historical marks, period media, stadium history, adaptive stadium maps and routes. The audit checks event matches, neighboring years, the Buffalo switch, duplicates, held records, the baseline, proposed gains and preservation of unknown and unmapped lists. Live mobile, browser and production checks remain outside the research scope. Recheck network responses, licenses and attribution before any separately authorized integration.

## Activation after PR #144

The owner approved activation, merge and deployment. The isolated checkout above now uses `feature/activate-media-10-4f6c` from `820aab602480dcb03a7c2f08cd27b9ad3e3cd66d`. See the activation PR for the release head, merge and Pages status.

- The [active register](../data/history/period-photos.json) adds 42 exact-season entries. The builder pins the 1985 NJ crop and metadata page. Only the six matching events receive game-specific imagery. The [live-data recount](verified-coverage.json) reaches 2,018 illustrated games, including 1,991 photo-eligible games. All 350 newly eligible game IDs matched the projection. The original 25 unknown and 121 unmapped records remain unchanged.
- The 1922 Dayton program graphic is the 53rd distinct dated design through 2026. The former undated fallback is retired. The display omits it in other years and the timeline does not claim a logo change. No held or link-only image was activated.
- Historical additions cannot replace any modern reference. All six modern images are limited to their reviewed season, venue and event or list of eligible games. They match 18 completed regular-season games and one playoff game. The separately scheduled Week 18 Jets visit can show the same labeled Buffalo practice view. It is excluded from the completed count. Melbourne now shows the exterior. The 1973 and 2026 Buffalo buildings stay separate.
- All 49 image requests returned decodable images. Nine thumbnails required a retry. Browser checks used those retrieved files locally. The seven archive examples and Dayton in 1921–23 passed at 375 and 1280 pixels. All six modern photos and the January playoff passed at 320, 375 and 1280. External delivery remains subject to the hosts’ availability.
- Run `node scripts/verified-coverage.mjs`, `node scripts/research-batch-10.mjs`, `node scripts/test-historical-marks.mjs` and `python scripts/test-archive-10-ui.py` for the release checks. The research script now verifies active data and protects the original projection against overwrites. Set `CHROMIUM` to the browser executable and `ARCHIVE10_PREVIEWS` to a directory of verified previews for offline image checks. Without a cache, the UI test checks selection and layout with stand-ins.
