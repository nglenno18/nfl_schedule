# Where the schedule data comes from

`scripts/build-seasons.js` writes every file in `data/seasons/`. It uses only Node's standard library and free data.

## Real seasons (2023 to the current season)

From [nflverse/nfldata](https://github.com/nflverse/nfldata) `games.csv` and `standings.csv`, an open, community-maintained dataset that is updated during the season.

- **Week, date and kickoff** come from the CSV. nflverse lists times in US Eastern; the file stores the venue's local date and time with its UTC offset.
- **Week 18** dates and times are set by the NFL after week 17. Until then nflverse shows every week-18 game on one placeholder date and time, so the script leaves `date` and `kickoff` out for those games.
- **International and neutral-site venues** are a small table in the script (`VENUES`), checked against NFL.com's announcements, because some nflverse stadium ids for those games are wrong.
- **Results** are filled in for games that have been played. A season is `final` once every regular-season game has a result, and then gets `divisionFinish` from `standings.csv`.
- **TV networks** are enriched from ESPN NFL scoreboard broadcast listings with `node scripts/refresh-networks.js`. The script uses the US national listings and matches season, week, away/home teams and kickoff. Unlisted networks stay undecided; the Game Day displays show TBD. The daily and manual refreshes update listings, and score-only rebuilds preserve a verified network unless the kickoff changes.

## Projected seasons (after the current season)

Each team's 17 opponents come from the NFL's scheduling formula:

| Games | Opponents | Cycle |
|---|---|---|
| 6 | Division rivals, home and away | every year |
| 4 | A whole division in the same conference | 3 years |
| 4 | A whole division in the other conference | 4 years |
| 2 | Same-place finishers in the other two same-conference divisions | 3 years |
| 1 | Same-place finisher in the other-conference division it plays in the rotation two years later | 4 years |

The script copies each pairing from the nearest real season at the same point in the cycle, and swaps home and away once for every turn of the cycle in between (a pairing that met three years ago, or four for the other conference, meets again with home and away swapped). The 17th game's host conference alternates each year (AFC in odd years through 2028); the NFL has said this flips after the 2028 season, so from 2029 the NFC hosts in odd years and the AFC in even years. Each 17th game's explanation says which conference hosts that year.

Standings games are opponent slots until the previous season is `final`; after that, a rerun replaces them with real teams.

**Checks.** `--check` projects each real season from 2021 to now from the other real seasons and compares: all 272 matchups match every year (2022's cancelled Bills–Bengals game aside). The 2027–2030 projections were also compared with the Seahawks' and Titans' published future opponents, and match exactly. This holds as long as the NFL keeps a 17-game season and its current formula.

## Updating

```
curl -L -o /tmp/games.csv     https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv
curl -L -o /tmp/standings.csv https://raw.githubusercontent.com/nflverse/nfldata/master/data/standings.csv
node scripts/build-seasons.js --games /tmp/games.csv --standings /tmp/standings.csv --from 2023
node scripts/build-seasons.js --games /tmp/games.csv --standings /tmp/standings.csv --check
node scripts/validate.js
```

Run it weekly during the season for results, after the season for final standings (which resolves next season's opponents), and after the NFL's schedule release in May, when nflverse adds the new season's dates and times. Raise `--through` to project more years.

### Automatic updates

`.github/workflows/update-data.yml` keeps the data current on its own:

- **Scores, on game days only.** Every 30 minutes from 14:07 to 06:37 UTC (9 AM to 1:37 AM Eastern in the fall) it runs `scripts/games-pending.js`, which says whether any game in the site's data kicked off in the last 8 hours and still has no score. If none did, the run stops in seconds without downloading anything. Because it follows the real schedule, Thursday, Sunday and Monday nights, Saturdays, holidays and international morning games are all covered. nflverse refreshes every 10-30 minutes, so a final score usually shows on the site within about an hour of the game ending; GitHub can delay scheduled runs at busy times.
- **Everything else, daily.** At 11:07 UTC it always runs in full, for date changes, flexed games, final standings and the May schedule release.
- **By hand.** The Actions tab → "Update schedule data" → "Run workflow" always runs in full.

The builder projects through 2045 or ten years past the current calendar year, whichever is later. If the backtest or validation fails, nothing is committed. Otherwise any real change (not just the `updated` date) is committed to `main`, and GitHub Pages republishes the site.

## Past games for "My visits"

`data/past-games.json` holds results of games played at today's 30 stadiums
from 1999 up to the season before the first file in `data/seasons`. "My visits"
loads it only when a visit falls before that season, so an older visit can
still name the game played that day. Games are placed by nflverse's
`stadium_id`, so moved games and Super Bowls land at the right stadium. Past
results don't change, so it is rebuilt by hand only when the first season in
`data/seasons` moves:

    curl -L -o /tmp/games.csv https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv
    node scripts/build-past-games.js --games /tmp/games.csv
