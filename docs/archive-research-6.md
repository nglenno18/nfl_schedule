# Historical archive • December 29, 2026

The [plan](superpowers/plans/2026-12-29-archive-research.md) tracks this review. It follows the [previous checkpoint](verified-archive.md) and the stadium cards in PRs #128 and #131. The [computed report](verified-coverage.json) separates seasons, decades, participants, media types, evidence domains and individual gaps. The [season ledger](../data/history/game-coverage.json) includes regular-season counts.

## What can appear in a card

| Coverage | This batch | Combined archive |
|---|---:|---:|
| Dated venue files eligible for at least one game | 51 | 56 |
| Stadium IDs represented by those files | 28 | 30 |
| Dated team designs newly added | 23 | 27 dated designs overall |
| Game-specific venue annotations | 76 | 9,867 |
| Stadium register profiles | 12 | 55 facility IDs |
| Franchise events | 7 | 123 |

The 1920–2022 archive has 16,492 game records. There are 16,346 mapped, 121 named without a map point, and 25 without an agreed venue. The latter are 18 from the 1920s, six from the 1930s and the October 7, 1950 Rams–Eagles game. All 591 postseason records have locations. There are 9,448 high-confidence and 419 medium-confidence additions. Initial scores, team identities, scheduled keys and both existing discrepancy notices remain intact.

**650 game cards** can show an image under the current rules. This is eligibility, not a promise of delivery by a third party. Eight images are specific to a single NFL game. Other images represent the stadium and may show baseball, college events or postcards. Their captions identify the event, sport or medium and date. A photo associated with a game is excluded from other games and from generic venue browsing. The original 1925 Griffith Stadium reference has no matching game in this dataset and does not inflate these totals. The 159 separate archive links are counted independently.

### Dated images and rights

- The [photo and license register](../data/history/period-photos.json) has a source page, credited direct image, check date, credit, rights basis and reuse restrictions per record. The 51 include 31 with a public-domain basis reported by Commons and 20 Creative Commons licenses. Two use only a verified 960-pixel rendition because full resolution could not be retrieved. The app links to the source record, discloses thumbnail cropping and shows the license when applicable. No source binaries are checked in. Creations and trademarks can carry separate rights.
- Years are inclusive for photos. A range reflects a cataloged uncertainty or issue window. It never extends a dated image into adjacent seasons by default. Wrigley’s 1939 view wins over the broader postcard range. Detroit’s Briggs postcard cannot appear as Navin Field. A [1947 program scan](https://commons.wikimedia.org/wiki/File:Dye-Les-451028.jpg) depicts a [1945 game in New York](https://www.profootballarchives.com/nflboxscores1/1945nfl022.html). The 1970 season’s Super Bowl V uses its January 1971 game key. Opening a different stadium tenure allows an image from that tenure only. Rebuilt sites may impose exact seasons.
- The [team catalog](historical-marks-6.json) uses exclusive end years like the franchise periods. The 23 new designs comprise seven primary logos, one helmet emblem and 15 wordmarks across 16 canonical teams. The dated catalog covers 436 team-seasons and 6,732 participant appearances in the game archive. The same Colts design spans two separately dated cities. The four legacy references without confirmed design dates, illustrated badges and current-logo fallbacks are excluded. Two pre-existing GIFs were decoded in the prior batch and could not be rechecked directly. Team marks are for identification only.
- The [holds](period-photo-holds-6.json) include the Los Angeles Super Bowl I performance. The NFL-only 1966 archive ends at Green Bay–Dallas, so this image has no matching game. Denver’s postcard needs a narrower date. See [additional image and coordinate decisions](facilities-6.md) and 12 team-design holds in the catalog. Prioritize 1920s photos, 1940s and 1950s primary emblems and defunct clubs. Do not promote recent reconstructions on resemblance alone.

## Remaining data work

[Game decisions](sites-6.md) document the 76 new locations, including all 12 previously unknown games after 1950. The new identifications use game evidence. Sources sometimes disagree about a score, home label, name or league classification. Retain those distinctions. For the 25 holds, seek postgame reporting, especially for Bears–Cardinals in 1938 and Rams–Eagles in 1950. Keep named grounds without precise coordinates separate from overseas venues beyond the US map.

[Facility profiles](../data/history/facility-evidence.json) include football seating with its observation year. Only Corcoran Field and Erie Stadium received new coordinates in the supplement. Parkway Field was separately added during game identification. Akron remains unpinned under the disputed alias. The [franchise evidence register](../data/history/franchise-evidence.json) adds two Green Bay ownership events, the Rams’ 1946 move and reintegration, the 1948 horns, the conditional 1963 Kansas City announcement and the Colts’ overnight move in 1984. Sources and retrieval dates are attached. The 18 inactive intervals and 38 departures retain existing unknowns.

### Modern schedule reconciliation

The [read-only comparison](modern-review-6.json) covers the December 28 schedule snapshot. It matched teams, season, round, IDs and scores for 1,029 regular proposals, 26 explicit overrides and 39 playoff records. Regular games also matched the local date and week, with the [Melbourne game](https://www.nfl.com/international/games/melbourne/) on September 11 locally and September 10 in the US feed. Playoff rows have no local date field. Their dated proposal keys were checked against the feed. The shared nflverse lineage makes this an integrity check, not independent venue corroboration.

Of 1,029 proposals, 914 names match the feed and the season review. The [official name sources](modern-names-6.json) support 107 proposed labels over stale feed labels. Eight Jacksonville proposals need EverBank Stadium for 2023. Six playoff labels also need corrections. The Bills’ 2026 building stays distinct even though the vendor reuses BUF00. The seven 2025 international overrides conflict with domestic listings in the feed. Preserve explicit sites and the [January 2025 relocation to Arizona](https://amp.nfl.com/news/vikings-rams-wild-card-game-on-monday-moved-to-arizona-due-to-los-angeles-area-fires). One later completed result in the feed is outside this checkpoint. Leave it to the normal schedule refresh.

No modern schedule overrides or imported data tables were published in this batch. The aggregate comparison and exception IDs can be reproduced with the private research games directory and the recorded nflverse CSV blob using [reconcile-modern.py](../scripts/reconcile-modern.py). Next, obtain gamebooks for independent corroboration and resolve the separate Orchard Park coordinates before using this comparison for any map overrides.

## What to test

1. Select the 1954 Bears and open Wrigley Field. Check the dated postcard, credit and enlarged view. Compare Soldier Field in 1988 and 2008. A blocked image should leave no blank panel.
2. Select Green Bay in 1960, 1970 and 1998. Check the different wordmark and logo dates and the December 1998 Lambeau view. The two City Stadiums retain distinct images and capacities.
3. In Cleveland’s 1950 season choose the championship against the Rams. Confirm the game photo appears automatically. Go back one game and confirm removal. The regular-season Rams–Eagles dispute must still show no assumed location.
4. Check 1926 for 106 mapped games out of 116, including an unknown October 17 Chicago game. Verify the 1927 and 1934 range notices. Check the newly mapped Corcoran and Erie sites.
5. Open Green Bay’s 1923 ownership milestone and Indianapolis’ 1984 move. Check source links, home-route stars, schedule tracking, playoff brackets and the owner-only access boundary.
