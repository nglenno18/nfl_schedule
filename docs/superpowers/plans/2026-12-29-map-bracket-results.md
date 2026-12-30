# Local implementation and retest plan

Base 5aaab7887909c2a4860a4c3d2ba1955173b746d3. Isolated checkout stadium on feature/2010-map-brackets-2193. The worktrees build-maps, build-cards and build-playoff branch from 48c20ad with the release checkpoint and approved review notes. Preserve the independent Batch 12 research. See the [design](../specs/2026-12-29-map-bracket-results.md) and [numbered backlog](../../../TODO.md).

1. Reproduce Fit and card loss during account initialization. Add tests for 2009–11, 2022–23, legacy links, historical sites, postseason and cancelled games.
2. Reconcile verified weeks with the existing archive by date and both clubs. Test the data before exposing it to the modern calendar. Reuse dated roster, site and rotation information.
3. Build the map, card and bracket changes in isolated worktrees. Register the styles and Super Bowl source records. Verify postseason formats on both sides of 2020.
4. Combine the work locally. Check phone and desktop renderings, calendar, filter and Visit round trips, owner-only routes, projections and data integrity. Recheck main and review the combined changes before the publication checkpoint.

## Reproducing the data check

Use the [nflverse games CSV](https://github.com/nflverse/nfldata/blob/master/data/games.csv) already used by the matchup archive. This build used SHA-256 `0694946870b7a3b92c2d9e41bbec39395ca4ac14610bce5a28b2aaf59e24edd2`. Run `python3 scripts/build-completed-weeks.py /path/to/games.csv --check` from the repository root. The CSV is an input only. The companion index stores week, offset time and neutral-site flags. Each record must match the archived season, date, round, teams and scores. January and February remain with the preceding season. A canceled game in 2022 counts only toward schedule structure. It supplies no result.

The calendar uses the existing period identities and building register through 2022. Its stadium filter accepts only registered links to today's map. The individual season maps retain earlier facilities. From 2023 the regular schedule files remain authoritative and the existing postseason scores determine which playoff dates can appear. The four neutral-site games in those 39 playoff rows include the January 2025 Vikings–Rams wild card.

## Combined checks

The code checkpoint is `6d58a89`. The archive, matchup, season and playoff model tests, sharing tests, playback regeneration, HTML asset stamps and schedule validation passed locally. For the UI, serve the checkout on port 8124 and set CHROMIUM to the browser executable. The test files below run with Python and Playwright. Use disposable storage and mocked accounts. The Batch 11 test used an inspected local JPEG cache via ARCHIVE11_PREVIEWS.

| Review | Targeted checks | Expected outcome |
| --- | --- | --- |
| 4D | test-archive-11-ui, test-2010-results-ui, test-history-access-ui | A delayed account response preserves selected public games, stadium stats and enlarged photos. Sign-out revokes owner access. |
| 9A–C | test-league-atlas-ui, test-atlas-gestures-ui, test-retro-modern-ui | Same league overview after a slow or fast pinch. All scheduled opponents are selectable without a permanent division strip. |
| 10A–B | test-why-card-ui, test-refinement-ui, test-record-notes-ui, test-matchup-ui | Dated membership, the return game, period evidence, Visit, Game Plan and the modern Bills rotation remain available. |
| 11A–B | test-playoff-tree.mjs, test-super-bowl-marks.mjs, test-playoff-tree-ui | Every winner reaches the actual next game. The center carries a single title and eligible edition reference. |
| 12A–C | test-completed-seasons.mjs, test-2010-results-ui, test-stadium-history-ui, test-results-ui | The cutoff is 2010. All matching results appear with correct byes, playoff dates, venues and private visit behavior. |

The 4D and mixed-range browser checks failed on the base and passed locally. Historical record notices timed out during a parallel run and passed individually at both widths. Physical device testing, private account sync, inline logo permissions and publication are pending. The period photo and franchise research files were left untouched.
