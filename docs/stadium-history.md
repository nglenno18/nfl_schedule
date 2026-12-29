# Stadium history and season pages

## Reading the evidence

The archive shows one season at a time while matchup totals use the whole selected archive range. The team picker uses contemporary names. A franchise can have multiple home stadiums in the same season. The gold underline marks every active period. Dotted lines show the order of stadium dates, not a travel itinerary.

The schedule only places games at documented sites. The timeline never supplies missing game locations. See [results and venue evidence](results.md) for schedule provenance. Run `node scripts/stadium-history.mjs` from the repository root to regenerate the timeline index, followed by `node scripts/test-stadium-history.mjs`.

- [Green Bay's early parks](https://www.packers.com/news/letters-to-lee-remmel-2459862), [Milwaukee years](https://www.packers.com/news/letters-to-lee-remmel-2452860) and [the City Stadium rename](https://www.packers.com/news/yes-lambeau-field-was-dedicated-in-1965) support the Packers' overlapping dates. League years start in 1921. The 1925 building and 1957 building are separate.
- [Staley Field](https://en.wikipedia.org/wiki/Staley_Field), [Chicago's Wrigley tenure](https://www.chicagobears.com/photos/baseball-stadiums-that-hosted-bears-games), [the December 1926 name change](https://www.mlb.com/cubs/history/ballparks), [Champaign in 2002](https://en.wikipedia.org/wiki/Memorial_Stadium_(Champaign,_Illinois)) and [the Soldier Field return](https://www.chicagobears.com/news/mccaskey-was-instrumental-in-renovation-of-soldier-field-building-of-halas-hall) support Chicago's main venues.
- Other teams use observed home designations in the results archive, including alternate sites. Neutral games identified in the data and Super Bowls are excluded. Nonconsecutive observations stay separate. The imported venue column has sparse coverage before 1999. No observed games does not establish that a stadium was unused.
- [Additional venue facts](../data/history/venue-facts.json) include a source URL per facility. Coordinates use the Albers projection and control points in [build-history-map.py](../scripts/build-history-map.py). The extra early Packers sites have source titles in [stadium-history.js](../js/stadium-history.js). Facility aliases share a location. Historical cards only show dated football seat counts and label the year of the configuration. They exclude undated reference capacities and modern prices.

## Media

Images are requested from their hosts without a referrer. The historical team files below are marked public domain on Wikimedia Commons. Marks represent teams and may cover only part of a tenure. Current logos use the site's ESPN image host. Akron and the Staleys have illustrated badges. Other unavailable images show initials.

- [Canton](https://commons.wikimedia.org/wiki/File:Bulldogs.png), [Chicago Cardinals](https://commons.wikimedia.org/wiki/File:Chicago_Cardinals_logo.png), [Dayton](https://commons.wikimedia.org/wiki/File:Dayton_Triangles_(AFPA)_logo.png), [Frankford](https://commons.wikimedia.org/wiki/File:FrankfordYellowjackets27a.gif), [Portsmouth](https://commons.wikimedia.org/wiki/File:Portsmouth-Spartans-Logo-1929-1933.png), [Rock Island](https://commons.wikimedia.org/wiki/File:RockIslandIndependants18.png) and [Houston](https://commons.wikimedia.org/wiki/File:Houston_oilers_wordmark_1980-1996.gif).
- The [dated image register](../js/venue-evidence.js) limits stadium embeds to reviewed files. The [1948 City Stadium postcard and September 1960 County Stadium views](history-review-5.md) carry their own credits and rights. Milwaukee photos show Braves baseball. The [December 2003 Lambeau Field photo](https://commons.wikimedia.org/wiki/File:LambeaufieldGreenbay.jpg) by Schreibkraft, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), is restricted to 2003. Source links and article lead photographs do not grant embed permission.
- Game cards match the selected season. When inspecting a stadium tenure outside that season, a dated archival view can illustrate that specific tenure. No generic image search runs. The image viewer provides credits and a source link. Failed or missing media leaves a facts-only card.

## Map and timeline

Selecting a stadium fits the home history on the existing season map. Each numbered marker has a leader to the underlying location. A star encloses the selected number. Shared home cities can overlap in time. The order comes from first use and renames share a facility number. Unmapped entries remain on the rail and break the route. Zoom with the controls, pinch or keyboard plus and minus. Drag or use the arrow keys to pan. Fit and Home return to the sequence or show the current game leg.

Franchise history includes regular-season designated home counts by known city. Venue cards count the selected club's appearances including postseason. The game marker follows the selected matchup and remains available while inspecting a stadium. Game selection restores the game map. In the archive schedule, shaded cells indicate designated home games. Results remain in text. Neutral and disputed designations are marked separately.

## Review

Serve the root on port 8124 and set CHROMIUM to the browser executable. Run the Python stadium history, season history, results, era, access, Time Machine, history round 5 and historical venue UI scripts. They use isolated browser contexts and blocked third-party requests. The venue test simulates success and failure of external media. Run `node scripts/test-stadium-route.mjs` to verify numbering, gaps, colocated venues and name changes.

## 2026-12-28 refinement 81–86 (local build)

- **1940:** The underlying result rows had no venues and only the championship had an event annotation. Added dated, ordered-participant venue annotations for all 56 recorded league games, linked to the individual team schedules/box score or official club history in `sites.json.eventSources`. Each is a separately recorded factual game location; no new schedule, statistics, photos or text from the box-score source are redistributed. This is not a license for scraping or redistributing the source database. Each source URL returned HTTP 200 during local review. The Packers' Nov 24 Detroit game is recorded at University of Detroit Stadium, not Briggs Stadium (listed on a printed schedule). The Sept 15 Cardinals–Lions game is at Civic Stadium in Buffalo (later War Memorial Stadium). Original City Stadium is a different facility from the 1957 City Stadium/Lambeau Field. Added Ebbets Field and Forbes Field; Forbes Field coordinate evidence: [latitude.to](https://latitude.to/map/us/united-states/cities/homestead-pennsylvania/articles/10542/forbes-field).
- **1941:** Both actual postseason games at Wrigley Field now have game-specific source annotations from the [Packers](https://static.clubs.nfl.com/image/upload/packers/bkyqxjwniji7xsyoyhuf.pdf#page=464) and [Bears](https://static.www.nfl.com/league/apps/league-site/media-guides/2025/CHI.pdf#page=521) media guides. Other seasons remain incomplete. Coverage inventory uses the same coordinate supplementation as runtime and counts 135 of 143 named records (aliases included). Never use home-period or team market information to fill missing game locations. GB and CHI remain the only curated home periods; other timelines are observations.
- **Additional media:** [Wrigley Field postcard](https://commons.wikimedia.org/wiki/File:Wrigley_Field,_Chicago.jpg), Curt Teich & Company, c. 1950, public domain; [Griffith Stadium in 1925](https://commons.wikimedia.org/wiki/File:Griffith_Stadium_during_1925_World_Series.jpg), Library of Congress, public domain; [Original City Stadium](https://commons.wikimedia.org/wiki/File:City_Stadium.jpg), Chad Davis, CC BY-SA 2.0, **modern site** rather than period photo; [Card-Pitt mark](https://commons.wikimedia.org/wiki/File:Card-Pitt_logo.gif), public domain simple text mark (may be subject to trademark restrictions). Thumbnail/mark URLs returned HTTP 200; browser tests use the downloaded real image bytes for the three stadium images or simulate unavailable external images. Older Canton and Rock Island mark URLs encountered HTTP 429; fallback initials remain visible. Actual third-party rendering in the user's production browser and physical phone remains unverified.

## Round 3 · Shared season map and venue evidence

The archive uses one map. Select a game for the dated location or a stadium tenure for a separate view of the same map. Gold dots identify facilities and blue rings identify approximate markets. A game with no coordinates returns to the overview without a selection ring or travel line. Decade palettes illustrate the era on the existing map geometry. The map uses historical names and available archive marks, with monograms or initials where period marks are missing. Zoom in for additional stadium labels. The stadium tour is optional and stops when a game is selected.

The December 28 research cross-checks provided seven additional regular-season locations. Each has a matching date and ordered participants in the archive. The Hall of Fame identifies the [1952 Thanksgiving game in Akron](https://www.profootballhof.com/football-history/thanksgiving-day-game-results). Individual game records identify [1957 Comiskey Park](https://www.profootballarchives.com/nflboxscores1/1957nfl061.html), [1959 Wrigley Field](https://www.profootballarchives.com/nflboxscores1/1959nfl062.html), [1960 Wrigley Field](https://www.profootballarchives.com/nflboxscores1/1960nfl049.html), [1962 Baltimore](https://www.profootballarchives.com/nflboxscores1/1962nfl093.html), [1969 Atlanta](https://www.profootballarchives.com/nflboxscores1/1969nfl017.html) and [1969 Minneapolis](https://www.profootballarchives.com/nflboxscores1/1969nfl022.html). These are individual factual annotations. No third-party tables, prose or images are bundled. The two Memorial Stadiums have separate identifiers. New facility coordinates and reference links are in sites.json. A designated home game at an alternate site does not establish tenancy. Retain disputed Chicago and Philadelphia claims for source review.

Run `node scripts/test-results.mjs` for decade totals and the check against [yearly counts](../data/history/game-coverage.json). The regular-season subset excludes playoff games and uses runtime coordinates. Spacing, case, dash and apostrophe variants resolve only to unambiguous registered labels. The venue filter groups aliases by facility ID while each game retains its documented name.

| Seasons | Regular games | Mapped | Named without coordinates | Unknown |
|---|---:|---:|---:|---:|
| 1920–29 | 766 | 32 | 8 | 726 |
| 1930–39 | 569 | 1 | 0 | 568 |
| 1940–49 | 540 | 55 | 0 | 485 |
| 1950–59 | 726 | 3 | 0 | 723 |
| 1960–69 | 1,009 | 4 | 0 | 1,005 |
| 1970–79 | 1,932 | 0 | 0 | 1,932 |
| 1980–89 | 2,128 | 0 | 0 | 2,128 |
| 1990–99 | 2,328 | 256 | 0 | 2,072 |
| 2000–09 | 2,544 | 2,540 | 4 | 0 |
| 2010–19 | 2,560 | 2,532 | 28 | 0 |
| 2020–22 | 799 | 792 | 7 | 0 |
| **Archive** | **15,901** | **6,215** | **47** | **9,639** |

## December 28, 2026 verified archive integration

The [integration checkpoint](verified-archive.md) supersedes the earlier inventory counts for this worktree. New evidence joins 9,791 games to dated venues. The schedule and playback use the same facility map. The [coverage report](verified-coverage.json) separates missing sites from missing map points, and the [decision register](venue-decisions.json) preserves competing accounts. Original result rows and game identifiers are unchanged.
