# Stadium Season archive checkpoint

December 28, 2026 • Release branch `research/verified-venues-301-c047` • Isolated worktree `work`

The release starts at [13b5949](https://github.com/nglenno18/nfl_schedule/commit/13b5949e82bd9c7bfdc54bee09881146cf1d1376). PRs #123–125 established 9,490 annotations, the two discrepancy notices and versioned map data. This follow-up adds 301 game-specific venue citations in 41 seasons, with no changes to the original games, franchise identities, UI logic, access rules or media catalog.

The 297 regular-season and four postseason additions include 286 mapped games and 15 with a name only. The latter cover Edgerton Park and Lakeside Park (five each), West Side Athletic Club and General Field (two each), and Knights of Columbus Field (one). Of 116 games in 1926, 98 now have points, seven have only a name and 11 remain unresolved. Of 80 games in 1924, 68 have points, six have only a name and six remain unresolved.

## What is integrated

| Scope | Games | Mapped | Named outside the map or awaiting a precise pin | Venue unresolved |
|---|---:|---:|---:|---:|
| Archive, 1920–2022 | 16,492 | 16,269 | 122 | 101 |
| Regular season | 15,901 | 15,678 | 122 | 101 |
| Postseason | 591 | 591 | 0 | 0 |
| All games, 1940–1969 | 2,320 | 2,319 | 0 | 1 |
| Regular season, 1940–1969 | 2,275 | 2,274 | 0 | 1 |
| APFA, 1921 | 66 | 50 | 16 | 0 |

Rows overlap. The [season report](../data/history/game-coverage.json) and [decade, participant and media breakdown](verified-coverage.json) are computed from the runtime joins. Both rows and IDs in the original archive results are intact. The 9,892 unassigned venues at the baseline fell by 9,791. Of the additions, 9,448 have high venue confidence and 343 have medium confidence. The 301 new entries retain the research batch’s medium rating. Previous medium ratings include adjudicated conflicting accounts, reversed source order and score discrepancies. Each addition links to at least two source domains. Domains can share underlying research. Confidence concerns the site alone. It does not certify a particular coordinate, license or score.

The 2023–26 schedule uses its own game model. The separate research snapshot lists 1,029 proposed explicit sites for completed games in that model. Those feed matches have not been applied to the live schedule's venue override field, which also affects game presentation. No future game is treated as completed. Counts above exclude those seasons.

- [Franchise evidence](franchise-evidence.md) covers all 83 participant IDs with 116 events, 18 inactivity intervals and 38 departure or suspension notes. Exact dates, approximate dates and competing versions stay separate.
- [Facility evidence](facility-evidence.md) includes 43 profiles, dated capacities, name windows and improvements. New site observations come from specific games. Designated hosts are not necessarily tenants. Disputed designations and known neutral games are excluded from generated home spans.
- [Period media](period-media.md) provides 159 credited source links, including 39 logo and eight wordmark references. A dated photograph or program can identify a subject without establishing a game's location. The supplemental register documents 25 further image checks and retains the direct URLs and reuse notes for review. New media is link-only.

## Game identity and sources

[sites.json](../data/history/sites.json) registers facility aliases, game IDs and primary URLs. New `eventEvidence` entries include confirmations, confidence, and optional dated spelling, alternate-home link, neutral flag, disputed designation or played date. The lookup key remains the original date and ordered team IDs. Match by season, date, both clubs and final points where available. A venue claim must name the field for that game. Never fill a gap from a team, team city, tenancy or nearby games. Consult [review decisions](venue-decisions.json) for source disagreements.

- **1927 Yankees–Bulldogs** remains unpinned. [Pro Football Archives](https://profootballarchives.com/nflboxscores1/1927nfl014.html) and the [linescore compilation](https://media.eagles.1rmg.com/wp-content/uploads/2022/02/28130832/1927.pdf#page=3) differ on the field. The [campus paper](https://libraries.udmercy.edu/digital_collections/varsity_news_vn/1927-1928/vn_1927-10-05.pdf#page=6) is a pregame lead. Find a postgame report before resolving it.
- **1934 Brooklyn–Detroit** was postponed from Sunday October 21 to Monday October 22. The [Gridiron Uniform Database](https://www.gridiron-uniforms.com/GUD/controller/controller.php?action=teams-season&team_id=DET&year=1934) connects the dates and attributes the cause to the Detroit Free Press. The [Lions](https://www.detroitlions.com/schedule/1934/) confirm the Monday 28–0 result. [Pro Football Archives](https://www.profootballarchives.com/1934nfldet.html) and [Pro Football Reference](https://www.pro-football-reference.com/boxscores/193410220det.htm) confirm University of Detroit Stadium. Keep `1934-10-21-brooklyn-DET` for existing URLs and visits. The normalized date is October 22 and the schedule date remains available. Both notices respect the full selected range and its team, opponent, conference, division and venue filters.
- **1950 Los Angeles–Philadelphia** is the sole 1940–69 hold. [The game box score](https://www.pro-football-reference.com/boxscores/195010070phi.htm) gives Municipal Stadium. [The league linescores](https://media.eagles.1rmg.com/wp-content/uploads/2022/02/28134521/1950.pdf#page=3) and [Rams game notes](https://media.eagles.1rmg.com/wp-content/uploads/2020/05/16114300/RS2-at-Philadelphia-9-20-20.pdf#page=5) give Shibe Park. Look for October 8 reports in the Philadelphia Inquirer and Los Angeles Times. A printed program alone cannot resolve it.
- **1921 aliases** include the [National Park/Griffith Stadium building](https://ballparkmuseum.com/griffith-stadium/), the [Rochester ballpark on Bay Street](https://rochesterbaseballhistory.org/wp-content/uploads/2013/09/bielewicz-rochester-ballparks-9-30-13.pdf#page=13) and [Cubs Park](https://www.mlb.com/cubs/history/ballparks). The [1921 linescores](https://media.eagles.1rmg.com/wp-content/uploads/2022/02/28125842/1921.pdf) and [APFA results](https://www.profootballarchives.com/1921apfa-boxscores.html) include final scores even when the quarter breakdown is incomplete. The Cleveland nickname ambiguity uses the existing period alternative.
- Dated building names include [RCA Dome in 1994](https://www.pro-football-reference.com/stadiums/IND99.htm), [Trans World Dome](https://library.sfo2.cdn.digitaloceanspaces.com/publications/football/yearbooks/FSTLRMG-1998-los-angeles-rams-media-guide.pdf#page=274) and [Ravens Stadium at Camden Yards](https://msa.maryland.gov/msa/mdmanual/25ind/html/66stadf.html). Never collapse the original and later Green Bay City Stadium into one site.

## Provenance and reuse

Exact URLs stay with each game, profile, event or credit. The coverage report counts games by evidence domain. Season index links are located by date and participants. PDF fragments identify the relevant printed game listing.

| Source group | Use | Reuse boundary |
|---|---|---|
| Pro Football Archives and Pro Football Reference | Dated results and game logs | Facts and source links. No archive text, tables or screenshots bundled. |
| Eagles media archive, including Elias and PFRA research | Annual linescores and venue corroboration | Page links. No media guide or PDF redistribution. |
| NFL Skybox | Dated weekly schedule comparisons with the archive | Individual facts and references only. No tables or images reproduced. |
| Gridiron Uniform Database | Game dates, box scores and schedule changes | Dated factual checks. No field graphics, templates or uniforms reproduced. |
| Official team histories, team guides, institutional archives and contemporary recaps | Milestones, venue moves and exceptional games | Paraphrased facts and links. Underlying images and reports remain with their owners. |
| Commons, leagues, franchises, Hall of Fame and SportsLogos.Net | Period reference pages | Item credits and rights codes remain in the media register. No new image embeds. |

Only separately checked venue facts and citations are included. No permission for bulk reuse of the source publications is claimed. Newly registered venues and games use existing curated photographs where available and skip automatic image searches. Archive references link to their credited source pages. Review image rights before any additional display.

## Next research and handoff

1. Review the 76 flagged leads and 25 open holds in the private research checkpoint. The report lists all 101 unresolved IDs separately from 122 named games without a usable map point. Prioritize the Philadelphia and Detroit disputes above. Retain the two pre-existing Chicago assignments from 1920 pending independent review.
2. Resolve the Pittsburgh Forbes Field coordinate discrepancy, about 400 m, before replacing the existing pin. Confirm Canton and Buffalo playing surfaces from contemporary maps. International coordinates outside the current projection must not become domestic pins.
3. Review the separate modern feed joins, remaining franchise date disputes, rights for period images, and missing aerial, league-branding and historic map coverage.
4. Preserve PR #123’s map, bracket, access controls and combined timeline. The revised asset stamps cover the site registry, playback index and stadium history together.

## Reproduction

Run from the repository root. The linked data and tests work offline. Regenerating the initial media projection uses the private catalog described in the media notes.

```sh
node scripts/test-results.mjs --write
node scripts/stadium-history.mjs
node scripts/build-history-playback.mjs
node scripts/verified-coverage.mjs --write
node scripts/stamp-assets.js
node scripts/test-verified-sites.mjs
node scripts/verified-coverage.mjs
node scripts/build-history-playback.mjs --check
node scripts/stamp-assets.js --check
node scripts/validate.js
```

Serve the application on port 8124 for the schedule, notice, access, and playback tests. The franchise, facility and period-media tests create local servers. Browser checks use Chromium at 375 and 1280 px with external requests intercepted. These checks exclude physical devices, live authentication and remote media delivery.
