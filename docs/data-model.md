# Data model

All data is plain JSON in `data/`, loaded by the browser with `fetch()`. No build step, no server code.

```
data/
  teams.json            32 teams, 8 divisions, 2 conferences
  seasons/
    index.json          which season files exist, and how settled each one is
    2026.json           one file per season: real seasons from nflverse,
    2027.json           future seasons projected from the rotation formula
    ...                 (built by scripts/build-seasons.js, see docs/schedule-data.md)
```

One file per season keeps the "one year at a time" view cheap (one fetch), and a multi-year view for a team or division is just several fetches filtered the same way.

## The golden rule: missing means undecided

A field that is **absent or `null` has not been decided**, and the site must not show it or guess it. That is how one format covers both:

- **Announced games** (the NFL has released the schedule): week, date, kickoff, network, and sometimes a special venue are filled in.
- **Projected games** (future seasons): only the two teams and who is home are known. Everything else is left out.

The UI never fills a gap with a placeholder that looks like a fact. It shows "TBD" or simply leaves the column off.

## `teams.json`

| Field | Meaning |
|---|---|
| `conferences[]` | `{ id: "AFC", name }` |
| `divisions[]` | `{ id: "AFC-E", name: "AFC East", conference, teams: [team ids] }` |
| `teams[]` | `{ id: "BUF", location: "Buffalo", name: "Bills", conference, division, stadium: { name, city, lat, lon }, timezone, colors: [primary, secondary] }` |

Team ids are the standard abbreviations (`BUF`, `KC`, `SF`, ...). Division ids are `<conference>-<E|N|S|W>`. Every other file refers to teams and divisions by these ids.

`stadium` is the team's normal home venue. Only show it for a game when the season is `announced` or later, or when the game has its own `venue`, because international and neutral-site games are assigned when the schedule is released.

## `seasons/index.json`

```json
{
  "version": 1,
  "seasons": [
    { "season": 2027, "status": "announced", "file": "2027.json" },
    { "season": 2028, "status": "projected", "file": "2028.json" }
  ]
}
```

The year picker reads this list, so adding a season is just adding a file and a line.

## `seasons/<year>.json`

The year is the season's start year: the 2027 season starts in September 2027 and its Super Bowl is in February 2028.

| Field | Required | Meaning |
|---|---|---|
| `version` | yes | Format version, `1` |
| `season` | yes | Start year, e.g. `2027` |
| `status` | yes | `projected`, `announced`, `in_progress` or `final` (see below) |
| `updated` | yes | Date the file was last generated, `YYYY-MM-DD` |
| `sources` | no | `[{ name, url }]` where the data came from |
| `weeks` | no | Number of regular-season weeks, once known |
| `byes` | no | `{ teamId: week }`, once announced |
| `divisionFinish` | no | `{ teamId: 1-4 }`, each team's place in its division, once the season is `final`. Next season's standings games are resolved from it |
| `playoffs` | no | Playoff games played so far: `[{ round: "WC"\|"DIV"\|"CON"\|"SB", away, home, result: { home, away, overtime } }]`, in round order. Shown by Playoff Standings |
| `games` | yes | List of games (below) |

**Season status**

- `projected`: built from the NFL's rotation formula. Opponents and home/away only.
- `announced`: the NFL released the schedule. Weeks, dates and times appear as published.
- `in_progress` / `final`: games may carry results.

### Game

| Field | Meaning | Present when |
|---|---|---|
| `id` | Unique, stable string, e.g. `2027-REG-KC-BUF` | always |
| `type` | `REG` now; `PRE` and `POST` are reserved for later | always |
| `away`, `home` | Team id, **or an opponent slot** (below) | always |
| `matchup` | Why these teams meet (below) | when known |
| `explanation` | Plain-English reason the teams meet, from the formula, e.g. "Standings game: AFC East and AFC South teams that finished in the same place the season before: both finished 2nd in 2025." Optional; the UI can show it on demand | when known |
| `week` | Regular-season week number | announced |
| `date` | Local date at the venue, `YYYY-MM-DD` | announced |
| `kickoff` | ISO 8601 with UTC offset, e.g. `2027-09-12T13:00:00-04:00` | when the time is set |
| `network` | TV / streaming, e.g. `CBS` | when set |
| `venue` | `{ name, city, country, timezone, neutral }`, only when it differs from the home team's stadium | when set |
| `result` | `{ home, away, overtime }` scores | after the game |

