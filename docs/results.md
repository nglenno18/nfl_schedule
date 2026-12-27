# Historical schedule evidence and review

The From selector opens the archive before 2023. Choose To for a range, then
step between seasons. The historical team and opponent selectors compute
head-to-head totals over the historical portion of that range. Modern years
remain in their existing view below it. Legacy All links still mean all
modern schedules and projections. No historical requests run on ordinary
modern entry. Historical visits are browser-local, separate from two-digit
modern share dates, and unavailable while viewing a shared list.

## Game sources and boundaries

Reviewed 27 December 2026. The edition uses season precision for participant
identity and date precision for results. Read the [annual inventory](../data/history/game-coverage.json)
for game, missing venue and mapped totals. This measures included records.
It makes no all-time completeness claim.

- 1920–98. [FiveThirtyEight NFL forecasting game](https://github.com/fivethirtyeight/nfl-elo-game/tree/fbec1afa38ece5befe24fb21be8ddba8eb160fe6),
  data/nfl_games.csv, ABC News Internet Ventures (2021). The repository
  distributes code and data together under the included [MIT notice](../data/history/results/LICENSE).
  Retain that notice. Only normalized date, season, participants, scores,
  postseason and neutral flags are included. No forecasts, source tables
  or artwork. The source locator for each game is season + date + ordered
  participants, with ID translation in scripts/import-results.mjs.
  Both teams must be active APFA/NFL participants. This excludes 1920
  outsiders, AAFC, AFL and pre-merger interleague games. See
  [audit](../data/history/results/audit.json) for annual exclusions.
  Wartime combinations count once. A designated home side need not have
  played in its own city. The 1920 displayed records exclude outside opponents.
- 1999–2022. Reuse the existing matchup-history.json rows with their own
  nflverse citation. The last field is overtime in that file. Neutral status
  remains unknown except for Super Bowls. No new nflverse redistribution
  rights inferred from [issue 35](https://github.com/nflverse/nfldata/issues/35).
  2023 onward uses the unchanged schedule pipeline. No copied regular games.
- A historical game key is date plus both participant IDs. Venue annotations
  use that full key. Existing modern IDs and modern visit storage are unchanged.
  Keep a migration if correcting a historical key. A missing week stays
  absent. Unknown venues count toward matchups but cannot receive visits or pins.

## Rules and venue locators

- [Hall of Fame champions](https://www.profootballhof.com/nfl-champions),
  [early title rules](https://www.profootballhof.com/news/playoff-results-1930s)
  and [the 1932 game](https://www.profootballhof.com/football-history/the-first-playoff-game).
  Use the season year in each source. Through 1932 the title is explicit.
  From 1933 the final NFL postseason result determines the champion.
  [1925 dispute](https://en.wikipedia.org/wiki/1925_NFL_season#Standings).
- [Playoff expansion](https://www.profootballhof.com/news/wild-card-golden-nuggets),
  [1982 conference qualification](https://en.wikipedia.org/wiki/1982_NFL_season),
  [ties before 1972](https://en.wikipedia.org/wiki/1932_NFL_season)
  and [scheduling formula](https://operations.nfl.com/calendar-events/nfl-schedule/making-the-schedule).
  Round groups follow chronological playoff results. The bracket lists games by
  round without inferring seeding. Standings are recomputed from included
  results. Tied percentages use alphabetical order without official tiebreaks.
- [1920 schedule](https://en.wikipedia.org/wiki/1920_APFA_season#Schedule),
  [Triangle Park](https://www.profootballhof.com/news/nfl-s-first-game-remembered),
  [NFL title venues](https://en.wikipedia.org/wiki/List_of_NFL_champions_(1920%E2%80%931969)),
  [Super Bowl sites](https://en.wikipedia.org/wiki/List_of_Super_Bowl_champions)
  and [1994 Packers](https://www.packers.com/schedule/1994/). Locate by date
  and pairing or championship year. These references support individually
  recorded venue facts only. No permission to republish page content assumed.
- sites.json records alias and facility keys. Coordinate references are on
  individual sites. Projected points use the same lower-48 Albers frame as
  us-map.json. Modern alias evidence uses past-games.json matched by date,
  both teams and score against matchup-history.json. Only pin a confirmed
  facility. Legacy facility names and city labels need further cross-checks.
  Venue coverage before 1999 is limited to 1920, championship games from
  1932, and Green Bay home games in 1994. Never fill missing venues using
  the team's current stadium.

## Reproduce

Run from the repository root with Node 22+. The optional import requires the
exact pinned CSV above, checked by SHA-256. Review file changes before commit.

```sh
node scripts/import-results.mjs /path/to/nfl-elo-game/data/nfl_games.csv
node scripts/test-results.mjs --write
node scripts/test-results.mjs
node scripts/history.mjs
node scripts/test-history.mjs
node scripts/validate.js
node scripts/stamp-assets.js --check
```

Serve the root on port 8124 and run scripts/test-results-ui.py with Python
Playwright and CHROMIUM pointing to the executable. Exercise both widths,
the visit round-trip, a mixed range, division filtering and current-season return.
