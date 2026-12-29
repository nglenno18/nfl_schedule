# Batch 8 • Dated stadium views

December 29, 2026 · [Batch 7](archive-research-7.md) · [Image register](../data/history/period-photos.json) · [Held material](period-photo-holds-8.json) · [Coverage and next venues](verified-coverage.json)

The goal is a useful, dated view of each physical venue. A venue view can illustrate other games in its documented season. A documented NFL game photograph or program stays with its event. No venue assignments, franchise IDs, scores, coordinates, access rules or discrepancy notices changed.

| Measure | Batch 7 | Batch 8 |
| --- | ---: | ---: |
| Venues with a general view, of 167 | 46 (27.5%) | 85 (50.9%) |
| Venues still needing a general view | 121 | 82 |
| Illustrated cards, of 16,492 | 1,188 (7.2%) | 1,614 (9.8%) |
| Cards with a photo or postcard | 1,161 | 1,587 |
| Games with an event photograph | 59 | 61 |
| Illustrated 1920s games, of 766 | 149 | 153 |

The game window covers 1920–2022. The denominator for facilities counts distinct known venue IDs, grouping historical names. A single eligible season counts once for the facility. The report separates venue coverage from card coverage and excludes event-only images, programs and illustrations from general views. Eligibility depends on the selected year and site. Image delivery still depends on the third-party host.

## What changed

- The 71 additional files across 40 venues include 69 general views and two NFL event photos. Together they add 426 illustrated cards. The first 33 views in the earlier local checkpoint are included in those 71. No copies of third-party images are distributed in the repository.
- Each register entry gives the site, season or source date range, description, provenance, credit, reuse terms and availability check. When only a preview was verified, it is the display target. The viewer credits the source and links the file record and applicable license. The dated catalog retains 48 team designs across 798 team-seasons through 2026.
- The [Cotton Bowl guide](https://commons.wikimedia.org/wiki/File:Cotton_Bowl,_circa_1965.png) supplies a c. 1965 illustration of the venue. The exposure date is unknown. The image appears on seven 1965 Dallas games out of 86 Cotton Bowl games. All other seasons exclude that file, including the adjacent 1964 and 1966 Giants visits.
- The 1923 [Sportsman’s Park view](https://commons.wikimedia.org/wiki/File:Faurot_carrying_the_ball_to_St_Louis_1-yard_line,_Oct._20,_1923.jpg) is labeled college football. [Shea Stadium](https://commons.wikimedia.org/wiki/File:COMMUTER_PARKING_AT_SHEA_STADIUM_-_NARA_-_549852.jpg) has distinct 1973 and 1981 views. The [Astrodome](https://catalog.archives.gov/id/100310901) has a catalog range of 1973–80 with no exact exposure year. No new view is carried into an unrelated timeline season.
- The 29 international views cover 42 games, including every indexed season at Wembley and Rogers Centre. Other sports and configurations are identified. The remaining international targets are Twickenham in 2017 and Estadio Azteca in 2019.
- The [Bears at Saints photograph](https://commons.wikimedia.org/wiki/File:Chicago_Bears_vs_New_Orleans_Saints,_Tiger_Stadium_(LSU),_November_2005.jpg) is specific to November 6, 2005 in Baton Rouge. The [Super Bowl XXI aerial](https://commons.wikimedia.org/wiki/File:Super_Bowl_XXI_at_the_Rose_Bowl.jpg) identifies the game. Its catalog date is one day later than the [Giants’ January 25 date](https://www.giants.com/photos/you-just-had-to-be-there-new-york-giants-retro-looks-lawrence-taylor-phil-simms). The caption gives January 1987 and the event key follows the 1986 season.

## Review and next work

The 23 withheld candidates include a Fenway postcard with conflicting lighting dates, later or undated aerials, restricted archive material and an alternate Wembley image with a custom attribution request. Do not use a modern replacement or extend a publication window to fill a gap. Start with Foxboro, Pontiac, Tampa, Kezar, Franklin Field and Fenway. The ordered venueImageGaps list gives game totals, names and active years. Those totals describe scheduling, not the number of games one photograph would illustrate.

The isolated checkout venue8review on research/venue-photos-round7-c047 combines research/period-images-07-c047 at fadaf0d5 and local checkpoint 0a05966f with main at be5801a4. Publication target is [PR #135](https://github.com/nglenno18/nfl_schedule/pull/135). Reconciliation preserved the #136 stadium facts, map controls and compact layout. See the PR for the final head, checks and integration status.

Run the photo and mark generators in check mode, scripts/test-archive-photos.mjs, scripts/test-archive-7.mjs, scripts/test-venue-images-8.mjs, scripts/verified-coverage.mjs and the asset stamp check. The date test exercises all explicitly constrained rows across 1920–2026. Nine local Chromium suites checked the combined archive, including mobile and desktop layouts. Selected Wikimedia responses were replayed from verified previews. No live account or physical phone was used.