A date can be known while the kickoff time is not (late-season flex games), which is why `date` and `kickoff` are separate.

**Opponent slots.** Two or three games a season depend on the previous season's standings, so for seasons two or more years out the opponent's division is known but the team is not. Instead of a team id, `home` or `away` holds:

```json
{ "division": "AFC-N", "finish": "same" }
```

meaning "the team from AFC North that finishes in the same place in its division as the other team in this game". The UI shows this as "AFC North (same-place finisher)". `scripts/build-seasons.js` swaps it for a real team id once the previous season is `final`.

Because the matching team is unknown, a standings game is listed **once from each side**: if the Chiefs host an AFC North team, the file has `AFC-N slot @ KC` (and one like it for each AFC West team) plus `BAL @ AFC-W slot` (and one for each AFC North team). A single-team or single-division view needs nothing special. A league-wide or conference-wide view should skip entries whose `home` or `away` is a slot when the other side's division is also in view, or it will count those games twice (a projected season has 272 real games but 320 entries).

**Game ids** are `<season>-REG-<away>-<home>`, with a slot written as `<division>-same`. Two teams meet at most once with the same home team in a season, so the id is unique, and a projected game keeps its id when the real schedule replaces it.

**Matchup types** (the NFL's scheduling formula):

| `matchup` | Games | Opponents |
|---|---|---|
| `division` | 6 | Each division rival, home and away |
| `conference_rotation` | 4 | A full division in the same conference, rotating every 3 years |
| `interconference_rotation` | 4 | A full division in the other conference, rotating every 4 years |
| `conference_standings` | 2 | Same-place finishers from the two other same-conference divisions |
| `interconference_17th` | 1 | Same-place finisher from a division in the other conference |

## Multiple years later

Nothing in a season file refers to another season, so a multi-year view loads several season files and merges their `games`, using `season` + `week` (or `date`) to order them. The `index.json` status tells the UI which years are firm and which are projected, so it can label them.

## Checking the data

```
node scripts/validate.js
```

checks every season file in `data/seasons/` (and the sample in `docs/examples/`) against `teams.json`: known team and division ids, unique game ids, valid dates and statuses. It uses only Node's standard library.

## `stadium-facts.json`

Hand-kept facts per stadium, keyed by the stadium name in `teams.json`. Checked by `scripts/validate.js`.

| Field | Meaning |
|---|---|
| `sources` | `{ id: { name, url } }`, cited by id below |
| `stadiums[name].opened`, `capacity` | Year opened; usual NFL seating |
| `roof` | **Required.** `open`, `retractable`, `dome` or `canopy` (fixed roof, open sides) |
| `surface`, `surfaceDetail` | `grass`, `turf` or `hybrid`, plus the exact kind |
| `downtown`, `miles` | City centre named, and straight-line miles to it |
| `rank` | `{ usaToday, fanVote }`: USA TODAY 2024 rank and RotoWire 2026 fan vote (1 = best); `usaToday` null for a stadium too new |
| `reputation` | One sentence |
| `future` | `{ status, year, text, sources, roof, roofNote? }`; status `none`, `new`, `replacing`, `renovating`, `exploring` or `upgrades`. `roof` is **required** whenever status isn't `none`: the roof after the change (`open`, `retractable`, `dome`, `canopy`, or `tbd` when not announced) |
| `souvenirs` | `{ tickets, ticketNote, ticketSources, pins, pinNote, pinSources }`; `tickets` and `pins` are `yes`, `seen` (resale listings only) or `unknown` (not confirmed either way) |
| `unsure` | Fields to flag as unsure on the card |

Future plans change often: update `future` and `updated` when news breaks.
