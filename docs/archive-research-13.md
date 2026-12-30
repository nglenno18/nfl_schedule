# Batch 13 • Stadium configurations and image delivery

**Research checkpoint, December 29, 2026.** Main began at 7479e9d and advanced through [Round 13, PR #152](https://github.com/nglenno18/nfl_schedule/pull/152). The isolated research branch fast-forwarded to `1e88529fea95d79cfbceb83c9d1df8e39b140141` before the final inventory. [Pages](https://nglenno18.github.io/nfl_schedule/) returned the same index bytes as main at both checks. Final index SHA-256 was `35949cc0dfbd35711256af61e70d2b9d11e0d7e8c2ac2402aa76cccc4848ebd7`. Open PRs #102 and #106 remained independent. Preserve their changes at any future integration, especially the backlog. The owner authorized publication, merge and Pages deployment of this research. Image activation remains separate.

## What changed in the research

- [League gaps](batch-13/gaps.csv) ranks facilities without any general image first, then those with references alone, then remaining gaps by uncovered seasons and games. Columns with open years ignore nearest images. Delivery columns distinguish the four states. The names are the labels recorded in the schedule or reconciled bulk data, including historical aliases that can be stale.
- [Stadium-season detail](batch-13/stadium-seasons.csv) gives every observed site and season, counts, selected files and proposals. [Period inventory](batch-13/period-inventory.csv) separates 728 review intervals at recorded change checkpoints, interruptions or shifts in image evidence. An interval is not proof the facility was unchanged. [Checkpoints](batch-13/changes.json) include construction, uncertain transitions, tenant and naming changes. Check the angle notes before use.
- [Existing photo review](batch-13/photo-audit.csv) covers all 328 files including an alternate enlargement. It preserves the original caption or date precision and exact approved bounds, attribution, source and measured endpoint. All received selector, metadata and delivery screening. Individual historical and visual comparison is concentrated on the priority facilities. A metadata screen cannot establish a wider period. Of 177 units, 39 have focused or earlier period notes, 38 more have registry evidence to investigate and 100 have no detailed renovation review in this pass.
- [Proposed period records](batch-13/period-photos.json) use the existing archive schema with research fields. Filter on `status === "proposal-only"` for 12 proposals, eight reused sources and four new. A thirteenth Chicago comparison marked `rights-hold` is excluded. Each proposal is a supplemental match only when an existing general view is absent. Always retain the existing row, date, eligibility and event priority. [State Fair Park](batch-13/external-photos.json) is a separate derivative hold. No image files are included.
- [Source and holds log](batch-13/period-photo-holds-13.json) and [four Vanderbilt holds](batch-13/vanderbilt-holds.json) record leads and exclusions. [Programs and posters](batch-13/programs-and-posters.csv) isolates 46 program and 30 poster links plus 17 pending Batch 12 poster links. Linked artifacts and the 27 embedded program selections can overlap. Do not sum those lists or generalize event material. No new event searches.
- [Batch 11](archive-research-11.md) and [Batch 12](archive-research-12.md) remain intact. No stacking of six unactivated Batch 12 candidates, the Carson tile, alternates, advertisements or link proposals on top of main.

## Counts

The [machine summary](batch-13/coverage.json) splits the archive and modern data. These counts measure **general stadium-period eligibility** using the existing approved catalog, including period postcards at their approved precision. The proposed column is a scenario for independent review. The app is unchanged.

| Measurement | Main | With 12 proposals | Difference |
|---|---:|---:|---:|
| Physical units with any matching period | 92 | 93 | +1 |
| Units with no eligible period | 85 | 84 | −1 |
| Units without any general view or reference | 78 | 77 | −1 |
| All observed seasons eligible | 4 | 4 | 0 |
| Eligible stadium-seasons / 2,435 | 293 | 379 | +86 |
| Open stadium-seasons | 2,142 | 2,056 | −86 |
| Eligible assignments / 17,594 | 2,070 | 2,766 | +696 |
| Open assignments | 15,524 | 14,828 | −696 |
| Eligible completed assignments / 17,562 | 2,069 | 2,765 | +696 |

The four delivery categories below are mutually exclusive. Period and reference require a successful mobile decode of the selected endpoint. Failure means a qualifying file or reference failed twice in the test environment. It does not erase the historical approval. Missing means neither was selected. For the facility column choose the best state anywhere in the building, in priority order period, reference, failed, missing. For counts of facilities affected by any failure see the overlapping counts in the JSON.

| Mobile outcome | Facilities, before → proposed | Stadium-seasons | Assignments |
|---|---:|---:|---:|
| Matching period delivered | 87 → 88 | 258 → 344 | 1,843 → 2,539 |
| Dated reference only, delivered | 7 → 7 | 1,632 → 1,565 | 12,668 → 12,126 |
| No general photo selected | 78 → 77 | 231 → 214 | 991 → 854 |
| Delivery failure | 5 → 5 | 314 → 312 | 2,092 → 2,075 |

There are 35 eligible stadium-seasons with 227 assignments whose primary image failed. In all, 23 units have at least one failure. The 1922 Cubs Park proposal drawing suppresses a fallback and counts as no photo even though Wrigley has photographs in other years. No event-specific rescue or alternate URL is assumed. This measures availability in the general building catalog, not a promise that every interface shows that picture.

## Priority comparisons

Click the notes for source histories, visible features, limitations and both boundaries. Dates belong to the image. Ranges are inclusive NFL seasons and do not replace the date.

| Site | Capture and permissible comparison | Candidate seasons | Additional seasons / assignments |
|---|---|---|---:|
| [Soldier Field](batch-13/chicago.md) | 1988 north stands and colonnades only. Exposure day and release disputed | 1988–93 **held** | 0 / 0 |
| [Pontiac](batch-13/pontiac.md) | Feb 2006, after the Lions left. Replacement roof silhouette and units only | 1985–2001 | 17 / 137 |
| [Metropolitan](batch-13/pontiac.md) | 1963 baseball practice, then 1981 baseball grandstand | 1961–64 and 1965–81 | 20 / 153 |
| [Candlestick](batch-13/west.md) | Apr 1983 baseball towers and upper seating, Sep 2011 college bowl and board | 1979–85 and 2010–13 | 10 / 82 |
| [Tampa](batch-13/west.md) | Estimated 1976–79 from enclosed ends within USF’s decade, silhouette only | 1976–82 | 3 / 21 |
| [Arrowhead](batch-13/midwest.md) | Mar 2007 exterior before construction, Aug 2013 aerial after expansion | 1991–2006 and 2010–18 | 21 / 175 |
| [Lambeau](batch-13/midwest.md) | Dec 1998 panels, Apr 2011 pre-expansion facade, Jan 2017 atrium | 1995–2000, 2003–10 and 2016–22 | 14 / 120 |
| [Texas Stadium](batch-13/west.md) | Mar 2005 entrance and supports only | 2005–06 | 1 / 8 |

**Chicago remains open for 1981 and 1989–93.** September 6, 1981 had a dated 1988 reference on live mobile after Round 13. The spring 1980 scan and guides show ongoing work. The March 1990 aerial helps compare geometry but lacks confirmed reuse terms. All 1994–99 samples displayed the credited 1994 World Cup preview in both tested surfaces. Keep 1994–2001 intact and the replacement bowl separate. The JSON’s optional `includingHolds` column adds only the five Chicago years and 42 assignments if both problems are resolved. It excludes all other holds. The 1937 Wisconsin full scan and CSS framing worked, but the large file needs a separately approved and tested derivative before its two assignments can count.

## Denominators and boundaries

- Normalize archived results by recorded sites and explicit corrections, retain 16,492 distinct 1920–2022 records, and check the 25 unnamed rows against [verified coverage](verified-coverage.json). All are regular season. They remain outside the 16,467 named archive assignments. Preserve named sites even when coordinates are absent.
- Use [the modern audit](batch-13/modern.json) to join 1,127 recorded 2023–26 fixtures from the [bulk schedule](https://github.com/nflverse/nfldata/blob/master/data/games.csv) to the checked-in seasons. Every ordered matchup, round, week where available and recorded score must agree. Sixteen scheduled rows have no date. The Melbourne local date is one day later than the feed. Prefer 26 explicit project venue overrides, including the Tottenham/Jacksonville conflict. Another 63 agree with reviewed IDs. The remaining 1,038 depend on bulk venue evidence and have no independent confirmation here. Retain 32 scheduled fixtures separately. Exclude projections beyond 2026. Never assign a location from the home team.
- This yields 17,619 records, 17,594 named assignments, 630 postseason and 129 flagged neutral uses. Flags include the weekly companion, not a reconstruction of all historic neutral sites. Multiple tenants, alternate sites, defunct clubs, international, temporary and playoff uses enter by building and season only once, with all recorded games counted.
- There are 167 archive registry IDs plus nine more modern photo identities. Merge Akron’s Elks’ Field with League Park. Separate Kansas City’s 1955 double deck and Soldier Field’s 2003 bowl into distinct physical configurations. This gives 177 working units, subject to further facility research. Keep both Buffalo baseball grounds, both Highmarks, both Green Bay City Stadium buildings and the Milwaukee sites separate. 3Com and Monster Park stay with Candlestick. See [early venues](batch-13/early.md), [facility review](facilities-6.md) and [modern naming](modern-names-6.json).
- The historical selector returns 2,108 photographic cards including 70 with event photography, 27 program selections and eight drawings, with some overlap. Total illustrated cards are 2,135. The isolated projection yields 2,802 with photographs and 2,829 illustrated, up 694 because two Lambeau cards already have exact images. The event-aware selector offers 13,374 references, versus 13,425 when considering the stadium alone. Modern inventory uses eligible building IDs, date restrictions and the latest allowed earlier reference. It includes 19 general period assignments. Some UI paths request exact-only media. Six of 39 modern playoff raw names miss even though building references exist, four New Era Field, one Mercedes-Benz Superdome and one TIAA Bank Stadium. No selector fixes here.

## Delivery and activation blockers

[Browser results](batch-13/delivery.json) cover 308 generated files, 14 modern files and six built-in or alternate files. Chromium 143 emulated a 390 × 844 touch device at DPR 2, with no referrer and a workspace proxy certificate exception. 200 of 228 general files and 68 of 100 others decoded. For 60 failures, the repeated browser result was ERR_BLOCKED_BY_ORB without readable HTTP status. Some direct shell requests returned 429 or 403. Do not infer permanent outages. All 13 proposed or comparison previews separately decoded at 390 and 1280 CSS pixels with HTTP 200. [Nine uncounted alternative thumbnails](batch-13/delivery-leads.json) decoded for files associated with 1,648 otherwise failing assignments. Several are too small for enlargement. Recheck source, terms and rendering before substituting.

The [negative control](batch-13/replay.json) ran the unmodified builder against each isolated candidate. It correctly rejected all 13 unpinned intervals and the Wisconsin endpoint. Simply appending the 12 proposed rows in a disposable selector fixture changes out-of-period fallback selection on 490 assignments, including 321 different files and 169 different ranking years for the same file. The range start is not the capture year. All 75 pre-1985 Pontiac uses would acquire a replacement-roof fallback. The main projection holds current fallback choices fixed outside the proposals. Require a reviewed approach that separates interval matching from reference ranking and preserves precise dates, captions, credits and existing events before activation.

## Verification and next batch

Use Node 24 at the repository root. Run `node scripts/research-batch-13.mjs` and `node scripts/research-batch-13-replay.mjs` for deterministic checks. With `--write` each refreshes only its own research tables. Use `python scripts/research-batch-13-modern.py /path/to/games.csv` with the SHA-256 recorded in modern.json to verify the external join. Run `CHROMIUM=/path/to/chromium python scripts/research-batch-13-live.py` for the read-only Pages test. The optional WORKSPACE_PROXY_CERT flag is only for the managed test proxy. Recorded probes are a snapshot. Offline validation checks their consistency and does not repeat the remote requests.

**Next research batch.** Resolve the Chicago archive rights and date concerns first. Seek a licensed late-1981 bowl view, Pontiac’s original roof, and a 1998 [Vanderbilt](batch-13/vanderbilt.md) comparison. Follow with [State Fair Park](batch-13/midwest.md), [Franklin Field, Fenway, Detroit, Buffalo, Normal and Lakeside](batch-13/next-zero.md), then [early sites](batch-13/early.md). Review the pending Fenway proposal before sourcing replacements. Among the highest remaining gaps use the [Superdome, Buffalo, Cleveland, RFK and San Diego](batch-13/next-east.md) and [Los Angeles, Oakland, Miami, Milwaukee, Baltimore and Houston](batch-13/next-west.md) notes. Investigate RFK’s exterior silhouette independently of seating and surroundings. Continue independent date, view and rights checks for the remaining catalog. No individual-game searches.

### Check log for 1e88529

| Result | Checks |
|---|---|
| Passed, 12 repository checks | Node scripts build-period-photos, verified-coverage, test-archive-references, test-archive-11, test-archive-photos, test-verified-sites, test-results, test-stadium-history, test-stadium-route, test-period-media, test-historical-marks and research-batch-12 |
| Passed, three isolated browser suites | test-facility-evidence, test-archive-references-ui and test-period-media-ui using explicit Chromium. The default executable was unavailable. The earlier Batch 12 disclosure failure did not recur on this main. |
| Passed, four research checks | research-batch-13, research-batch-13-replay, research-batch-13-modern and research-batch-13-live. The live run covered 12 season samples on two surfaces with enlargement and attribution. |
| Expected rejection | All 14 staged records individually rejected by the unmodified builder as described above. Baseline builder passed. |
| Failed or unresolved | 60 mobile file decodes after retry. Six postseason alias misses. CPL browse 403, Getty preview unavailable, rights and exposure holds as logged. |
| Not run | Physical handset, other browser engines, signed-in owner flows, proposed app rendering, full unrelated application suite or deployment. |

No active catalogs, production code, local previews, games, stadium records or prior research were edited. Research commit `5fc9c53` and this release note leave production imagery unchanged. See the associated pull request and Pages deployment for release status.
