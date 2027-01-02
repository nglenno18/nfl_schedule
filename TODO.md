# Stadium Season backlog

## Matchup facts · feat/matchup-facts-a62c2 · 1c59e8f

- [x] Differentiate the host dots, summarize resolved standings opportunities and matches, and show postseason frequency with the seasons and records for each pairing. Verified 320px fit, mobile and desktop matchup interactions, all 496 pair records and schedule model tests.

## Compact rotation · feat/compact-rotation-a62c2 · 957b938

- [x] Highlight 2027 in the standings list, explain matching finishes, group rotation years by host and replace different-opponent rows with one host-colored timeline. Tapping reveals the actual pairing. Remove team Time Machine shortcuts from standalone game cards. Verified 320px fit, 375/1280px matchup and access checks, including mock owner. Local build.

## Selected matchup first · feat/selected-host-a62c2 · 462d657

- [x] Lead with the selected pairing, host and eligible odds for standings and 17th games. Keep full rotation below, including home and away assignments. Verified mobile and desktop, 2027 CLE–IND and CHI–CLE, later hosts without estimates, and a neutral site. Local checks passed.

## Projected cells · feat/conditional-cells-a62c2 · 7521b9f

- [x] Restore division cells for distant 17th games. Keep percentages for ordinary standings and 17th games in the following season after every team has played 12 games. Verify the 2027 Cleveland–Chicago and Cleveland–Indianapolis estimates and 2031 division cells in both searches.

## Default search window · feat/range2045-a62c2 · 1dbaea5

- [x] Default to 2026–2040 and extend projections through 2045, including scheduled rebuilds. Verified mobile startup, saved and explicit ranges, all 36 modern seasons, and 2021–26 schedule backtests.

## 17th-game host · feat/host17-a62c2 · 1e40e47

- [x] Identify the 17th-game host in both stadium and opponent results and timeline headers. Verified CLE in 2027 and CHI in 2031 in Chromium at 320, 360, 390 and 1280px, including shading and conditional pairings. Host and rank tests passed.

## Same-place search results · feat/rank-shading-a62c2 · c3fb2c0

- [x] Keep conditional results in both map searches after every team has played 12 games. Tint below 25%, deepen at 5% or less and distinguish disjoint records from simulated long shots. Only the active season informs next year. Verified in isolated Chromium at 390px light and 360px dark including CLE–CHI (21%), clinched, long-shot and eliminated pairs. Rank search and playoff tests passed. Verified locally before PR submission.
- [x] One short path to a shared finish inside the matchup card with one line per team and needed rival results. Verified both directions for Cleveland and Chicago. Omit the example when a short sufficient path is unavailable.

## Cheer Chart and map controls · ui/cheer-map-04d48 · 7b0022c3

- [x] Isolated Chromium checks passed for 0, 1, 6 and 7 relevant games, expansion and map switching in light and dark at 320, 375, 412 and 1280 px. Deployed via #163.
- [x] Compact map controls on ui/compact-map-04d48 from 65b3e218. Isolated Chromium checks passed for 36px height, alignment and switching at 320, 375, 412 and 1280px in both themes. Pending publication.
- [ ] Resolve misleading All games label for team-filtered venue counts. Houlihan’s in 1996 had eight regular-season games including one Packers visit.
- [ ] Review display rights and coverage for Tampa Bay’s Bucco Bruce through 1996, the flag starting in 1997 and Super Bowl XXXI artwork for the 1996 bracket.

## Review 19 · Linked division wheel

19B–E were design studies. 19F–G approved the linked rings and curved labels. 19I requests release and supersedes 19A’s starting view when the active teams share a division. Isolated build in `release-rotation` on `feature/linked-rotation-2193` from #161 at `49e148bc`. Main, live homepage and wheel script matched on entry.

### What to test

Use 320, 375, 412 and 1280 px. Start in Explore → Division Rotation in 2026.

- [x] **19I.1 · Initial division.** Try Chicago, Chicago with Green Bay, Buffalo, mixed divisions and no selection. Follow one unambiguous division from Your Teams. Favorites alone should not select one. Change the division or clear it, then reopen. The underlying filters must stay intact. The tour stays neutral.
- [x] **19I.2 · Year control.** Follow NFC North. From 2026 to 2027 the inner ring moves from NFC South to NFC West and the outer from AFC East to AFC West. Reverse, drag either ring, or use arrow keys. Keep curved labels upright and return to the same division.
- [x] **19I.3 · Matchups.** Expand the full divisions and same-place games. Check host repeats, 2026 Jaguars at Bears, unnamed projected slots, no 17th game in 2020, the 2022 cancellation and the return-year list.

### Local verification

- **Pass · 19I.1–3.** Chromium at all four widths opened on NFC North for CHI and CHI+GB, AFC East for BUF and All divisions for mixed or empty selections. Overrides stayed local. Touch dragging, keyboard reversal at both year limits, home and away lists, return years and recovery after a missing 2030 file passed. The 27-season model, all 216 division-seasons, archive rotation, intro and asset checks passed.
- **Retested.** Corrected the neutral 17th-game explanation, restored keyboard focus and return-year navigation, and separated the away and home names. The jump to 2030 now starts a new six-year comparison there.
- **Release checkpoint.** Owner approved publication, merge and Pages deployment for the linked wheel tested at local commit `7750f7d`. Check the PR and Pages run for the release result. Physical devices untested.

### Deferred work

- [ ] **19I.4 · Existing tour badge.** The full tour UI check fails on slide 2. The sign-in number extends 2 px above its frame at 375 px on both main and the branch. Keep the assertion. The isolated slide 3 checks passed at all four widths with no division selected.
- [ ] **19H · Division history. Backlog only.** Keep the season arrows for one-year steps. Add a compact, optional “Division history” control with previous and next arrows that jump to changes in the division. Start with the 2002 realignment. From NFC North, step back to the final NFC Central season (2001). Show the four clubs that stayed together and Tampa Bay joining NFC South. Explain the shift from eight division games to six for each of the four continuing clubs. Next returns to the modern alignment. Restore the original season on exit.
  - Reuse the dated roster lookup and comparison in `js/results.js` and `js/match-alignment.js`. Verify against the NFL [2001](https://www.nfl.com/standings/division/2001/REG) and [2002](https://www.nfl.com/standings/division/2002/REG) standings. Show actual era names, members, departures and arrivals. For divisions assembled from several others, show the split instead of assigning an arbitrary predecessor.
  - Separate research follow-up for older schedule rules and explanatory text. Use documented formats or observed matchups and label uncertainty. Never carry the modern rotation or the 17th game backward. No historical control or production changes authorized.

## Review 19 · Same conference starting view

Owner approved 19A for both the tour and the regular view, including when a team is selected. Local build in `build-eras-19` on `feature/eras-19-2193` from #160 at `f329ab4`. The live homepage matched main. Preserve stadium card news and the Round 18 release record. Publication, merge and deployment remain separate.

### What to test

- [x] **19A · Same conference.** Open Division rotation → Same conference in 2026 on a phone and desktop. Try no team, Chicago and Buffalo separately. Expect All teams, all eight division rows and no expanded matchups. Choose a division or team, switch rotation tabs, clear the selection and reopen. Only deliberate choices in the dialog should focus a division. Keep the main schedule filters, wheel views and playoff bracket intact.
- [x] **19A · Guided tour.** Advance to Division Rotation with Green Bay as the example team. Expect all eight rows collapsed and the standings explanation highlighted. Continue to Playoff Picture.
- **Baseline · Pass with no team, fail with an inherited division.** On #159 at 412 and 1280 px, no selection showed eight collapsed rows. Chicago showed only NFC North expanded. Buffalo showed only AFC East expanded. All teams restored the eight collapsed rows. The live tour used NFC North because the tour starts with Green Bay.

### Round 19 local results

- **19A · Pass.** Reproduced NFC North opening in both tests on #160. With the fix, the tour and Same conference opened with All teams and all eight divisions collapsed at 320, 375, 412 and 1280 px in Chromium. Checked Chicago and Buffalo filters, no team, 2020 before the 17th game, manual choices, switching tabs, clearing, reopening and all eight tour steps. Confirmed the highlight surrounds the standings explanation at 412 and 1280 px.
- **Regression checks · Pass.** Both wheels still inherit the schedule division. Explicit choices take precedence until the dialog closes. Verified return-year recovery, keyboard and touch controls, 27 seasons of rotation data, tour navigation, stadium news and asset versions. Independent review found no material issues.
- **Untested.** Physical devices, account sign-in and production behavior of 19A. The previous 18C, 18E and 18F items remain open.
- [x] **Publication approved.** The owner approved publishing 19A and opening a PR. Rechecked main at `f329ab4`, the live homepage, the shared backlog and open PRs. The tested app and browser tests at `c127af1` are unchanged.
- [ ] **Release.** Verify the published files and PR checks. Obtain separate merge and automatic deployment approvals before changing main.

## Stadium card · News from this era

- [x] Add the reviewed newspaper icon and count to stadium summaries with documented activity. Keep the dated list, story text and sources inside the expanded stadium card below the photo and facts. Preserve the Round 18 map borders, calendar game stories and franchise timeline. Check split venues, repeated tenures and cards without news.
- [x] Local build `63293f0` on `feature/stadium-era-news-6f58` from #159 (`97ae73e`). Verified 17 sourced stories across 21 stadium links. Tested touch and keyboard at 320, 375, 412 and 1280 px. Confirmed 28 pre-1990 map frame cases, existing game stories, a scroll preview followed by Game details, and 1995 Chicago back to Wrigley Field. Tested imagery with a cached postcard and the unavailable-photo fallback.
- [x] Owner approved publication, merge and Pages deployment after checks.
- [ ] Verify the published PR, merge result and live Pages assets.

## Review 18 · Guided tour, map frames and division rotation

Build on `feature/eras-18-2193` in `review-eras-18` after local review. Verified #158 at `bfd8360e` as the main branch tip and matched the Pages homepage before building. Preserve open work on #106 and #102, the Round 17 release record and concurrent archive research. Keep build, publication, merge and deployment approvals separate.

### What to test

Use a narrow phone (320, 375 and 412 px) and a 1280 px desktop. Compare the same team and season before and after each fix.

- [x] **18A · Tour.** Open the introduction and go to Your starting lineup. All four controls, including Playoffs, and their highlight rings should be visible together. Recheck Back and Next, the three opening examples and the Division Rotation step. Baseline failure at 375 × 812 on #157 and #158.
- [x] **18B · Pre-1990 map edges.** Select Green Bay in each decade from the 1920s to the 1980s. Check the frame where it meets the map, including all corners, Fit, League and a game selection. Keep canvas dimensions, map scale, controls and interaction unchanged. Compare 1989 with 1990 and check the 2000s separately.
- [ ] **18C · 1990–99 stadiums and logos. Backlog only.** Follow up on 13F and historical visual identity. Audit unknown or misidentified game venues, missing period venue imagery and absent or incorrect team marks separately. List gaps by year, team and stadium, prioritize verifiable fixes and keep dated sources. Respect renovations, relocations and alternate home venues. Do not infer a game site from a team’s usual home or substitute a modern logo. No research or asset changes in this round.
- [x] **18D · Division rotation.** In 2026 with no team, open Division rotation. The two thin rings show all divisions without a highlight. Reopen to trade inner and outer positions. The AFC stays red and the NFC blue. Tap AFC South at NFC North to see four ranked games. Tap Next 2030 for separate rosters until 2029 standings decide the pairings. In AFC vs NFC, tap either ring to see the home and away splits. In Same conference, tap NFC North’s Home cell in 2030 to see NFC South hosted twice in a row. Check full meeting years and return to the same selected team after switching tabs.

### Baseline and design history before build approval

- **18A · Fail at 320 and 375 px, pass for the four buttons at 412 and 1280 px.** In the tour preview, two single-line labels need 363.55 px including their gap. The available row measures 296 or 351 px on smaller screens. The right button extends 55.55 or 0.55 px past the preview. At 320 × 568 the fourth explanation also falls below the fold. Let the labels wrap inside the preview and give the short-screen guide enough room. Keep the real controls and all four numbered highlights. The full browser test still describes the old eleven-step tour, so align its later assertions with the current eight-step flow during retest.
- **18B · Fail.** On a 412 px phone the early canvas spans 388 × 315 px. The 380 px calendar introduces an abrupt 4 px navy edge on each side. The location label also overlaps the bottom of the year badge. Carry the frame through the seam without changing layout or map scale and clear the year label. Preserve the later themes.
- **18C · Deferred by owner.** No archive, mark or venue changes are authorized in this review.
- **18D · Design review.** The eight projected 2030 standings pairings make two four-division loops. An arrow runs from visitor to host. NFC North hosts NFC South and visits NFC East. NFC West is the four-game matchup. Keep real pairings, team finish and year navigation distinct. No rotation UI implementation approved. The two in-conversation concepts support tapping or rotating divisions and stepping between the 2027–36 projections. The paired version shows both conferences, while the single version switches conference at its center. All 80 division-season home and away assignments match the repository. Tested both previews from 320 to 736 px, including selecting divisions and changing seasons.
- **18B · Measurements for retesting.** Across 216 baseline states, recorded the route, League, Fit and game variants for nine seasons at four widths. Preserve the pre-1990 route canvas sizes of 296 × 315, 351 × 315, 388 × 315 and 1120 × 425 px at 320, 375, 412 and 1280 px respectively. Retain the existing map extents and keyboard focus ring. The location label overlaps 3–6 px of the year badge. In Green Bay’s 1975 opener at 412 px, also check the Milwaukee and Bloomington labels.
- **18D · Nested wheel option.** The owner suggested concentric rings. In the concept, align all four NFC and AFC division pairs at once. Tap a division to keep it at the top, then step the year or switch between four-game rotation and the same-place 17th game. Keep the two same-conference standings games in a separate expandable row. All 160 combinations of season (2027–36), division and mode were checked against the project schedule. In 2030 the projected NFC North draws the AFC East and visits the AFC South for its same-place game. Use season data for angles and hosts, since the movement varies. Concept only.
- **18D · Comparison after feedback.** The earlier wheel separated the season from the next meeting, muted other conference labels and left the highlight ambiguous. Compared rings with a hosting grid and football play diagram. All three matched the 80 projected division-seasons at the data level. Never assume hosts alternate. NFC North is projected to host NFC South in 2030 and 2031 and NFC East in 2032 and 2033.
- **18D · Owner decision.** Keep the wheel, make both rings thinner and remove the hypothetical finish selector and projected rankings. Keep all division names legible and both years together. Redesign same-conference play so the four-game rotation and the two standings opponents are easy to distinguish, including repeat home assignments. Show the basis for the same-place games without guessing team outcomes.
- **18D · Superseded concept.** The three-position version passed 400 projected assignment checks, but it assumed NFC North when no team was selected and slid labels between slots. Owner rejected that motion. Keep the six-season comparison and the ability to follow a selected matchup.
- **18D · Neutral state and rotation.** With no team or division selected show both conferences and no default highlight. Let users explicitly follow a division or return to league view. The wheel must turn as a unit under the finger and when advancing seasons. Preserve each matchup through the turn and derive hosting from season data.
- **18D · Same conference.** Retire the six-pair same-conference wheel. The proposed tables put the full rotation and each same-place assignment on one line per division. Tap a division to see the team splits or an opponent to see six seasons. Team splits matched the local 2027–36 projections for all 32 teams. Chromium checks passed at 320, 412 and 736 px. Design review only.
- **18D · Interconference feedback.** Keep the division overview free of individual team rows until a matchup is selected. Keep the two home and two away split and return season. Use Stadium Season’s typography, division labels and host and visitor roles in both views.
- **18D · Preview only.** Both interconference views now use division-only controls, navy badges with gold conference initials and color-coded division stripes. The 17th game marks the host in the center and shows Away and Home columns. Preview checks passed for 160 division selections and 80 wheel alignments over 2027–36. Checked return seasons and restoring the same-conference team selection. Inspected widths of 320, 412 and 736 px. No app build or release.
- **18D · Ring order proposal.** The owner meant red for AFC and blue for NFC. Keep those colors when alternating which conference is outside on each opening. Hold the order through year changes, division picks, tab switches and redraws. Outer position carries no hosting meaning. Actual app openings and persistence across reloads are untested.
- **18D · Team details.** Tapping a division matchup should reveal the actual teams. Show named games when available, including home and away. Where standings are unresolved, list the two divisions’ teams separately and label the deciding season. Do not assume a finishing order. Tap again to collapse.
- **18D · Preview checks passed.** Checked 504 selections for 2023–36 against the schedule. All 1,984 named or projected games matched the designated home and away teams. Unresolved standings showed both divisions without assigning opponents. Tapping either ring opened and closed team details at 320, 412 and 736 px in both ring orders. AFC stayed red and NFC stayed blue. App implementation and live retests await approval.

### Round 18 local results

- **18A · Pass.** The Playoff standings button and all four numbered markers now fit. The 320 and 375 px layouts have 12 px clearance. Verified the three opening stories, Back, Next, Division Rotation, Playoff Picture and Cheer Chart, Game Day and subsequent controls across all eight steps at 320, 375, 412 and 1280 px. After a startup timeout, the test waits for the asynchronous welcome screen for up to 20 seconds. The full rerun passed. The tour opens the same-conference view and highlights the standings rule. Its selections and ring order are isolated.
- **18B · Pass.** Measured 216 route, League, Fit and selected-game states against the baseline. No changes to canvas dimensions, map projection, calendar position or zoom controls. Checked the painted frame and caption clearance across 28 early map layouts. The 1975 Milwaukee stadium caption clears League at 320 px, and Bloomington clears the location label. The gesture suite passed.
- **18C · Deferred.** No changes to stadium research, schedules, logos or other assets in this build.
- **18D · Pass.** Across the 2010–36 schedule, 992 rendered division selections matched 4,095 distinct named or assigned games. All 240 selections with unresolved standings displayed separate rosters. No guessed finishes. The canceled 2022 Bills at Bengals game remains absent from the splits and is explained. The 17th game is unavailable before 2021.
- **18D · Interactions.** Chromium at all four widths covered taps, collapse, selection, home and away, repeat hosting, return years and a change of era. Checked touch rotation at 412 px and arrow navigation, focus through a host change, reopen and reload on desktop. Ring order alternates per browser tab with a memory fallback if storage is blocked.
- **18D · Review fixes.** A premature tap could reach an uninitialized ring. A missed 2030 download could leave the return list stale after retry. The picker could capture year-navigation arrows. Delayed load, failed preload, successful retry and keyboard checks now pass. Affected controls stay hidden until the first schedule loads. Gaps are labeled until recovered.
- **Regressions · Pass.** Modern planning retains ten CHI visits to Green Bay and ten rows in 2027–36. The mixed 2009–11 range, brackets, Why They Play, stadium expansion and Visits passed. Thirteen Node checks passed, plus playback and asset stamp verification.
- **Untested.** Physical devices and real account sign-in. Chromium tests used desktop and emulated mobile views.
- [x] **Publication approved.** The owner approved publishing the Round 18 branch and opening a PR. The tested app and tests at `e849cf8` are unchanged. Main is still `bfd8360e` and the shared backlog matches the reviewed base. Keep #106 and #102 separate.
- [x] **Release.** [PR #159](https://github.com/nglenno18/nfl_schedule/pull/159) at `b6af13cf` passed [Historical archive checks](https://github.com/nglenno18/nfl_schedule/actions/runs/52832851027). After separate merge and deployment approvals, the verified branch merged into `bfd8360e` as `97ae73e5`. [Pages deployment](https://github.com/nglenno18/nfl_schedule/actions/runs/52837097072) succeeded. The merge, published branch and tested local build have the same tree. The live homepage and eight updated CSS and JavaScript files matched byte for byte.
- [x] **Live 18A · Pass.** In the public tour at 320, 375 and 1280 px, all four controls including Playoff standings fit with aligned highlights. Back and Start tour worked. The 2026 rotation step showed the 2025 division rank explanation.
- [x] **Live 18B · Pass.** Green Bay in 1926, 1935, 1945, 1955, 1965, 1975 and 1989 retained the baseline sizes and continuous frames at all four widths. Rechecked the 1975 Milwaukee and Bloomington labels at 320 and 412 px.
- [x] **Live 18D · Pass at 375, 412 and 1280 px after load.** Checked red AFC and blue NFC, alternating outer rings, 2026 team matchups, 2030 unresolved rosters, home/away splits, consecutive hosting and the 2020–21 transition. Verified touch rotation at 412 px and keyboard controls and reload at 1280 px. At 320 px, tapping AFC South at NFC North opened all four correct team pairings. The remaining 320 px checks were blocked by 18F.
- [ ] **18E · Startup tap · Fail.** On a cold 2026 load, tap Division rotation while team data is pending. The enabled button should open once ready or indicate that it is still loading. The first tap can be lost. Reproduced at 320 px on both #158 and #159 by delaying teams.json. Retapping after the schedule appears works. Retest with a delayed response and a normal load in the next approved build.
- [ ] **18F · Narrow phone outside the tour · Fail.** At 320 × 568 in mobile Chromium, the main Playoffs button extends to 376 px and the rotation dialog inherits the wider layout. Reproduced on #158 and #159. A shifted viewport clips the heading and interferes with automated taps. Keep the page and dialog within the screen, then recheck both buttons, touch targets and all three rotation views at 320 px. Preserve the passing guided tour.

## Review 17 · Eras calendar spacing and placement

Review in `review-eras-17` on `review/eras-17-2193` from #157 at `1a298ba9`. Main and the live Pages homepage match. Preserve the Round 16 release record, concurrent research and separate approval steps for build, publication, merge and deployment.

### What to test

Check below the stadium map on mobile and desktop. Use Green Bay 1992 first, then select Milwaukee County Stadium in Game venue. Compare 1926 alone with 1926 reached through the season picker in a range.

- [x] **17A · Legend.** Remove the small home, away and neutral explanation row in Eras. Preserve the individual game prefixes and accessible labels, including disputed and unknown designations.
- [x] **17B · Game position.** Make the Game 1 of 16 row very short. Keep previous and next game, match count, the three Milwaukee highlights, horizontal scrolling and independent stadium era controls.
- [x] **17C · Placement.** For one selected team, keep the calendar directly under the map and above the stadium controls and card even when browsing a season within a range. The owner confirmed the range was the triggering setup. Preserve the separate league grid and current filters.
- [x] **17D · Selected stadium cards.** On the modern stadium map, pick Kansas City, Denver and Dallas. Keep Moving out 2031 beside → Dome or → Retractable on one line. Match the collapsed height of AT&T Stadium without increasing Dallas’s height. Keep content-width tags, thumbnails, current stadium facts, team identity and expand controls. Verify mobile and desktop with loaded and unavailable photos.

### Baseline on #157 and retest criteria

Live signed-out Chromium review at 412 px with touch emulation and 1280 px desktop. No browser errors. The owner confirmed the 1926 range case.

- **17A · Fail.** The legend adds 26 px in Green Bay 1992 and wraps to 42 px on a phone in Green Bay and Chicago 1926 when the disputed designation appears. Retest with no legend and keep home, away, neutral and disputed status on the applicable game itself.
- **17B · Fail.** The game controls measure 45 px on the map and 44 px in the range layout. Target a 28 px single line with wide arrows, no overlap and visible keyboard focus. At 1992 default text size, this and removing the legend should save about 43 px. Leave stadium controls full size.
- **17C · Fail in a range.** Green Bay’s 13 games and Chicago’s 16 appear above the stadium when 1926 is the only year. Selecting 1925–27 and stepping to 1926 sends the same 13 Green Bay games below the stadium. The layout uses the number of selected seasons. The 22-team 1926 schedule correctly uses the separate grid. Retest one team in both paths, including transitions back and forth and a venue or opponent filter.
- **17D · Fail.** The owner screenshot shows stacked badges. In Chromium at 412 px with local thumbnail fixtures, both tagged cards measure 110 px versus 67 px for Dallas. The grid places each tag in its own row and each full venue name wraps. Proposed collapsed labels are Arrowhead Stadium and Empower Field where space is tight. Keep full names in the expanded and accessible labels. Recheck 320, 375, 390, 412 and 1280 px, including the longest roof label. Keep the existing stadium list and Visits intact.
- **Regression checks.** Separate placement from full-season filtering in `js/historical.js` and `js/season-travel.js`. Preserve all 16 games with three Milwaukee highlights in single-season 1992 and the existing filtered results for multi-year selections. Cover the 2009–11 Chicago range with Green Bay and Detroit, modern results and projections, game deselection and linked stories. Update the existing layout and control-size tests with the approved expectations.

### Local checks on Round 17

The owner approved building 17A–D and merging through a PR. The [implementation plan](docs/superpowers/plans/2026-12-30-eras-17.md) and local changes are on `feature/eras-17-2193` in `review-eras-17`. Tested code at `a6a2f30` against `1a298ba9`. Main and the live homepage matched at the pre-publication check.

- **17A · Pass.** The legend is gone in the inline and league calendars. Individual game prefixes and accessible labels preserve home, away, disputed, neutral and unknown status. Checked Green Bay 1926 and Philadelphia on Dec 3, 1939.
- **17B · Pass.** The 28 px game row touches the calendar. Arrows remain 44 px wide and the stadium controls are at least 44 px tall. In 1992 all 16 games remain scrollable, with three highlighted in Milwaukee. Selecting the Nov 22 trip to Chicago keeps the venue filter.
- **17C · Pass.** Choosing 1926 in 1925–27 places Green Bay’s 13 games under the map. Filtering to Chicago leaves three. Chicago in 2009–11 retains both opponents and four 2009 games after paging to modern results and back. The league grid remains separate.
- **17D · Pass.** Kansas City and Denver show the two tags side by side at 320, 340, 360, 375, 390, 412, 480 and 1280 px. Measured the summaries independently of desktop grid stretching. They match Dallas within 1 px with thumbnails and without. Only selected map cards use the short names where needed. Opening restores the full name, also exposed to assistive technology while closed.
- **Regression checks · Pass.** The calendar, navigation, league map, game selection, in-card stories, sources, modern planning, years with results and account transitions passed in Chromium. Chicago at Green Bay still shows ten projected trips and rows in 2027–36. Verified 17 archive and model checks, the intro and Packers parks tests, game story export, period photos, playback index, JavaScript syntax, asset versions and whitespace. Independent review identified the intro fixture regression and a grid measurement gap. Both were fixed and rechecked.
- **Simulated owner · Pass.** At 412 and 1280 px, verified the tagged cards with City history links, the 1926 Chicago and Green Bay calendars, the 22-team grid and the 1992 Milwaukee filter. The three opening tour cards passed at 320, 375 and 1280 px.
- **Carried to 18A · Guided tour.** Fixed locally in Round 18. At 375 × 812, `scripts/test-tour-ui.py` fails on the starting lineup because the Playoffs button extends outside the frame. Reproduced identically on #157 and Round 17. The later slides were not reached by this test.
- **Untested.** Physical phones and real sign-in. Local tests use Chromium, simulated accounts and image responses. Live checks used the public site and actual stadium images.
- [x] **Release.** [PR #158](https://github.com/nglenno18/nfl_schedule/pull/158) at `c5d5c7b3` passed [Historical archive checks](https://github.com/nglenno18/nfl_schedule/actions/runs/52696220032). The owner approved the merge and separately authorized automatic deployment. The verified PR merged into `1a298ba9` as `bfd8360e`. [Pages deployment](https://github.com/nglenno18/nfl_schedule/actions/runs/52696290265) succeeded. The tested, published and merged trees are identical. The live homepage, three changed stylesheets and four changed scripts match the release byte for byte. Local release record on `review/release-158-2193` in `release-158`.
- [x] **Live 17A–C · Pass.** Signed-out Chromium at 412 px with touch emulation and 1280 px desktop. Both 1926 teams tested directly (Green Bay 13, Chicago 16) and Green Bay within 1925–27 kept their schedule under the map. The legend is absent and the 22-team league grid is separate. Green Bay 1992 retained 16 games and three Milwaukee highlights. The 28 px control moved to Chicago on Nov 22 and both season endpoints without losing the filter. Stadium controls remained at least 44 px tall.
- [x] **Live 17D · Pass.** All three 960 px photos returned HTTP 200. Kansas City, Denver and Dallas summary heights measured 55, 55 and 56 px at 412 px and 48 px each at 1280 px. The move and roof tags sat together. Tap or click exposed both full stadium names and stats. No browser errors.

## Review 16 · Eras calendar feedback

Review started on `review/eras-16-2193` in `review-eras-16` from #155 at `a7b8537c`. Owner approved the [Round 16 local build](docs/superpowers/plans/2026-12-29-eras-16.md) on `feature/eras-16-2193`. Keep publication, merge and deployment approvals separate.

### What to test

On phone and desktop, choose Green Bay in Eras for 1992. Compare the game row below the map with #154, first with All venues and then Milwaukee County Stadium in Game venue.

- [x] **16A · Layout and interaction.** Restore the #154 compact game row, Game date and team at left. Remove the new top bar and side arrows, retain separate stadium navigation and keep the existing swipe behavior.
- [x] **16B · Preserve the season.** Keep all 16 games scrollable. Highlight Nov 15, Nov 29 and Dec 6 in Milwaukee. Confirm the Nov 22 trip to Chicago remains accessible without losing the filter. Preserve stadium controls, compact sources, deselection, modern planning and concurrent research.
- [x] **16C · Game stories.** Tap the book-marked Oct 23 game for Green Bay in 1921 and the Dec 8 championship for Chicago in 1940. Open the story with one expanded stadium card inside it. Check score, venue, stats, sources, Visit and Why They Play. Tap again to deselect. Compare with Sep 17, 2000 in Green Bay, which should keep the regular Lambeau Field card.

### Baseline and decisions

- **16A · Baseline fail.** The live #155 homepage matched main. In Chromium at 412 and 1280 px the All venues calendar grew from 118 px in local #154 to 146 px in #155. The 36 px header and two 44 px side arrows left room for three complete games on phone and eleven on desktop, the same counts as before. The owner requested the earlier layout with separate stadium controls.
- **16B · Baseline pass.** With Milwaukee selected, #154 left only three games and no horizontal travel at either width. #155 keeps all 16 games scrollable. Preserve #155's matching and stadium behavior when revising the presentation.
- **16C · Baseline fail.** The map does not attach a story to a game. The September 2000 Eagles–Packers screenshot is the reference for a normal game and its Lambeau Field card. It has no linked story.

### Local retest at `9190408`

- **16A · Pass.** Game date and the team stay pinned as the row scrolls to the end at 320, 412 and 1280 px. Date columns returned to 76 px on phones and about 85 px on desktop. Game controls are below the row. The stadium name, dates and stadium arrows retain their own line, including at the 1999–2000 change.
- **16B · Pass.** Milwaukee opens at game 10 of 16. Only Philadelphia, Tampa Bay and Detroit are gold. Game 11 in Chicago remains selectable, and both season endpoints are reachable without clearing the filter. Adding Detroit leaves all 16 games and one highlight. Chromium touch swipes and a horizontal desktop wheel moved the row.
- **16C · Pass.** The first tap opens the linked story and the existing stadium card together. Verified Hagemeister Park, Griffith Stadium and the 1936 championship at the Polo Grounds. Also exercised game list, bracket, keyboard, game controls, attribution links, deselection and the ordinary Eagles 3–6 Packers card. Review caught two regressions. Switching Houston from 2002 to 2010 and back now leaves a preview unopened. Game details followed by League → Fit retains the opened story.
- **Story scope confirmed by owner.** Only games with their own story qualify, including all seven exact matches in the [franchise research](docs/franchise-stories-01.md#how-to-review-the-data). Those narratives and 21 existing league debuts match canonical game IDs. Games mentioned for context stay unmarked. The owner included the six narratives described as editorial proposals in this build. Research files and owner permissions are unchanged.
- **Coverage.** A 390 px touch sweep opened and deselected all 28 games with a single stadium card. The registry offers a venue preview or dated reference image for 25. The 1921 Hagemeister Park story now includes a link to the Neville Public Museum photo from 1921 or 1922 through #156. Triangle Park (1920) and Universal Stadium (1930) still need imagery.
- **Verification.** 17 Chromium suites and 17 Node checks passed. The photo test in `a6383e8` verified the nested viewer and credits at 320, 412 and 1280 px. The results, access, Time Machine, Visits, projection and bracket checks passed, including ten projected Chicago visits at Green Bay in 2027–36. Verified game story export, playback index, asset stamps, JavaScript syntax and whitespace.
- **Untested.** Physical devices and real account sign-in. Local tests use Chromium, simulated accounts and local image responses. Live image checks follow below.
- [x] **Publication approval.** The owner approved publishing the Round 16 branch and opening a PR. Reconciled the backlog and styles with #156 at `046d1f8`, verified that Pages matched that base and regenerated asset versions.
- [x] **Release.** [PR #157](https://github.com/nglenno18/nfl_schedule/pull/157) at `0ff4baa2` passed [archive checks](https://github.com/nglenno18/nfl_schedule/actions/runs/52691815550). With separate merge and deployment approvals, GitHub merged it into `046d1f8b` as `1a298ba9`. [Pages deployment](https://github.com/nglenno18/nfl_schedule/actions/runs/52692036369) succeeded. The merged files match the tested tree and the live homepage matches the merge. Local release record in `release-157` on `review/release-157-2193`.
- [x] **Live 16A–B.** Signed-out Chromium at 412 and 1280 px passed the pinned team and date labels, full Green Bay 1992 calendar, three Milwaukee highlights, Nov 22 in Chicago, both scroll endpoints, deselection, opponent filtering, League → Fit and separate stadium controls. Simulated touch swipes and desktop wheel input moved the calendar while preserving the venue filter.
- [x] **Live 16C.** At both widths, Green Bay’s 1921 debut and the 1940 Bears championship opened one expanded stadium inside the game story, including Why They Play. The 1921–22 Hagemeister choice, photo link and Bellevue connection were present. The Sep 17, 2000 game retained the normal Lambeau card and dated source. Tapping each game again deselected it.
- [x] **Live images.** At 412 px, the 1940 game story loaded the Griffith Stadium reference from 1937 (960 × 739). The 2000 regular card loaded the December 1998 Lambeau reference (960 × 589). Both image hosts returned HTTP 200 and the credit buttons opened the viewer with image record links.

## Packers ballparks · Hagemeister to Bellevue and dated home views

Local build `67eec1dbeee0` in the isolated `packers-eras` clone on `feature/packers-ballparks-a4f8`, based on `a7b8537c63e4052ec6bd106333662fedccadce7e` (#155). See [the photo and source review](docs/packers-ballparks.md).

- [x] Show 1919, 1920 and 1921–22 inside one Hagemeister stop with the two correct Neville photo links. Document the reused lumber at both Hagemeister and Bellevue. Preserved nine and twelve league games respectively.
- [x] Add seven year-specific venue photos, including a local 1937 aerial, and 42 dated references for Green Bay and Milwaukee. The archive gained 23 illustrated cards. The modern photos cover 25 regular-season games.
- [x] Check the photo registers, playback, schedule, routes, coverage, asset stamp and historical models. Five browser suites passed across phone and desktop widths, including touch navigation, source credits and failed media.
- [ ] Confirm Neville website rights before embedding either photo. Retain the Bellevue link pending original publication evidence. Seek full stadium views for 1963–64 and more same-year images where only period references exist.
- [x] Owner authorized publication, PR merge and Pages deployment. Use the PR and Pages deployment records to verify release status. Keep the museum photos linked.

## Review 15 · Eras citations, calendar scrolling and navigation

Local review on `review/eras-15-2193` in `review-eras-15`, based on #154 at `c163bb62`. Main and the live Pages homepage matched. Kept Round 14 release verification. Two owner screenshots show 1992 Philadelphia and Detroit at Green Bay in Milwaukee. Build approved on `feature/eras-15-2193` in the same isolated checkout. Keep publication, merge and deployment separate. [Build plan](docs/superpowers/plans/2026-12-29-eras-15.md).

### What to test

Use [Green Bay 1992](https://nglenno18.github.io/nfl_schedule/#season=1992&archiveTeam=GB) on mobile and desktop. Check All venues, then choose Milwaukee County Stadium in Game venue. Keep the same team and season. Repeat with an opponent filter.

- [x] **15A · Photo and history citations.** Expand the Nov 15 Eagles game. Keep the reference year, image credit and license clear. Reduce separate citation rows. Preserve photo, venue and history sources, alternate-home notes, uncertainty, team history and Why They Play.
- [x] **15B · Calendar scrolling.** Keep all 16 games scrollable with Milwaukee selected. Highlight only Nov 15, Nov 29 and Dec 6. Verify the arrows reach games outside Milwaukee and back without losing filters.
- [x] **15C · Game arrows.** Make Previous and Next game distinct from stadium navigation. Place arrows on either edge of the calendar row, with a labeled position and accessible names. Preserve the visible game dates, scores, deselection, filters and touch scrolling.
- [x] **15D · Stadium eras.** Keep stadium navigation available with filters. Give the venue name and years their own full-width row with distinct stadium controls across eras. Preserve overlapping Green Bay and Milwaukee dates. Retest 1999–2000 and a single known stadium period.

### Baseline on #154 and proposed retests

Checked live Pages with Chromium using 320, 390 and 412 px touch viewports and a 1280 px desktop. Local checks used the same release, simulated account and image responses for layout, and no personal data.

| ID | Actual result | Proposed retest |
| --- | --- | --- |
| 15A · Fail | Six source links occupy two blocks totaling 124 CSS px at 412 px and 60 px on desktop. Photo credit and owner-only team history add more rows. The game count appears twice. | Keep a short dated reference label and one compact visible credit with license. Tapping the image or credit opens full attribution and source. Group venue, game and historical citations under one collapsed Sources control, ahead of Why They Play. Keep alternate-home and disputed facts visible. Show compact team-history shortcuts for authorized users only. Remove the repeated count. |
| 15B · Mixed | The full 16-game schedule scrolls at all four widths. The team label and Game date header drift off at the end on narrow screens. Milwaukee filters to Nov 15, Nov 29 and Dec 6. At 412 px the content and viewport both measure 380 px, leaving no horizontal travel. At 390 px and on desktop all three also fit. At 320 px a swipe moved the full available 30 px. | Keep the calendar identity and position visible while swiping to either end, with no blank scroll space. Owner chose the full row with matching games highlighted. Keep totals and game lists filtered. |
| 15C · Fail for clarity | The only visible control in the filtered view reads 3 / 3. Previous correctly opens Tampa Bay on Nov 29. Its purpose is ambiguous. | Use game arrows at the edges of the game row. Replace the redundant single-team column with compact team and Game N of 16 context to recover width. Retain tap targets, keyboard access, return to game, disabled endpoints and touch scrolling. Avoid overlaying dates or scores. Preserve multi-team rows. |
| 15D · Fail | Filtering to Milwaukee or just Philadelphia removes the stadium controls completely. Clearing the filter restores them. The buttons are attached only on the stadium overview path, which filtered results skip. | Initialize the controls independently of the overview. Give the stadium name and years a full-width row with its own Previous and Next stadium buttons. In the Milwaukee example use Milwaukee County Stadium · 1953–1994. Do not confuse the team's overlapping home tenures with the selected game's venue. Retain filters, selected game and scroll position on return. Never invent a stop or year. |

### Local build and retest at `305d028db`

- **15A · Pass.** At 320, 412 and 1280 px, Sources (6) collapsed the Nov 15 game and history references into one control. The image shows Sep 1960, creator and license. Tapping it reveals the source, license and reference warning. The stadium timeline groups the small photo credit with Sources (3). The disputed seating note, alternate home, authorized team links and last-position Why They Play remain available.
- **15B · Pass.** All 16 games remain in the 1992 Green Bay row. The Eagles, Buccaneers and Lions games in Milwaukee are gold. The first match opens at Game 10 of 16. Chromium touch swipes moved the filtered row at 320, 390 and 412 px and horizontal wheel input moved it at 1280 px. The filtered list still contains three games. Selecting Detroit reduces the highlights, list and single-season record to one meeting. Multi-team and multi-year calendar behavior is unchanged.
- **15C · Pass.** The side arrows reach the Nov 22 game in Chicago between Milwaukee games. The team, game position and match count stay visible. First and last positions disable the appropriate arrow. Repeated activation deselects the game and leaves the filter highlights intact.
- **15D · Pass.** Independent review reproduced the wrong Fit destination and Detroit count. Fit now uses the filtered home games. The Milwaukee 1953–1994 label survives League → Fit and the game can be reopened. Rock Island's only home period shows Douglas Park 1920–1925 with both movement arrows disabled. At 320, 390 and 1280 px all six controls held position and size within one CSS pixel across the 1999–2000 theme change and stadium transitions for Chicago, Cincinnati and Washington.
- **Regression checks.** 21 Chromium suites and 16 Node checks passed during the build, plus JavaScript syntax, playback index, asset versions and whitespace checks. Covered unknown venues, Visits, access controls, 2010–11 results and all ten projected CHI at GB visits and rows in 2027–36. Changes are limited to the archive UI, stylesheet and script versions, tests and documentation.
- **Untested and deferred.** Physical device and real sign-in. Local checks used controlled images and simulated account state. 13F and 13G research remain separate.
- [x] **Publication preflight.** Owner approved publishing the branch and opening a PR. Main remains at `c163bb62`, the live Pages homepage matches main and the shared backlog is unchanged. Open PRs #102 and #106 remain independent. Rechecked all 16 Node checks, playback data and asset versions.
- [x] **Release.** With separate approvals for publication, merge and deployment, [PR #155](https://github.com/nglenno18/nfl_schedule/pull/155) at `7b16d50c` passed [archive checks](https://github.com/nglenno18/nfl_schedule/actions/runs/52684450980) and merged into `c163bb62` as `a7b8537c`. [Pages deployment](https://github.com/nglenno18/nfl_schedule/actions/runs/52686233051) succeeded. Isolated release review in `release-155` on `review/release-155-2193` at `a7b8537c` verified an identical tree to the tested branch and byte-for-byte matches for the live homepage and all eight changed scripts and styles.
- [x] **Live 15A–C.** Signed-out Chromium at 320, 412 and 1280 px passed the full 16-game Green Bay calendar, the three Milwaukee highlights, the combined Detroit filter and one-game count, both endpoints, deselection, League → Fit, stadium return, Sources (6), hidden owner links and last-position Why They Play. A simulated 412 px touch swipe moved beyond the Eagles game to Tampa Bay and a 1280 px horizontal wheel reached the final game. Both retained the venue filter.
- [x] **Live 15D.** Verified the single Douglas Park period and 75 navigation steps at 320, 390 and 1280 px across Chicago, Cincinnati and Washington, including 1999–2000. Maximum change in button position or size was 0.44 CSS pixels on the narrowest phone and zero at the other widths.
- [x] **Live photo.** The Nov 15 Milwaukee card loaded the 1024 × 769 Wikimedia Commons image at 412 px. It identified the Braves photo as a September 1960 reference. Tapping the creator credit opened the viewer with the CC BY 2.0 and image record links.

## Review 14 · Eras game selection, stadium details and navigation

Review on `review/eras-14-2193` in `review-eras-14`, based on #152 at `1e88529f`. The live Pages homepage matched main. The Round 13 release checkpoint is preserved. Build approved on `feature/eras-14-2193` in the same isolated checkout. [Build plan](docs/superpowers/plans/2026-12-29-eras-14.md). Keep publication, merge and deployment approvals separate.

### What to test

Use [Chicago 1977](https://nglenno18.github.io/nfl_schedule/#season=1977&archiveTeam=CHI) in Eras on a phone and desktop. Select Sep 25 at the St. Louis Cardinals in the map's schedule. Repeat selection with touch, click and keyboard.

- [x] 14A · Selecting the same game again clears its selection and details. Keep the schedule, filters and map usable. Selecting another game shows its own details.
- [x] 14B · Keep the score, date and stadium attached to the map. Remove the second score and stadium block marked in red. Preserve Visits, team history and source access. Keep standalone game views intact.
- [x] 14C · Put the full Why They Play section at the very end of expanded stadium stats in the map card. Collapse it with the stadium. Keep historical divisions, participating team highlights and the evidence limit on 1977 opponent selection.
- [x] 14D · Open [Cincinnati 1999](https://nglenno18.github.io/nfl_schedule/#season=1999&archiveTeam=CIN) or Washington. Use the stadium arrows between the periods ending in 1999 and starting in 2000. Repeat with only the lower part of the map visible, then with the whole map visible. Keep the game and stadium controls in the same screen position both ways, including when title styles or venue names change. Also check Chicago 1977 Home 1971–2001 → Home 2002 and Chicago's 1999–2000 season selector.

### Baseline on #152 and scoped retests

Signed-out Chromium on live Pages at 390 and 1280 px. The owner’s marked screenshot is the reference for 14A–C. The scope is the Eras selection and its map. Preserve modern scheduling, Explore, Visits and concurrent stadium research.

| ID | Actual result | Expected after approval |
| --- | --- | --- |
| 14A · Fail | A second activation by touch, click or Enter leaves Sep 25 active. The calendar always opens the game. | Clear the highlight, current game marker, timeline selection and game details without moving the user's map or changing their filters. Avoid immediate reselection after a pending scroll. Reopen the game or choose a different cell. |
| 14B · Fail | Two score and stadium presentations for the same Bears 13–16 Cardinals game. | Show one map card with the date, score and Civic Center Busch Memorial Stadium. Keep the compact Visit action. Keep permitted history, sources, venue caveats and game information accessible. List and playoff entry points must still open game details. |
| 14C · Fail | Expanded stadium stats have no Why They Play section. The explanation appears separately below the duplicate stadium. | Expand the stadium once to see Why They Play last, after all stats and photo details. Show NFC Central and NFC East, with participants highlighted, the two of five opponents count and the unverified-rule qualification. Close to hide it. Changing games must refresh this content. Preserve an explanation for unknown venues without inventing a location or offering a visit there. |
| 14D · Fail | With the controls at y=150, Next stadium scrolls the entire panel into view, moving the row to y=487 on mobile and y=598 on desktop for CIN and WAS. With the panel fully visible, the row held at y=630. Chicago's season picker held vertically while Next game shifted right by 14 px and 9 px respectively. | Keep visible controls anchored, including repeated taps, keyboard, Previous and Next. Preserve distinct era styling and intentional navigation from the timeline. |

An additional check against the unchanged local build at both widths found Chicago's Home 1971–2001 → Home 2002 stadium arrow moved from y=630 to y=688 even with no page scroll. The themed header, frame and control padding change the layout independently of automatic scrolling.

### Round 14 local retests

Local code at `f6fe8c0` on `feature/eras-14-2193`. Selection, stadium and navigation changes are in the archive and map modules, their styles, asset versions and browser tests. No media, historical records or source registers changed.

- **14A · Pass.** In local Chromium at 320, 390 and 1280 px, a second activation cleared the game, marker, route leg and row highlight. The 15-game calendar stayed available and the panned, zoomed view stayed put. Touch, mouse, Enter and Space worked. The one-game 1995 Chicago filter kept Green Bay and Soldier Field through deselection and reselection.
- **14B · Pass.** Sep 25 showed Bears 13–16 Cardinals and Civic Center Busch Memorial Stadium once. Calendar, game list, playoff, visit and discrepancy paths opened the same map details. Verified Visit, photo expansion, sources, the 1927 unknown venue with no visit action and a compact alternate-home notice for Milwaukee at 375 px.
- **14C · Pass.** The stadium opens to stats ending in Why They Play. Chicago and St. Louis are highlighted in NFC Central and NFC East. The 1977 explanation gives two of five and retains the unverified-rule note. Closing hides it. Next game switches to NFC West and Previous restores NFC East. Also checked 1981 Chicago, 2000 Minnesota, and 1995 Soldier Field with its 1994 pre-rebuild photo.
- **14D · Pass.** At 320, 390 and 1280 px, all six buttons held position and size within one CSS pixel for Cincinnati and Washington across 1999–2000, Chicago Home 1971–2001 ↔ Home 2002 and the Chicago 1999–2000 season picker. Tested partial and full map views, repeated taps, keyboard and return from a stadium to a game. Selecting a stadium on the timeline still brings the map into view.
- **Regression checks.** Twenty-two Chromium suites and sixteen Node checks passed, plus JavaScript syntax, playback index, asset versions and whitespace checks. Modern multi-year results and the ten projected CHI at GB visits and rows for 2027–36 passed. Two additional offline media checks passed for Batch 11 and the temporary Batch 12 projection. The Batch 12 test now explicitly opens the map for 2010 onward. The research work in 13F and 13G remains separate.
- **Untested.** Physical devices, real sign-in and live third-party photo delivery. Local photos were exercised directly. Browser tests blocked or simulated external images and account responses.
- [x] **Publication preflight.** The owner approved the Round 14 branch and pull request. Combined the tested build at `24c22fb` with [Batch 13](https://github.com/nglenno18/nfl_schedule/pull/153) at `195b514`. The Pages homepage matched main. Preserved the research and updated the new mobile photo test for the single map card. Its local run passed for 1981, 1988 and 1990–99 Chicago, including image decoding, attribution, reference labels and the final Why They Play section. All sixteen Node checks and the selection, navigation and period media browser tests passed again.
- [x] **Release.** The owner separately approved publication, merge and deployment. [PR #154](https://github.com/nglenno18/nfl_schedule/pull/154) at `e88e6f3b` passed the [archive checks](https://github.com/nglenno18/nfl_schedule/actions/runs/52678043604) and merged into `195b5148` at `c163bb62`. All 31 files matched the tested local branch at `ba9d9ae`. [Pages deployment](https://github.com/nglenno18/nfl_schedule/actions/runs/52678277761) succeeded. Checked in isolated `release-154` on `review/release-154-2193` based on `c163bb62`. The live homepage, seven changed scripts and styles, and two local Soldier Field photo assets matched the merge byte for byte.
- [x] **Live 14A–C.** Signed-out Chromium at 320, 390 and 1280 px passed the Chicago 1977 selection, deselection, single game card, last-position Why They Play section and 1995 filtered reselection checks. At 390 px all 12 Chicago seasons in the photo test (1981, 1988 and 1990–99) passed image decoding, reference labels, viewer credits and expansion checks. The 1981 view remains a labeled 1988 reference.
- [x] **Live 14D.** At 390 and 1280 px, all six controls held their exact positions through 25 transitions per width. Checks covered Cincinnati, Washington and Chicago, including the 1999–2000 boundary.
- [x] **Live regressions.** Both widths passed zoom, clustering, opponent and venue filters, historical division highlights, Super Bowl XVI, the 2025 bracket with LX title fallback, collapsed standings, 2010–11 return to results, ten CHI at GB rows in 2027–36 and CHI at BUF only in 2032, 2034 and 2036. Physical devices, real sign-in and third-party image hosting remain untested. Continue 13F and 13G separately.

## Review 13 · Eras map, division names, images and Super Bowl artwork

Review in isolated `review-eras-13` on `review/eras-13-2193`, based on #151 at `7479e9dd`. The Pages homepage matched main before review. Prior release log retained. The owner’s new feedback supersedes the 9A, 9C and 11B interaction targets. Local build approved. [Plan](docs/superpowers/plans/2026-12-29-eras-13.md) on feature/eras-13-2193 in review-eras-13 at the same base. The owner approved publication, merge and the automatic GitHub Pages deployment.

- [x] 13A · Keep zoom continuous through Fit. A small pinch, wheel movement or minus step should widen the current view gradually. Preserve the selected game, filters and map center. Keep an explicit full-league shortcut.
- [x] 13B · Zoom into a tapped cluster of stadiums or opponents. Separate nearby locations, preserve the chosen game and handle teams sharing coordinates. Include the franchise route and league views.
- [x] 13C · Remove Stadiums, Opponents and + Team from the Eras map. Use the existing opponent and venue pickers above it. Keep multi-opponent selection, active choices, clear actions and venue combinations.
- [x] 13D · Owner confirmed placement. For one Eras year and one selected team, move the existing game row directly into the 13C toolbar position. Replace Stadiums, Opponents and + Team in place. No second row or blank toolbar. Keep selection synchronized. Protect multi-team, modern and projected layouts.
- [x] 13E · Emphasize the two participating franchises wherever each appears in expanded division lists, preserving historical membership. Use Sep 6, 1981 GB at CHI as the review case.
- [x] 13F · Diagnose missing stadium pictures in Eras, including Soldier Field 1981. Check the map, matchup and stats view against 1995. Prefer verified period imagery. The owner approved the nearest reviewed same-building photo while research continues. Identify the actual capture date, credit and difference from the selected season. Check 1990–99 Chicago, including failed image hosts. Keep fallbacks out of period coverage. Prepare a research prompt spanning all renovation eras. Preserve concurrent media research.
- [ ] 13G · Show the authentic edition-specific Super Bowl logo at bracket center and remove the Logo link from that space. Verify sources and display terms. Retain accessible edition text, score, date, game action and the separate NFL title games of 1966–69.

### Review 13 baseline on the deployed site at #151

Signed-out Chromium at 390 and 1280 px. Start with [Chicago 1981](https://nglenno18.github.io/nfl_schedule/#season=1981&archiveTeam=CHI) and Fit. Use the same IDs for retests and owner screenshots or freeform reports.

| Check | Observed on #151 | Retest after approval |
| --- | --- | --- |
| 13A · Fail | Minus widened the view by 16.07× on mobile and 10.57× on desktop. A phone pinch and focused desktop wheel reproduced the same two jumps to League. | Test one small step, a slow pinch and a wheel gesture. Aim for about 1.25× width per button step, preserve the gesture anchor and keep League as a deliberate shortcut. Check route label Fit separately. |
| 13B · Fail | Activating a group opened two choices without changing the map bounds. | Zoom to group bounds with padding. Keep a chooser for locations that still overlap at maximum useful zoom. |
| 13C · Fail | Duplicate 49 px toolbar. The upper opponent picker includes 83 options with All for 12 opponents. Nine sites match. | Scope pickers to the season and team, keep compatible filters and allow clearing one selection. Check Green Bay and Detroit across 2009–11. |
| 13D · Fail against confirmed layout | All 16 cells are below the map and stadium block. | Check that the scrolling row directly replaces the 13C controls at their original position before the stadium details. Keep arrows, game selection, image and stats. Stay in the full layout for more than one team or season. |
| 13E · Fail | All five expanded lines are plain text. Only the icon strip highlights participants. | Mark Chicago and Green Bay by franchise in 1981 and 1976 NFC Central and 2002 NFC North. Distinguish the connecting club, Tampa Bay, in the 1976 AFC West and 2002 NFC South rows. Use weight and a label so color is optional. |
| 13F · Fail 1981, pass 1995 | No eligible image for any of eight Chicago games at Soldier Field in 1981. Only the Dec 13 Oakland game has a facility photo. Sep 11, 1995 at Soldier Field loaded a credited 3400 × 2243 image on the map, matchup and expanded stadium stats at both widths. The 1981 stats opened without an image. | Check all three surfaces with a verified period image. Preserve the distinction between no record and a failed image load. |
| 13G · Fail | The 2025 center shows Super Bowl LX and a link with zero images. | Check XVI and LX in the center on both screens, including keyboard access and failed image fallback. Record outstanding editions individually. |

**13F coverage audit.** Matched the live 1981 results, site registry, result normalizer, stadium card, image selector and photo register against `7479e9dd`. All 233 games map to 29 venues. Just 25 games qualify for photos at Shea Stadium, the Kingdome and Oakland–Alameda County Coliseum. Among the other 26, only Pontiac Silverdome has no general view in any year. Other years require configuration review. Prioritize verified period coverage over individual game images.

- Chicago lacks photos for all eight Soldier Field games and road games at Candlestick Park, Metropolitan Stadium, Pontiac Silverdome, Tampa Stadium, Arrowhead Stadium, Lambeau Field and Texas Stadium. The Dec 13 Oakland photo shows baseball. The Oct 1988 Chicago aerial follows the 1982 additions. The June 1994 Chicago photo covers 1994–2001.
- Other gaps for 1981 include Anaheim, Astrodome, Atlanta–Fulton County, Busch Memorial, Cleveland, Giants, Louisiana Superdome, Baltimore Memorial, Mile High, Milwaukee County, Orange Bowl, Rich, Riverfront, RFK, San Diego–Jack Murphy, Schaefer, Three Rivers and Veterans stadiums.

**Research leads at review time.** An [October 1981 photo](https://www.gettyimages.co.uk/detail/news-photo/soldier-field-in-chicago-illinois-on-october-2-1981-news-photo/1292273916) is a research lead only. Check the [UIC aerials](https://researchguides.uic.edu/aerials) and match the [stadium configuration](https://www.isfauthority.com/facilities/soldier-field-renovation-timeline/) before using a nearby year. The 1988 view postdates changes. [Super Bowl XVI](https://commons.wikimedia.org/wiki/File:Super_Bowl_XVI_Logo.svg) and the [NFL bracket artwork for LX](https://static.www.nfl.com/league/apps/web/experiences/playoffbracket/2025/playoffbracket-sb-logo.svg) are starting points. The NFL returned distinct SVGs for the 2010–26 seasons. Check each edition and its display terms under the existing media process. Keep missing editions visible as text and track gaps. No concurrent research files changed.

### Round 13 local retests

Build `80a2272` on `feature/eras-13-2193` in the isolated `review-eras-13` checkout. Base `7479e9dd`. Live retests for #152 follow the local results.

- **13A · Pass.** Chromium at 390 and 1280 px in 1981, 1995 and 2000. One minus tap from Fit now expands width 1.25×. Slow and quick two-finger input over the same distance both give 2×. Keyboard, wheel, off-center anchoring and explicit League and Fit tested.
- **13B · Pass.** Touch and keyboard groups zoom to their bounds. The 1981 Bay Area game group, Green Bay route and shared-ground chooser retain the selection until a destination is picked. Filtering from a zoomed League view keeps its position.
- **13C–D · Pass.** At 320 and 1280 px the game row immediately follows the canvas for one team and one season. Eight Chicago home games narrow to two with Green Bay and Detroit selected at Soldier Field in 1995. Clearing the venue brings back four. Individual removal, the separate other-era comparison, multi-team and 2009–11 ranges checked. Fixed a stale total and a scroll event that could stop a tour when map borders changed width.
- **13E · Pass.** At 320, 390 and 1280 px in the screenshot case, Chicago and Green Bay appear in bold with shading in three rows. Dotted underlines distinguish related division members, including Tampa Bay. Both schedules document eight divisional games out of 16. An alternate venue prevents a home-and-away claim without suppressing the count.
- **13F · Pass for display.** Checked real local previews with external requests disabled on the initial map, game and matchup card for 1981 and each 1990s Chicago season at 390 and 1280 px, plus expanded stats, credits and enlargement on representative dates. All 82 Soldier Field games in the 1990s have a photo candidate. For 1981 and 1990–91 the reference is Oct 1988. For 1992–93 it is Jun 1994. The 1994–2001 period remains supported by the credited 1994 photo. No crossing the rebuild. The archive still counts 2,108 verified game photo matches and now offers 13,374 separately labeled nearest references. These are selector counts. Illustration-only cards are excluded.
- **13G · Partial.** The center now shows 16 complete logos, the XLVI wordmark and a photograph of the XLVII field logo. All links removed from the bracket. XVI, XLVII, title fallback, image failure, retained scores and NFL-only titles tested. Super Bowl LX is still title-only. See the [edition register and holds](docs/super-bowl-marks.md).
- **Regression · Pass.** Archive workflow checks, asset stamps, playback data, matchup, postseason and stadium models passed. Browser checks at 320–1280 px include the 2010 cutoff and modern results, ten projected CHI at GB rows and visits, CHI at BUF years, Denver badges, era styles, standings, saved visits, Game Plan controls, return game, account refresh simulation and navigation. Initial timeouts under parallel load passed on isolated reruns.
- **Untested.** Physical phones, real sign-in and delivery of every external image. No concurrent historical source data changed.
- [ ] **13F research.** The owner has a separate all-era renovation research prompt. Record range evidence independently of reference images. Prioritize pre-1982 Soldier Field, early 1990s Chicago, Pontiac Silverdome and Vanderbilt Stadium. Chicago has candidates for 15/16 games in 1981 and 154/165 in the 1990s including postseason. The remaining eleven 1990s gaps are road games.
- [ ] **13G research.** Source displayable images for 39 remaining editions and full graphics for XLVI and XLVII. Keep actual artwork distinct from fallback text.
- [x] **Release verification.** [PR #152](https://github.com/nglenno18/nfl_schedule/pull/152) published at `68f75c0e` from base `7479e9dd` and merged at `1e88529f`. All 63 changed files matched the tested local branch at `0f124a3f`. [Archive checks](https://github.com/nglenno18/nfl_schedule/actions/runs/52665500744) and [Pages deployment](https://github.com/nglenno18/nfl_schedule/actions/runs/52665585412) passed. In isolated `release-152` on `review/release-152-2193` based on `1e88529f`, all 39 live runtime files matched the merge.
- [x] **Live retests.** Signed-out Chromium at 390 and 1280 px passed 13A–F on [Chicago 1981](https://nglenno18.github.io/nfl_schedule/#season=1981&archiveTeam=CHI) and 1995. One step widened Fit by 1.25×, clusters zoomed in, the 16-game row replaced the toolbar, and both participants were highlighted across three division rows. The 1988 reference and 1994 period photo loaded on the map and game cards. Green Bay and Detroit at Soldier Field narrowed 1995 to two games. 13G remains partial. XVI displayed its logo, LX displayed its title without a link. Both conference wings and collapsed standings passed. The 2010–11 map return preserved five games. The 2027–36 projection check kept ten CHI at GB rows and only 2032, 2034 and 2036 at BUF. No page errors. Physical phones and real sign-in remain untested.

## Refinement after #150 · maps, matchup context and playoffs

[PR #151](https://github.com/nglenno18/nfl_schedule/pull/151) merged at `7479e9dd` and deployed to [Pages](https://nglenno18.github.io/nfl_schedule/). The published commit `d128efb2` has the same tree as local build `ae70892a` on `feature/2010-map-brackets-2193` from #150 at `5aaab788`. [Design and verification](docs/superpowers/plans/2026-12-29-map-bracket-results.md). Checks 12A and 11A supersede the earlier cutoff and bracket direction. Release checkpoint in the isolated `stadium` checkout on `review/release-151-2193` from `7479e9dd`.

- [x] [Archive CI](https://github.com/nglenno18/nfl_schedule/actions/runs/52655683676) and [Pages deployment](https://github.com/nglenno18/nfl_schedule/actions/runs/52655788225) passed. All 30 changed runtime files, including the homepage, matched the merge. Signed-out Chromium against live Pages at 390 and 1280 px passed zoom out, Fit, opponent availability, the 2000 Bears–Vikings explanation and compact Visit, five 2010–11 Bears–Packers meetings and map return, the 2025 bracket and Super Bowl LX reference, collapsed standings, ten CHI at GB projections and three CHI at BUF years. No page errors. Outside image and account requests were blocked for this run.

- [x] 9A · Recovered the permanent division row. All scheduled opponents including division rivals appear under + Team. A row appears only for active selections. League, opponents, multiple selections, removal and Fit passed at 320 and 1280 px.
- [x] 9B · Muted the 1990s desktop turf and the 2000s console palette. Verified distinct 1975, 1985, 1995 and 2005 maps and checked Chicago at 390 px. Final aesthetic review is the owner's.
- [x] 9C · Previously a fast vs gradual pinch produced 13 vs 9 pin groups at 390 px and 25 vs 14 at 1280 px. Both gestures now stop at the same league extent and count. Verified separate gestures, mouse, keyboard, clusters, filters and Fit return.
- [x] 10A · Why They Play shows dated division membership, series order, specific reasoning and a known other meeting. In the Sep 3, 2000 CHI at MIN case the card shows NFC Central, five teams, eight divisional games and the Oct 15 return at Soldier Field. Expansion years, strikes, incomplete evidence, postseason and modern rotation checked.
- [x] 10B · Removed Game evidence and Matchup totals from cards. Moved the visit action beside the stadium. Save, remove, reopen, venue caveats, period photo attribution, Game Plan, owner links and the 4D refresh retest passed using isolated storage.
- [x] 11A · Replaced facing conference tabs with AFC above, NFC below and one central championship. Tested all 630 recorded postseason games from 1933–2025, first-round byes, actual winners, partial updates, earlier title formats and collapsed standings. The live race retains its odds and team breakdown.
- [x] 11B · Sourced 61 distinct Super Bowl records, I–LXI by season. Eligible brackets have an edition title and a Logo link. 2015 uses 50. NFL-only title games for 1966–69 remain NFL championships.
- [ ] 11B follow-up · Inline artwork is blocked pending display rights or approved files. The source links grant no reuse permission. No proprietary images bundled or hotlinked.
- [x] 12A · 2009 and earlier remain separate pages. From 2010 onward a range shows all matching years. Checked 2009–11, all 27 seasons in 2010–36, five CHI–GB meetings in 2010–11, 214 Chicago results in 2010–22, and 41 KC results across 2022–23.
- [x] 12B · Joined 3,508 dated games through 2022 plus 39 later playoff dates. Verified all 416 earlier team-seasons, byes, the 2022 cancellation, former venues, dated names, neutral games, game IDs and links. Still ten CHI at GB visits and rows for 2027–36, only 2032, 2034 and 2036 at BUF.
- [x] 12C · Each 2010–22 season opens its own map and returns to the range with opponents. Verified public access, simulated owner entry, sign-out, hidden history controls and historical visit round trips. Existing research and Batch 12 activation decisions remain unchanged.
- [ ] Retest 9–12 on physical Android and iOS devices, Safari, genuine owner sign-in and private cross-device saves.
- [ ] Track the separate Buffalo map identity follow-up. Legacy 2023–25 regular-season stadium filters use the modern host key. Keep the old and replacement buildings distinct without reassigning anyone's saved visits or changing parallel venue research.

## History and Time Machine refinement after #148

PR #149 from `feature/era-map-cards-2193` merged at `9ac0aa19` and deployed on Pages. Started at `2da3c9c0` and reconciled with #148 at `c3232517`. [Scope and checks](docs/superpowers/plans/2026-12-29-era-map-cards.md). PR #146 shipped at `3a778395`, followed by #147. Live Pages matched the #147 asset stamps at the start and the #148 HTML on recheck. The historical archive checks and [Pages workflow](https://github.com/nglenno18/nfl_schedule/actions/runs/52600292268) passed. Local verification is listed below, followed by the live retest.

- [x] 1A–C Keep all ten CHI at GB opportunities for 2027–36. Show only matching years after filtering, including projected and conditional slots. CHI at BUF now shows 2032, 2034 and 2036 instead of ten headings. The 2022–24 round trip keeps both selected opponents and a single archive season.
- [x] 2A–B Keep AFC moving left and NFC right. Collapse the standings only when below a bracket. Check 1920, 1994/95 and 2025.
- [x] 3A–B Preserve both print eras. Apply the approved 1990s desktop football and 2000s silver console maps without a promotional header. Zoom out, select actual opponents and stadiums, return to a game or route and preserve filters.
- [x] 4A, 4C Reuse compact score, date, venue details, evidence and rotation for selected games. Check schedule, playoffs, Game Day, map results, prior meetings, Game Plan, Visits and owner dashboard return. Saves tested only in isolated storage.
- [x] 4B Diagnose the missing 1995 Soldier Field image. The #147 register lacked an eligible image. With #148 the combined test showed the approved June 1994 World Cup view with its actual date for all eight home games at 390 and 1280 px. No imagery or research edits here.
- [x] 5 Reproduce and fix stretched Denver move and roof labels in a thumbnail grid. Both fit the text at 320, 375, 390 and 1280 px.
- [x] 6A–D Verify CHI at BUF 2026, the 2030/34 rotation, actual period divisions and sourced explanations. Model checks covered 16,492 games, 1976/77 exceptions and recorded meetings separate from scheduling rules.
- [x] 7 Diagnose the separate Round 8 Fit collision and restore both route labels at 320, 375 and 1280 px. Keep active venue dates when a cluster has room.
- [x] 8 Public schedule, owner simulation and account transitions passed. The standalone History card remains removed.
- [x] Live retest on #149. The homepage and all 21 changed stylesheets and scripts matched the merged files. Verified ten CHI at GB rows, three matching Buffalo years, Denver label widths and the 1995 and 2001 maps. Zoom, GB plus DET selection and Fit passed at 390 and 1280 px. The Sep 11, 1995 matchup displayed the dated Soldier Field credit and its verified thumbnail decoded at 3400 × 2243.
- [x] 4D · Local follow-up after #150 preserved the open game and stadium details through a delayed account refresh. On a fresh signed-out page, open Chicago 1995 → Sep 11 vs GB → Soldier Field during startup. The live photo button detached before enlargement. After the initial account refresh, opening the same game and enlarging the image passed at 390 px. Locally, dispatching `account-change` after opening the same details removed the selected game at 390 and 1280 px. The local retest passed at 390 and 1280 px with a delayed signed-out response, simulated sign-in and list refresh while the enlarged 3400 × 2243 image remained open. Owner access revocation tested separately. Live retest pending.
- [ ] Retest on physical phones, including genuine owner sign-in and private save/share flows. Preserve independent media, venue and franchise research, deferred navigation and phases 5–6.
- [ ] Research follow-up for 6C. The 1987 strike source in `docs/why-eras.json` points to 1982. The UI uses the schedule-length evidence for 1987 pending a corrected source.

## Retro map and modern planning refinement

- [x] Restore modern multi-year calendar and aggregated stadium filtering; keep archive-only paging.
- [x] Mirror AFC playoff progression toward the left, including mobile.
- [x] Distinguish the 1970s and 1980s print maps, 1990s neon arcade-football aesthetic, and 2000s console-football broadcast aesthetic.
- [x] Improve selected game cards while preserving evidence, visits and Game Plan.

Verified locally at 375 and 1280 px on `feature/retro-modern-planning-2f61f43` (base `2f61f43`): ten visible 2027–2036 Bears seasons, 10 Lambeau games in both map count and filtered list/calendar, mixed archive/modern navigation, mirrored historical and modern AFC brackets, four distinct illustrative map styles, archive scoreboards with a mocked verified photo, projected matchup and Game Plan controls. Existing matchup, record notes, stadium journey, archive-photo, results-navigation, round-7 and local Node model/data checks passed. No research or schedule data changed; photo responses were mocked/offline. Publication, merge and deployment pending.

- [x] The pre-existing Round 8 Fit failure was reproduced and resolved locally in check 7 above. The previous build showed one order label instead of two.

## Historical mobile view follow-up

- [x] Remove the automatic Franchise history card on team selection and team switches, including the summary, sources and empty frame. Keep timeline, stadium tour, map and schedule visible. Show the story only on explicit request. Check 1940 Washington and the 1945 wartime partnership.
- [x] Keep numbered map pins and label each with documented team usage years, separating nearby venues on zoom. Remove the two title stars without changing the selected pin.
- [x] Preview available period imagery in collapsed stadium cards, including Ebbets Field. Omit the thumbnail when unavailable.
- [x] Redesign on-demand franchise stories with branching team connections, period marks, causes, consequences and expandable sources.
- [x] Give historical standings a bracket-style competitive layout showing leaders, records and actual qualification paths by era. Preserve team navigation and expandable updates.

Verified locally on feedback/team-history-opt-in from 138b401 in the isolated stadium checkout. Chromium covered 320–1280 px, team switches, branch navigation, standings links, archive media and map travel. Ebbets thumbnail used a mocked image response. Narrative coverage follows existing evidence. Release pending.

## Tour refinements after PR #127

- [x] Slide 1. Move Miami up and left over Oklahoma, clear of Tennessee. Place the Mahomes bubble below the prior Miami position. Keep the pins visible and move “Well, now you know!” above the Bears stadium card.
- [x] Slide 3. Spotlight the Same-conference standings two-game explanation in Division Rotation.
- [x] Slide 8. Rename Possible destinations to View Game Plan, keeping its current action and eight-slide progress.

Verified in the isolated partial checkout on `feature/tour-polish-2b3bdde` from `2b3bdde`. The Node tour suite passed. Chromium checks covered opening pin clearance, card order and the standings highlight at 320×568, 360×720, 390×844 and 1280×800. View Game Plan opened the plan at 390×844. Pending merge and deployment.

## Guided tour — eight slides

- [x] Keep Playoff Picture and Cheer Chart together on slide 4. Start at the picture. Allow manual scrolling within the preview or Next to scroll to the same team's chart without advancing progress. Once reached by either route, Next opens Game Day (5). Preserve the no-chart fallback and reset on return.
- [x] Combine original 7–8 (trip planning and destination) into slide 6 and 9–10 (stadium details and Stadium List changes) into slide 7. Preserve both views per pair and Make it yours as 8. Verify progress, Back/Next and preview isolation on mobile and desktop.

Verified on `feature/tour-eight-9276636` from `9276636` in an isolated partial checkout. The Node introduction suite passed, including navigation, fallback, rapid Next, Back and storage isolation. Chromium walkthroughs passed at 360×720, 390×844, 1280×800 and 1440×900, including wheel scrolling, fast scrolling, Next and paired views. Pending integration and deployment.

## Desktop experience — analysis and design review

- [ ] Conduct a desktop-first UX and responsive-layout audit of the live Stadium Season site and interactive introduction. Review at representative laptop and desktop widths (e.g. 1280×800, 1440×900 and 1920×1080), including browser zoom and light/dark modes. Evaluate use of horizontal space, layout density, panel sizing and alignment, map/filters, current-season Game Day shortcut and timeline sorting, timeline/calendar readability and horizontal scrolling, Division Rotation, expandable Why They Play, playoff standings/Picture/Cheer Chart, Game Plan, Stadium List and My Visits. For the tour, inspect every step: welcome branding and type, the three pin-tethered thought bubbles with separately pinned stadium/matchup cards and navigation, four header-control callouts, scrolling restrictions, and live Game Day toggle on/off and revisit reset. Check keyboard/focus, pointer/hover interactions, overlays, clipping, and the desktop-to-mobile breakpoint transition. Capture representative screenshots, identify actual versus expected behavior, rank issues by impact, and propose desktop-specific mockups/acceptance criteria where improvements are justified. Reuse existing app views and brand styling; preserve mobile behavior, data, scheduling, game plans, account state, and all existing functionality. Analysis and recommendations only: obtain owner approval before implementing any redesign. Existing narrower visual-verification items remain open until independently verified.

- [ ] Review and consolidate navigation for features outside the schedule filter scope. The current History & Time Machine access button feels out of place. Treat History/Time Machine, Playoff Picture, Game Day, Division Rotation, interactive tour and Sign in/Profile as app-level destinations or actions, not schedule filters. Compare moving History/Time Machine to a clearly labeled time-machine icon near the sorting controls (a shortcut, not a sort/filter), a dedicated History entry, and a consolidated app navigation menu with Profile/Sign in and other global features; consider a hybrid if frequently used destinations deserve direct access. Evaluate mobile and desktop placement, discoverability, available header space, icon labels/tooltips, keyboard access and separation from ordinary filters; preserve the existing History dashboard, playback/resume, schedule state, deep links and all other functionality. Include this in the existing desktop UX audit and propose mockups before selecting or implementing a layout. Owner design approval required; no navigation change authorized yet.

## Interactive introduction


- [x] Owner correction to PR #113: never put the opening story quotes inside the bottom stadium panel. Wrap the Chicago/Soldier Field thought into the available space west of both actual Kansas City and Chicago pins while preserving full script, italic quote, stadium facts, matchup seasons, closing pitch, football and locked navigation. Removed the pinned-panel fallback and kept the bubble floating; size and position use the actual viewport and protected pin bounds. Regression tests failed before the fix and passed afterward. Chromium opening walkthrough verified at 320×568, 375×812 and 1280×800, including exact quote, both markers, no pin overlap, bottom-panel separation, and Back/Next; inspected screenshots at all three sizes. Five targeted Node suites and asset stamps passed. Historical results suite was not runnable in the partial snapshot because its history fixtures are absent; full tour and physical-device review remain pending. Isolated checkout `tour-chicago-west-8c31b0d`, branch `fix/tour-chicago-west-8c31b0d`, base `8c31b0d`; implementation verified locally, pending PR integration and deployment.

- [x] Consolidate former slides 10, 11, 12 and 14 into one Make it yours slide with four direct feature focus controls; keep Stadium List separate. Preserve real preview, automatic actual matchup and season details, game plan conditional destinations, sharing and visits, navigation, isolation, and script. Protect all three actual stadium pins from the opening thought bubbles, including KC on the Chicago stop; differentiate only the quoted text; keep card and football unchanged. Implemented as 11 main slides with Stadium List immediately before Make it yours, four optional real-preview focus controls without changing progress, smart-quote emphasis only, and collision-aware placement against all three visible stadium pins with a pinned-panel fallback for impossible viewports. Verified red/green intro tests (count, direct commands, fixed progress, quote text, previous-pin collision, fallback, navigation and isolation), five other targeted suites, asset stamps, syntax and Python compile. Isolated partial snapshot `tour-consolidate-32e9713`, branch `feature/tour-consolidate-32e9713` from main `32e9713`; merged in PR #113 (`ca84054`).
- [ ] Visually verify the combined slide's four actual preview targets and fixed progress at phone and desktop widths, and repeat the opening story check on a physical phone after deployment. The floating Chicago correction supersedes the narrow pinned-panel fallback; Chromium opening tests and screenshots now pass locally at three sizes.

- [x] Add a small decorative football to the real opening tour map: stationary beside Miami, pass to Kansas City and Chicago on Next, reverse on Back, use actual stadium pin coordinates, respect reduced motion, remove it outside the opening stadium stops. Preserve cards, script, navigation, locked map and production state. Implemented in isolated verified partial snapshot `tour-football-5562b7f`, branch `feature/tour-football-5562b7f` from main `5562b7f`; verified red/green tour tests, pin-aligned forward/reverse paths, missing-pin and reduced-motion behavior, six targeted suites and asset stamp. Reconciled with NFL History Phase 2 at `bca2d7b`; merged in PR #110 at `7b49bc8`, live desktop football marker and both actual pass paths verified.
- [ ] Visually verify the football pass at phone and desktop sizes in the actual tour, including rapid Next/Back and cleanup on Start tour. Browser regression updated; Chromium executable missing in the build workspace, so live animation verification is pending.

- [x] Explain the current-season Game Day **timeline sort** separately from the header's upcoming-games shortcut. Add one concise interactive Game Day timeline stop after Cheer Chart and before the Bears/Denver example; show All teams in the actual current season, highlight the live switch without dimming the grid, allow toggling kickoff order on/off, and reset to the original division-grouped order when revisiting. No fake schedule or altered real-user state. If unavailable in the loaded season, explain when it appears. Verified 14-step transcript/command order, dynamic current-season filter, actual renderer toggling both directions, sharing/network/Game Day regressions and matchup-data tests. Combined implementation in isolated checkout `tour-gameday-rotation-81e23e4`, branch `feature/tour-gameday-rotation-81e23e4`, main base `81e23e4` with PR #106 changes included; merged in PR #107 at `e7a4851`; live 14-step tour verified; Game Day visual toggle verification remains open.
- [ ] Visually verify Game Day stop's actual highlighted switch, live chronological layout and return to division grouping on desktop and phones. Local Chromium binary is missing; browser regression authored but not run.

- [x] Correct the opening layout following owner review of PR #105: move the schedule-visualization description verbatim into the standalone welcome. Show only each original Miami, Mahomes and Chicago question in its own small pin-tethered thought bubble. Keep the actual expandable stadium facts, compact upcoming Packers matchup seasons, and the Back/Next buttons in the pinned bottom panel; retain the closing pitch below the Chicago facts. Matchup seasons come from the same stadium and team filters as the app, differentiating projected games from conditional standings games. Change slide two to “Your starting lineup” and move “Make it yours” to My Visits. Preserve the 13-step tour, isolated preview, disabled underlying scrolling and four sign-in highlights. Verified the revised transcript and panel separation, navigation, true-anchor geometry, matchup filtering, title changes, isolation and regression checks. Implemented in isolated checkout `tour-pinned-card-81e23e4`, branch `feature/tour-pinned-card-81e23e4` from main `81e23e4`; included in and merged through PR #107; PR #106 superseded and must not be merged separately. Live welcome and all three stadium stories verified; responsive layout verification remains open.
- [ ] Validate the corrected visual layout at 320×568, 375×812 and desktop after merge: ensure thought bubble is small and tethered, actual card and controls remain separate, and all four welcome/header descriptions fit. Revised browser test cannot launch because the Chromium executable is missing. Physical phone validation pending.

- [x] Replace the three welcome stadium stops with small pin-tethered thought bubbles on the real map. Preserve the exact narration, expandable stadium cards, navigation, dedicated cover and locked underlying app. Use collision-aware placement above/below or beside the actual dot on narrow and wide viewports, cap height for readability, and keep navigation visible when the story scrolls. Verified geometry, edge pins, stage progression, anchor/overlay cleanup, real cards and storage isolation in automated tests; physical-device visual checks pending. Merged/deployed in PR #105; desktop verification confirmed all three cards and the Packers playoff example. Superseded by the corrected layout above.
- [x] Remove the standalone fourth slide, The playoff race, leaving 13 main tour steps. Open the real Playoff Picture and Cheer Chart for the same active contender: prefer Green Bay if its real modeled playoff probability is positive and not displayed as clinched; otherwise select the eligible team closest to 50%. If no active race exists, show real standings rather than fabricated data. Verified selection logic and 2026 actual model (Packers chosen at ~5.7% modeled odds on the pinned data), shared cached simulation, command/slide count and regression checks.
- [ ] Run the responsive browser test for the thought bubbles, 13-step navigation and both playoff views on the live build after merge. Local browser executable unavailable.

- [x] Refresh the standalone welcome with the existing Stadium Season logo, a navy/gold kickoff card and locally bundled Barlow Condensed/Nunito typography across tour narration and controls. Make Packers the base demo team; keep Miami, Arrowhead, Soldier Field and the separate Bears/Denver worked example. On the existing sign-in slide, identify Sign in, Game Day, Division rotation and Playoff standings using matched numbered callouts on real visible controls and concise explanations. No additional slides or underlying scrolling. Verified by the tour transcript, map destination/Packers projection, multi-target spotlight, navigation, storage isolation, Game Day, sharing, network and asset tests. Merged/deployed in PR #104; verified logo, Packers and four distinct active header outlines on the live desktop tour.
- [ ] Run the new `scripts/test-tour-ui.py` at 320×568, 375×812 and 1280×800; Chromium executable unavailable in the current workspace. Verify the cover and all four real header outlines, layout without unwanted scrolling, and local font rendering on a physical phone. 

- [x] Separate the welcome title and tagline into their own guided opening section before the three stadium stops. Keep the Seattle map visible without a selected stadium; do not repeat the welcome heading on the stadium stops. Preserve original narration, the three cards and 14 main steps. Verified standalone title/tagline, unfiltered first map request and back navigation, original narration across all stops, real cards, 14-step flow and regression suite. Live visual verification pending merge.

- [x] Change the demo's starting team to Seattle; replace the opening LA/SoFi stop with Miami/Hard Rock Stadium, preserving the other narration, guided popouts, and deliberate Bears/Denver example. Verified real Hard Rock Stadium card, unchanged remaining narration and 14-step navigation, Seattle filters, and actual projected trips in 2028/2030; merged and deployed in PR #99; verified in desktop browser.

- [x] Replace the opening's tappable text with three consecutive guided popouts: LA/SoFi, Mahomes/Arrowhead, and Chicago/Soldier Field. Use the exact script and a real stadium card in each, with Next/Back inside the popout and an automatically selected map pin. Prevent users from scrolling the underlying app during the tour; lock the preview during welcome and Google sign-in while keeping intended later modal interactions available. Keep app state isolated and preserve 14 main steps and the copy link. Verified exact narration across the three stops, actual collapsed/expanded stadium cards, forward/back navigation, locked welcome and sign-in frame, and isolation in the targeted automated tests; Merged/deployed in PR #98 and verified in a desktop browser; physical mobile verification pending.

- [x] Implement interactive welcome pitch: tap the original LA, Mahomes/Arrowhead, and Soldier Field/Chicago phrases to select their actual stadium on the live preview map and display matching games. Preserve the verbatim script, 14 steps, copy link, and isolated demo state. Implementation verified by automated transcript, example selection/deselection, real stadium key, isolation, sharing, Game Day, network and asset tests. Merged in [PR #97](https://github.com/nglenno18/nfl_schedule/pull/97) and verified on the live site. Superseded by the guided popout design above.

- [x] Implement the 14-step tour: restore the original opening pitch, consolidate Division Rotation and the Denver matchup/Game Plan callouts, retain the actual app views and copy link. Implementation verified by the transcript/navigation, isolation, sharing, Game Day, network, and asset-stamp tests against PR #95 and the latest schedule data on 2026-12-27. [PR #95](https://github.com/nglenno18/nfl_schedule/pull/95) records integration status; check the GitHub Pages deployment for live status.
- [ ] Verify visual layout and scrolling on a physical mobile device, especially the longer opening popup.
- [ ] Consider defaulting the Cheer Chart example to a genuinely competitive playoff goal when the illustrated team has clinched a berth. This is a suggested refinement, not approved implementation scope.
- [ ] Add Rivalries jersey release countdowns and scheduled debut games to Division Rotation when the information is available; identified in the original tour brief as planned, not yet verified implemented.

## Division Rotation

- [x] Replace light pastel division chips in the actual Division Rotation and shared Why They Play matchup view with Stadium Season scoreboard styling: navy header and solid navy badges, gold labels and highlights, strong compass-color stripes, legible full division names, and neutral cards that work in light and dark themes. Keep selected division, all pairing/host years, all three standings opponents, swipe/arrows and current UI behavior. CSS only; existing matchup and rotation model, history and regression tests passed. Merged in PR #107; visual verification of the branded rotation view remains open.
- [ ] Inspect Division Rotation in light/dark mode and the Why They Play sheet on desktop and a physical phone; responsive browser test cannot launch in this checkout.

- [x] Remove the formula banner and shorten the descriptions without losing all three standings-based opponents or future pairing/host data. Verified concise descriptions, no formula box, all years grouped by host, and actual dialog navigation through 2036. Merged and deployed in PR #99; verified in desktop browser.

- [x] Add all three prior-season same-place opponents to the real Division Rotation page, including the two same-conference standings opponents and the cross-conference 17th game. Explain the complete 17-game formula and show later years for each pairing from available schedule data, distinguishing home/away for standings games and projected seasons. Verified all indexed seasons 2023–2036, both same-conference home/away pairings per division, the 17th-game pairing, recurrence years and hosts, and actual dialog year navigation. Merged/deployed in PR #98 and verified in a desktop browser.

## Development policy

- [ ] Reconcile the project AGENTS.md policy against the newer canonical dev-skills revision (conditional phase separation and consistent thread naming) via an approved documentation update.


## Why They Play — expandable matchup exploration (2026-12-27)

Status: Implemented on `feature/why-sheet-10561f8` from `10561f8` in an isolated partial checkout. PR pending owner review. No merge or deployment.

Verified with scripts/test-matchup.mjs (2023–2036, 39 playoff results, neutral sites, ties and undated Week 18), scripts/test-matchup-ui.py (Chromium 375px touch emulation and 1280px desktop, Game Plan, focus/scroll, Back, matchup reset), test-gameday.mjs, test-intro.mjs and stamp-assets.js --check. Review fixes cover Week 18 cutoffs and relocated playoff venues. The nflverse archive starts in 1999. Rebuild with `python scripts/build-matchup-history.py /path/to/games.csv` when adding completed seasons. Historical scheduling reasons are unavailable before indexed schedules.

- [ ] Verify on a physical phone and check remote ESPN logos with network access. Automated browser tests exercised the team-color fallback.

- [x] Implement a mobile-first expandable bottom sheet. Open at the existing compact explanation, with selected matchup, team logos, season and actual scheduling reason intact. Add a visible drag handle and “Swipe up to explore rotation” affordance. Drag upward or tap to expand; drag down or tap to collapse; retain existing close/back behavior. Desktop must support click and keyboard expansion. Expanded content scrolls inside the sheet, not the underlying schedule. Preserve selected game, filters, scroll position and Game Plan state. Avoid gesture conflicts with internal scrolling; respect safe areas, reduced motion, focus trapping, Escape and accessible expanded-state labels.
- [x] Reuse the existing Division Rotation component/data and visual language, scoped strictly to the two selected teams’ divisions. Do not show unrelated division pairings or the entire league matrix. Show full-division rotation years (three-year same-conference, four-year interconference under current rules), including previous and upcoming years available from the existing dataset. Highlight the selected game's season when applicable; distinguish past, selected and future years. For same-division opponents show annual home-and-away games instead of a three/four-year cycle. Preserve the existing standalone Division Rotation page.
- [x] Show actual team-level home/away assignments for every rotation year, using explicit Away and Home columns or “AWAY @ HOME”, team logos/colors, and stadium beneath the host when known. Never imply that an entire division hosts the other division. Use authoritative schedule/rotation data; validate any projected host against the existing model and known schedules rather than blindly alternating. Mark projections, unknown venues and unavailable years honestly. A designated home team is not necessarily the physical host stadium for international/neutral-site games. Do not fabricate dates, venues or results.
- [x] Distinguish guaranteed full-division games from conditional same-place games (both same-conference standings opponents and the cross-conference 17th game). Explain the actual selected game's reason even when it falls outside a full-division year; show relevant conditional pairing/host years separately where supported, never promise these two teams will meet in a conditional year. For playoffs, preseason, historical rule changes or unknown classifications, use accurate context or an explicit unavailable state; do not force the current formula onto historical games.
- [x] Add a separately collapsible “Matchup History” section inside the expanded sheet, below rotation, collapsed by default. Show the five most recent completed meetings prior to the selected game (for a future game, prior completed meetings), newest first; exclude the selected game, future games and duplicates. Show season/date, away and home teams, final score, winner emphasis (ties handled neutrally), actual stadium and scheduling reason where reliably available. Clearly distinguish postseason and preseason; default to regular season and postseason, with preseason excluded unless explicitly supported. Provide “View full matchup history” to reveal additional available meetings within the same sheet. Historical rows open the existing game details without losing the original sheet state; back returns to the original matchup. Handle fewer than five games, missing scores/venues/reasons, loading and errors without invented data. Reset expansion/history state when switching to a different matchup.
- [ ] Verify against existing data and UI: same-conference rotation, interconference rotation, same division, both same-conference standings slots, 17th game, postseason, neutral venue, selected historical/future game, missing data, ties, fewer than five meetings, multiple meetings in a season, correct home/away and year ordering, no unrelated divisions, mobile drag and internal scroll, desktop keyboard/click, close/back and state preservation. Add targeted regression tests; verify physical mobile and desktop layouts; do not mark complete before verification. Preserve existing schedule, Game Day, sharing, tour and standalone rotation behavior.

### Wireframe mockups (design reference, not verified game data)

Use existing Stadium Season typography, team assets, colors and card styling. These text wireframes preserve the three proposed UI states; sample years/hosts are placeholders, not factual assertions.

**A — initial compact sheet**
```text
┌──────────────────────────────────┐
│              ━━━━━               │
│  [CHI logo]   vs   [SEA logo]  × │
│  Why They Play                   │
│  NFC North × NFC West            │
│  Full division rotation          │
│  Every three seasons             │
│     ⌃ Swipe up to explore        │
└──────────────────────────────────┘
```

**B — expanded sheet; history collapsed**
```text
┌──────────────────────────────────┐
│              ━━━━━               │
│  [CHI logo]   vs   [SEA logo]  × │
│  Why They Play                   │
│  [Actual scheduling explanation] │
│ ──────────────────────────────── │
│  Divisional Rotation             │
│  [NFC North]  ↔  [NFC West]      │
│  Every three seasons             │
│  SEASON     AWAY        HOME     │
│  Prior      [CHI]   @   [SEA]    │
│                         Stadium  │
│  Selected   [SEA]   @   [CHI]    │
│                         Stadium  │
│  Future     [CHI]   @   [SEA]    │
│                         Projected│
│  [Conditional meetings if relevant]
│ ──────────────────────────────── │
│  ◷ Matchup History    Last 5  ⌄  │
│           ⌄ Collapse             │
└──────────────────────────────────┘
```

**C — expanded sheet; history expanded**
```text
│  Divisional Rotation             │
│  [Same scoped rotation as B]     │
│ ──────────────────────────────── │
│  ◷ Matchup History    Last 5  ⌃  │
│ ┌──────────────────────────────┐ │
│ │ [Date / season]              │ │
│ │ [Away logo] score @ score [Home]
│ │ [Winner emphasized]          │ │
│ │ [Actual stadium]             │ │
│ │ [Why they played]          › │ │
│ └──────────────────────────────┘ │
│  [Previous meeting card]         │
│  [Three more meeting cards]      │
│      View full matchup history   │
│           ⌄ Collapse             │
└──────────────────────────────────┘
```

Design defaults to confirm during implementation: five meetings, newest first, prior to selected game; history collapsed initially; regular season plus postseason; use all available relevant rotation years with compact scrolling if needed. The original chat mockups used CHI/SEA as a visual example only; their illustrative year/host values must not be copied into production. No application implementation or deployment authorized by this documentation update.

## Future work — NFL seasons and team history

- [ ] Extend the season selector through the NFL’s entire history, including defunct teams. Show each season’s team names, home cities and stadiums. Flag gaps in historical data.
- [ ] Add a Team History section for each franchise. Let users step through a dated timeline of name changes and relocations and see each move traced on the map from the previous home to the new one.
- [ ] Link related teams in both directions. Explain when and how they were connected, including shared owners, ownership changes, mergers and temporary combined teams. Distinguish official franchise continuity from shared ownership or a reused name.

- [ ] Connect the NFL Time Machine and Team History views (interview decision C). Scrub through seasons on the national map to see teams appear, disappear, move and change names. Select a team to isolate its journey. Select a dated event on its timeline to return to the league map at that season with the team highlighted.
- [ ] Base team histories and records on official franchise lineage (interview decision 2C). Solid lines show official relocations. Dashed lines show transfers of football operations. Give shared ownership, mergers and other relationships distinct markers and a legend. Make each event selectable for a dated explanation. For Cleveland and Baltimore, show the 1996 operations transfer separately from the Browns’ hiatus and 1999 return. Keep each franchise’s records separate.
- [ ] Initial scope (decision 3A) — Cover APFA/NFL seasons from 1920 onward, including defunct teams. Show teams only during their APFA/NFL seasons. Exclude other leagues’ seasons and games from this phase.
- [ ] Future expansion (decision 3C) — Add pre-1920 origins, independent teams and other professional leagues, including the various AFLs, AAFC, WFL, USFL, XFL and UFL. Include folded teams and league filters on the map with the NFL selected by default.
- [ ] Time Machine playback (decision 4C) — Let users scrub through seasons, select a year directly, play, pause, rewind, adjust speed and jump between major milestones. Animate franchise moves on the map. With storytelling enabled, pause at significant events for historical photographs and explanatory cards. Turning storytelling off allows uninterrupted playback.
- [ ] History navigation (decision 5C) — Add a dedicated History tab with a map, timeline, franchise directory and historical events. Offer Time Machine access from the existing map and Team History from team and stadium cards. Include historical seasons in the schedule selector. Open a historical matchup in its season’s schedule and let users return to the same place in History.
- [ ] Historical seasons (decision 6C) — Support full Stadium Season functionality wherever historical evidence permits. Include interactive schedules and maps, all documented games with dates, scores and venues, standings, era-specific divisions and conferences, championship results and applicable playoff brackets. Explain scheduling using each era’s rules. Support historical stadium visits and head-to-head records across official franchise relocations. Flag missing or disputed information and distinguish it from features that did not apply in that era.
- [ ] Interactive stadium history (decision 7C) — Let users explore a city’s NFL venues over time. Animate moves between stadiums within a city and distinguish them from franchise relocations. Include temporary homes and map demolished venues at their original coordinates with details of what occupies each site today. Show historical photos, names, opening and demolition dates, capacity changes, renovations, tenants and years of occupancy. Link every documented game in scope played at each venue.
- [ ] Multiple home venues (decision 8C) — Use the main team marker for the primary stadium and smaller markers for secondary venues. Selecting a team reveals every home venue that season and game counts by venue. Distinguish recurring secondary homes, temporary homes and neutral sites. Selecting a week highlights the actual game location.
- [x] Interactive ownership network (decision 9C) — Show dated ownership timelines with purchases, sales, reported prices, known stake percentages, ownership groups and family succession. Select an owner to see all documented NFL franchise affiliations. Filter the map by person, family or group. Distinguish overlapping ownership from successive holdings and explain swaps, mergers, financial rescues and documented links between ownership decisions and relocations.
- [x] Layered ownership network (decision 10C) — Show controlling owners by default. Let users reveal minority stakes, highlight historically significant minority owners and filter by time period and ownership percentage. Display documented percentages and label unknown stakes. Distinguish individuals, families, corporations and investment groups. Represent community ownership separately.
- [ ] Historical evidence and corrections (decision 11C) — Keep citations collapsed by default and let users expand each claim’s sources. Include original newspaper clippings and archival material where rights permit. Label disputed, estimated and unknown information, explain credible competing interpretations and distinguish official NFL recognition from other historical evidence. Let users submit corrections with supporting evidence.
- [ ] Time Machine storytelling (decision 12C) — Anchor brief illustrated pop-ups to map pins for minor events. Give major milestones documentary-style chapters with camera transitions, historical photographs and narration text. Animate moves between cities and introduce franchises with era-appropriate logos where available and permitted. Let users expand any event for its full history, skip or replay it, or disable storytelling at any time.
- [ ] Historical visual identity (decision 13C) — Use period-appropriate team names, logos, colors and stadium imagery. Keep the map, controls and navigation consistent. Style story cards and decorative elements by era, from newspaper typography and sepia photography (1920s–40s) to football programs (1950s–60s), retro broadcasts (1970s–80s), sports TV graphics (1990s–2000s) and current Stadium Season branding. Let users turn off era styling independently of storytelling.
- [x] Time Machine pacing (decision 14C) — Offer Quick Tour for major league milestones, Full History for all significant events, Franchise Journey for one team, City History for one city and Custom for selected event categories, date ranges and playback speed. Every mode supports automatic progression or manual advancement and shows upcoming events on the timeline.
- [x] History dashboard (decision 15C) — Open on a full-screen current-season map with a historical timeline. Feature Play NFL History, Explore a Franchise and Explore a City, plus featured stories, On This Day events and an option to resume a previous exploration. Play NFL History rewinds to 1920 before advancing through the seasons.
- [ ] Interactive rivalry journeys (decision 16C) — Extend head-to-head results back to 1920 where applicable. Include all-time records, scoring margins, longest winning streaks, playoff meetings, notable games and trophy history. Animate meetings on the map in a narrated chronological tour. Show periods of dominance, interruptions and revivals, and explain the effects of relocations and realignment. Compare records by stadium, decade and era.
- [ ] Matchup coverage (decision 17C) — Generate statistical histories and maps of documented meetings for every franchise pairing. Make defunct and relocated teams searchable by historical name. Help users discover forgotten rivalries and add curated stories with sources explaining the significance of established rivalries. Link these profiles from Matchup History in Why They Play.

### History delivery sequence (decision 18A)

Proceed league-wide in this order. Other professional leagues remain future work.

1. Establish the historical data foundation, franchise identities and APFA/NFL seasons from 1920 onward.
2. Add historical schedules, stadiums and matchup records.
3. Build the History dashboard, interactive map and Time Machine.
4. Add ownership networks and franchise connections.
5. Add documentary storytelling, archival imagery and era-specific styling.
6. Add rivalry journeys and advanced exploration.

### Phase 1 data sourcing (decision 19C)

- [ ] Import and normalize reliable, appropriately licensed datasets. Cross-check records against multiple sources and independently research gaps and conflicts.
- [x] Keep the historical database under version control with citations attached to individual records. Automate consistency checks and track research completeness by season and franchise.

- [ ] Partial records (decision 20C) — Publish verified fields with citations. Label unknown, estimated and disputed fields individually. Show approximate locations only when evidence supports them. Track open research internally and accept supporting evidence from users. Explain exclusions in affected statistics. For example, count a verified result in head-to-head totals even if its venue is unknown, but omit it from stadium-specific totals and precise map pins.

### Phase 1 build checkpoint

- [x] Reconcile open #102 (8ffd292), build cited identity periods, relationships and alignment, then validate coverage and modern compatibility. Isolated clone nfl on history/foundation-e6ad2af from e6ad2af. No release authorized.
- [x] Close review findings on relationship chronology, inactive alignment entries and explicit unknown status. Check generated release and compatibility.

Verified on the isolated branch with scripts/history.mjs, scripts/validate.js, all scripts/test-*.mjs and scripts/test-networks.cjs. 107 inventories through 2026, 83 participant keys including three combinations. See [review instructions](docs/history-data.md). Existing runtime and schedule files unchanged. Merged via #109 at 5562b7f.
- [ ] Revisit Cleveland 1921 and Akron 1923–25 names and Detroit 1920–21 continuity with primary evidence. Relationship disputes are reported separately from participant-field counts.
- [x] Reviewed historical results sourcing and annual gaps in docs/results.md. Existing nflverse scope unchanged.

### Phase 2 — historical schedules and venues

- [x] Build on verified #109, isolated worktree phase2, branch history/seasons-5562 from 5562b7f. Audit sources, normalize historical results, reconcile modern overlap and record gaps.
- [x] Add historical From–To, dated team and division filters, results, title context, matchup totals, venue maps and persistent visits. Test edge cases and modern behavior. Leave Phases 3–6 and other leagues deferred.

Branch verification — [sources, limits and commands](docs/results.md). All Node suites and asset checks passed. Historical visits, mixed ranges and matchup browser checks passed at 375 and 1280 px. No edits to existing modern data. PR review pending. No merge or release authorized.
- [ ] Expand venue evidence for 9,955 unknown sites, verify historical city labels, week numbers and neutral status where missing. Add evidence for finer era scheduling explanations and official tie-break ordering. Never guess from present home venues.
- **Consolidated in 18A.** Investigate the existing 375 px introduction guide test failure. Playoff control outside frame, reproduced on both #109 and the Phase 2 branch.
- [ ] Future consideration — migration of local historical visits to account and share formats that retain full dates and facility keys. Keep legacy links intact.

### Phase 3 — History dashboard and Time Machine
- [x] Build the cited identity/event model, five mode filters, dated-game index and approximate city-area projection. Red/green model tests pass; generated per-season venue summaries preserve canonical results and missing counts. Map UI verification follows.
- [x] Integrate history entry from the schedule and card links, full dashboard, cited events, timeline, playback, interactive map, franchise/city journeys and local resume. Chromium tests pass at 375 and 1280 px for the example move, shared venue, keyboard, all modes, automatic/manual playback, rapid scrub, failed manifest retry, return from historical game and resume/clear. See [Phase 3 review](docs/history-playback.md).
- [x] Run focused/regression tests and complete independent code review. All Node suites, history/venue validation, index/stamp checks and new Chromium tests passed. Review fixed temporal and disputed relationship evidence, event-card-free continuous playback, resume navigation state, retry persistence and mobile targets. Existing intro test at 375 px fails on playoff control visibility on both baseline and branch; keep its existing TODO open. PR #112 submitted for review; owner subsequently approved integration. Reconciled with PR #113 (regenerated asset stamps); reran Node suites, validators and focused History/results/matchup browser checks.
Checkpoint: isolated clone `nfl_schedule`, branch `history/time-machine-7b49bc8`, main base `7b49bc8`. PRs #109 (5562b7f) and #111 (bca2d7b) verified ancestors; latest main includes #110. Canonical dev-skills AGENTS.md checked (blob 57c4e277); preserve local policy and apply current phase separation/review requirements. Rebased against refreshed main 32e9713 (only 2026 schedule data changed; no overlap).

- [ ] Expand historically verified occupancy, primary/secondary/temporary sites, precise city locations, renovations and capacity where supported; fill unresolved or disputed data without inference. Phase 3 shows documented games and approximate market areas; Phase 4–6 content remains deferred.

Phase 3 review status: verified implementation on the isolated feature branch; owner approved PR #112 integration; physical-device verification remains outstanding. Subsequent seasons require extending the cited historical catalog; no forward projection of historical facts.

### Phase 4 — interactive ownership network

- [x] Research, cite and validate initial dated owners, holdings and transactions (controlling/minority/community, prices, stakes, swaps, succession, rescues, mergers and moves). 70 owner entities, 86 holding records, 59 transactions and 38 cited sources; 32 modern clubs have dated primary/community evidence. Red/green model tests and existing historical validator pass. [Evidence and gaps](docs/history-ownership.md).
- [ ] Expand ownership coverage of defunct clubs, early ownership intervals and limited partners, exact closing dates and disputed share breakdowns. Initial evidence inventory does not claim exhaustive historical holdings.
- [x] Build the History-local interactive ownership map, owner/franchise/type/role/period/stake filters, timelines, reciprocal links and expandable source details. Lazy loading, failed fetch retry, 375/1280 px Chromium, keyboard and return-to-franchise acceptance verified. Existing lineage and results untouched; final regression and independent review follow.
- [x] Verify Phase 4 acceptance and regression checks, independent review and PR handoff readiness. Defer Phases 5–6 and global navigation redesign (#115). Independent review found no critical issues; fixed important findings with failing-then-passing tests: observational gaps are not successive holdings; match transactions to the right pair of holdings; date-aware stake filters; explicit minority transaction role; historical team labels and selected event endpoints. Also corrected explicit filter changes, evidence collapse and zoomed touch panning. Verified all 12 Node suites, historical validator, playback index, schedule validator, asset stamps and Chromium ownership, Phase 3, historical results and matchup suites at 375/1280 px. Reviewed 1280 light and 375 dark screenshots; no physical device or assistive-technology run.
- Checkpoint: independent clone `nfl_schedule` in this task workspace; branch `history/ownership-phase4-9c0b823` from `9c0b823fa62f6539accc8c39dd55932dc647fa5d`. PRs #109, #111 and #112 verified merged and ancestors; #115 documentation-only verified merged. Canonical dev-skills policy checked (blob 57c4e277), latest additional handoff/release checklist rules applied; no silent AGENTS.md overwrite. All existing Node tests, schedule validation and asset stamp check passed on baseline. [Implementation plan](docs/superpowers/plans/2026-12-27-nfl-ownership-phase4.md). Initial plan checkpoint; subsequent implementation and test evidence above. Latest main re-fetched at 9c0b823 with no intervening changes. PR pending reviewer approval; no merge or deploy.

### History & Time Machine — owner refinement, 2026-12-28

Manual review of main 0930d05 in isolated checkout review, branch review/history-refinement-0930d05. PRs #109, #111, #112 and #116 merged. Initial feedback only. No implementation, merge or deployment approval. Preserve tests 1–60 and T01–T12. Keep Phases 5–6 and the global navigation redesign deferred.

- [ ] 61 — Priority release change. Shelve the entire History experience publicly, including pre-2023 schedule selection, historical links, ownership, resume, direct routes and new entry points. Preserve owner access and saved records. Verify owner, signed-out, other-account and sign-out transitions. Confirm preview isolation and account before building. Public static assets cannot provide private access through UI checks alone.
- [ ] 62 — Use the existing timeline/calendar rows for historical games, including 1926. Preserve contemporary labels, actual dates when weeks are missing, scores and game details. Retest 13–15 and 26.
- [ ] 63 — Show each affected year's relevant arrivals, departures, moves, renames and alignment changes alongside its schedule. Avoid empty event sections. Retest 3–10 and 34.
- [ ] 64 — Offer History for a selected team, division or conference, using Playoff Picture as the interaction reference. Proposed inline expansion with full exploration available. Maintain season and filters.
- [ ] 65 — Make the Stadium Season header/logo an always-available History entry for the owner. Support keyboard activation and return to the original schedule. Retest 28 and 45.
- [ ] 66 — Improve past-season map discovery. Today the map is nested under Venues and omitted without mapped sites (1926 has zero). Show coverage explicitly and distinguish team markets from confirmed game sites. Retest 21–23 and 31.
- [ ] 67 — Play a selected team's season in chronological order on the map. Synchronize game rows and documented venues. Clearly indicate missing sites and avoid invented routes. Retest 33, 40–41 and 57–59.

#### 61 — Owner preview build checkpoint

- [x] Implement the History UI rollout on isolated branch `feature/history-owner-preview-0930d05` from main `0930d05` plus backlog PR #117 (`ef639cc`). Signed-out, unavailable-auth and non-owner sessions retain the regular 2023+ schedule and existing Matchup History. Direct archive routes, links, ownership and resume require the configured verified Google sign-in. A signed-out link falls back to the schedule. Sign in before opening an owner link. Public static assets remain readable.
- [x] Verify locally with synthetic Firebase sessions. Public visibility test failed before gating. Access changes, results, playback, ownership and matchup browser suites passed at 375 and 1280 px, including deep-link retry and switching accounts. Node suites, historical data, playback index, schedule and asset checks passed. No production account writes.
- [ ] Confirm with real owner and non-owner sign-ins on an authorized preview and retest #61 on release. Merge and deployment pending approval. #62–67 remain deferred.

#### 62–67 — Public historical schedules and owner exploration

The latest owner direction supersedes the pre-2023 restriction in 61. Everyone can choose years from 1920, view historical results and venue maps, and play a single team season. The dashboard, contextual History bars, brand shortcut, franchise journeys, ownership and multi-season playback remain owner-only. Phases 5–6 and navigation redesign stay deferred.

- [x] 62. Reuse the timeline grid with dates, contemporary names, scores and links to game details. Verified 232 participant cells for 116 games in 1926.
- [x] 63–64. Show dated changes and contextual team, division and conference History sections. Keep modern History data lazy until expansion.
- [x] 65. Owner logo opens History for the selected year and franchise. Restore schedule filters on return.
- [x] 66. Expose season maps and distinguish approximate team markets from mapped game sites. Resolve stadium IDs via the league venue name.
- [x] 67. Play, pause, step and replay a team season. Highlight games chronologically and break travel lines across unknown or filtered-out stops. Respect reduced motion.
- [ ] Check real sign-in, phone touch targets, calendar legibility, and animation during owner review. Changing the archive team in the local filter still leaves the original URL unchanged. Reproduced live on #121 (2026-12-28): remove GB chip in 1994; UI changes to all teams but fragment remains #season=1994&teams=GB. This is the existing link-state issue, not a new regression. Consider preserving archive filters in copied links and on reload; retest with 80.

Isolated checkout review, branch feature/history-season-62-67 from merged #118 at ab1554c. Tested synthetic sessions and signed-out Chromium at 375 and 1280 px. Access, season exploration, results, matchup, ownership and playback suites passed, plus 12 Node suites, data validators, playback index and asset stamps. No changes to historical source data. Awaiting PR review and separate release approval.

#### 68–73 — Historical team selection and game navigation

Owner review of #119. Recheck at phone and desktop widths, preserving public schedules and owner-only History tools.

- [x] 68. Separate champion from selected team. Show Akron Pros with a verified era logo where available or clearly identified substitute. Below the team show a compact dotted timeline with years, icons and contemporary names for the same franchise only. Test Decatur Staleys → Chicago Staleys → Chicago Bears and preserve disputed Akron labels.
- [x] 69. Packers → 1920 clears the filter and leaves the Akron champion prominent. Preserve selection across years under the correct historical name. For absent teams keep the choice visible with first league year and explicit actions to jump to 1921 Green Bay or explore 1920 Akron. Never link Akron to Green Bay as a predecessor.
- [x] 70. Pan to and highlight each documented game location on step, playback and direct selection. Keep map visible, honor reduced motion and clear stale highlights for unknown sites. Test repeat venues and filtered gaps.
- [x] 71. Expand season evidence into a visual bracket with era team marks, rounds, scores and winner icons. Retain sources. For 1920 show the league vote and champion, for 1932 the special decider. Avoid invented playoff rounds.
- [x] 72. Suggest documented opponents and stadiums from the selected team and season with game counts. Narrow venues by opponent, preserve broader historical matchup lookup and reset stale choices. Check missing venue coverage.

- [x] 73. Offer opponents from other eras and suggest shared APFA/NFL membership ranges, retaining gaps. Open the available archive years with both teams selected. Distinguish shared seasons from documented games. Show each team's years when they never overlapped.

Approved build in isolated stadium checkout on feature/archive-team-journeys from main 0ea50eb4150e7d861ed7ac3a7e7b605ebb106a01. Local verification passed for era overlap, results, asset stamps and Chromium at 375 and 1280 px (era, results, season history and access). Checked GB in 1920, Akron 1921–26, no overlap, 1994 map movement and bracket connectors. Akron uses a custom illustration, same-name modern franchises use current marks with initials as fallback. External logo delivery, real account sign-in and physical phone testing remain unverified. Historical data unchanged. PR #120 merged at 833dc16; Pages deployment 52395550181 succeeded. Superseded by the #121 live review below.

#### 74–80 — Season navigation and stadium history

Follow-up to merged #120 (833dc16). Approved for implementation. Keep historical schedules public and existing History / Time Machine access restrictions intact.

- [x] 74. Hide the franchise track for unchanged teams, including Green Bay. Show genuine changes of name or market, ignoring identical adjacent labels. Preserve inactive-season guidance.
- [x] 75. Place a home stadium timeline beneath franchise changes, or directly beneath the selection when no franchise changes exist. Include dates, shared and overlapping homes and venue renames. “Show on map” animates dated dotted paths between verified locations. Support stepping, replay, reduced motion and return to game view. Distinguish missing locations from confirmed stops.
- [x] 76. Remove the standalone champion banner. Reveal the champion with the playoff bracket or the era's actual title decision. Retain sources.
- [x] 77. Strengthen the bracket with connected winners, readable rounds, byes where documented, dates, scores, team logos, and tappable game details. Source era-specific marks for historical teams across brackets and timelines. Label substitutes where authentic assets are unavailable.
- [x] 78. Game rows below the map, calendar cells and bracket games should all bring the stadium into view, including without a team filter. Highlight the pin and show a stadium photo and sourced stats, with dates and explicit gaps. Clear stale map and card information for unknown venues.
- [x] 79. Multi-year selections need swipe, previous/next, and direct season selection with position in range. Preserve filters and range totals across years. Test a range crossing 2022–23.
- [x] 80. Unify historical and modern filters using the current picker, consistent selected chips and reset behavior. Retain era names, defunct teams, season-specific opponent and stadium suggestions, and shared-year shortcuts.

Isolated build on feature/stadium-history-74-80 from main 833dc162168033f288484f14e06efe3ba55435ac. Changes span archive filtering, range navigation, stadium evidence and playback, bracket presentation and tests. [Sources and coverage](docs/stadium-history.md). Local checks passed for history, results, era, venue facts, ownership, playback, asset stamps and Chromium at 375 and 1280 px (stadium history, season history, era, results, access, Time Machine and matchup). PR #121 merged into main at cd69940, following #120 at 833dc16. GitHub Actions Pages build/deployment run 52408210463 succeeded for cd69940; archive CI run 52407891053 succeeded for PR head cd2f5f9. Connected desktop live review on 2026-12-28 confirmed asset stamp app.js?v=87f78e12a0. Owner acceptance remains pending.

- [ ] 77 — **Confirmed LIVE defect:** All 11 1994 playoff bracket `<time>` elements and the 1932 decider's `<time>` element have empty text; formatted date is mistakenly assigned as the CSS class (e.g. `<time class="Dec 18, 1932" datetime="1932-12-18"></time>`). Expected readable dates with semantic datetime attributes. Retest all 11 1994 games and the 1932 decider at desktop and phone sizes. No fix approved or implemented.
- [ ] Owner feedback 74–80 remains untested until reported. Live 1363px signed-out checks: 74 identity timeline/inactive notice and Akron separation; 75 overlapping GB homes, CHI 2002, dated dotted paths/step and replay control; 76 1920/1932/1994 evidence; 77 11 games/11 connectors/byes, game selection and available logos (date defect above); 78 known/unknown list and bracket selection, no-team map focus and calendar selection; 79 picker/keyboard slider across 2022–24; 80 shared picker and GB/Akron shared seasons vs recorded games. Physical swipe, reduced motion, complete calendar/map interaction, full media coverage, real owner/non-owner sign-in remain pending. Chip removal resets the displayed team but retains the old URL fragment (pre-existing issue above). Signed-out direct History link returned to #season=current and 1920 was still the earliest selectable year. Lambeau Commons photo and Portsmouth Commons logo actually loaded, Akron illustration and multiple ESPN bracket logos loaded; County Stadium card showed Photo unavailable. Preserve public archive access and owner-only exploration.

- [ ] Extend observed home dates to verified tenures beyond Green Bay and Chicago. Forty team IDs have venue observations or curated periods. Map support covers 131 of 139 original named records, including aliases. Eight sites lack a map point and many games lack any site evidence.
- [ ] Check actual third-party media delivery and attribution in a connected browser. Expand era marks, stadium photos and dated capacity sources where only substitutes or missing data are shown. Physical device and real sign-in verification remain outstanding.

- **Consolidated in 18A.** Investigate the existing 375 px introduction header test failure. The Playoff standings control falls outside the frame in the starting lineup step on both unmodified 833dc16 and the refinement build. The guide ring aligns. Retest scripts/test-tour-ui.py at all three widths after the targeted tour fix.

#### 81–86 — Owner refinement round 2 (2026-12-28; approved local build)

Owner feedback following deployed #121. Preserve items 74–80 and the distinct pre-existing tour overflow. Owner explicitly approved Build. Local implementation only; no publication, merge or deployment approval.

- [x] 81. Historical venue research and map coverage. Owner reports “No known venues” in 1940. Main data/history/results/1940.json contains 56 games with null raw venues; sites.json annotates only the Dec 8 championship at Griffith Stadium. The old game-coverage.json inventory records 55 unknown venues/0 mapped; venue-facts.json now supplies Griffith coordinates, so refresh stale coverage reporting against runtime normalization. Verify team-filtered and league-wide views and expand dated game-specific venue annotations across early seasons, starting with 1940. Candidate corroborated locations: Sep 22 CHI–GB, Original City Stadium (https://www.pro-football-reference.com/boxscores/194009220gnb.htm and https://www.profootballarchives.com/nflboxscores1/1940nfl008.html); Nov 3 GB–CHI, Wrigley Field (https://www.profootballarchives.com/nflboxscores1/1940nfl035.html); Nov 17 CHI–WAS and Dec 8 CHI–WAS both Griffith Stadium (https://www.chicagobears.com/news/bears-crushed-redskins-73-0-to-win-1940-title%26quot). Review source/redistribution rights, normalize complete game keys, aliases and historically distinct facilities; do not infer venue from home designation or occupancy. Publish coverage counts by season; preserve unknowns. Broader game-by-game research stays open beyond this bounded batch.
- [x] 82. Expand historical playoff presentation to explain how teams qualified for the title. In 1940 only the actual championship game was played in the postseason; source: https://www.profootballhof.com/football-history/football-history/1940-1959/1940 and data/history/results/1940.json. Show verified Eastern/Western division standings and champions feeding the title game as qualification paths, not invented rounds. Compare 1941's actual Bears–Packers divisional tiebreaker and Bears–Giants title game (https://static.www.nfl.com/league/apps/league-site/media-guides/2025/CHI.pdf#page=521) and 1994's full playoff bracket. Retest item 77 missing dates, logos, connectors and game links.
- [x] 83. Replace redundant long Regular season game list with the existing calendar as the primary browsing surface; selected calendar/map/bracket game opens compact synchronized details. Keep map and game detail actions, visit save, Why They Play, matchup navigation, keyboard and accessible list alternative (collapsed on demand) intact. Do not lose unknown-site games, filters, season travel, deep links or bracket game selection. Verify phone and desktop.
- [x] 84. Show why a franchise was inactive: distinct reasons for not yet joining, post-defunct seasons, suspension, league hiatus, temporary wartime combination, or disputed/unknown reason. Show year(s), sourced explanation, linked related teams, relevant active season shortcuts, and preserve original selection. Example Cleveland Rams suspended 1943 operations during WWII, then returned in 1944 (https://static.www.nfl.com/image/upload/league/apps/league-site/media-guides/2022/2022_NFL_Record_and_Fact_Book.pdf?cid=nfl-history#page=360). Cleveland Browns 1996–98 and Green Bay 1920 are regression cases; research reasons before publishing.
- [x] 85. Enrich compact franchise timeline with selectable dated milestone dots, cards, and expandable branch relationships: moves, names, temporary combinations and separations, operations transfers, asset purchases, documented milestones; reuse links.json, moves.json, periods.json and appropriate sourced evidence. Distinguish actual same-franchise continuity from linked independent clubs, disputed continuity and operations transfer (e.g. CLE/BAL), and ensure wartime joint team branches return to distinct entities. Default hide unchanged identity track only if no substantive curated milestones/relationships; unchanged-team milestones may warrant a separate compact highlights track. Tap/click/keyboard opens concise card with sources and era imagery, branch links navigate related franchise without changing record ownership; retain season/filter and back state. Do not expose owner-only dashboard, ownership, or full Time Machine to public users; scope public contextual cards explicitly in design.
- [x] 86. Expand period-specific team marks, stadium photos, and sourced visual evidence across timeline cards, stadium timeline, game details and playoff bracket. Prefer rights-cleared authentic period images/marks; attribute assets and label contemporary logos, illustrations, initials and unknown photos truthfully. Confirm actual external delivery, use lazy loading and graceful fallback, and validate mobile legibility. Existing photo coverage and attribution limitations remain open.

Local implementation evidence: base cd69940, branch feature/history-round2-81-86. 1940 56/56 named and mapped (55 additional known sites), 1941 both actual playoff sites documented (one additional known site); 9,899 of 16,492 recorded games still lack individual site evidence. 135/143 named records mapped including aliases. Corrected stale prior coverage totals. Early qualification, actual bracket dates, selected card synchronization, inactive explanations and branch navigation tested at 375/1280 px. Named media source URLs checked; real external image bytes used in local browser acceptance. Independent read-only review identified gap labeling and keyboard focus defects; both corrected. See design and stadium-history docs for scope and source details.

- [ ] Extend dated venue research beyond 1940 and the 1941 playoff games; never assign sites from historical home periods. Expand verified historical logos, photos and defunct/inactivity evidence where currently unknown.
- [ ] Owner acceptance on physical phone and actual authenticated account; retest production media and keyboard/touch after separately approved publication and deployment.
- [ ] Archive URL/chip state mismatch (#80); see 18A for the separate introduction Playoffs issue. Defer phases 5–6 and global navigation redesign.

No remote change authorized. Await explicit approval to publish, merge or deploy.

#### Historical schedule research notes
- [x] Show the 1927 Yankees–Bulldogs venue disagreement and 1934 Dodgers–Lions date disagreement when a selected range and filters include those games. Keep the original dates, identifiers, counts, unknown locations and visit rules. Include source links and quick navigation. Release authorized with the verified archive batch below.
- [x] Verified both notices at 375 and 1280 px, range navigation, unrelated team, opponent and venue filtering, excluded years, original game cards, no save action and no pin. Local branch feature/two-game-notes-c047 based on the PR #122 snapshot b75b0fc. No historical data changed.
- [ ] Confirm the field for the 1927 Yankees–Bulldogs game from a postgame account. Keep that notice and the original game key.
- [x] Reconciled the 1934 Dodgers–Lions date with evidence of a weather postponement. Keep the notice, the October 21 key and the October 22 played date.

#### 87–92 — Owner refinement round 3 (2026-12-28; approved local build)

Owner feedback following the approved local 81–86 build (implementation commit 53c819f, not published). Owner approved implementation of all six items. Maintain the owner-only boundaries and public schedules from 1920.

- [x] 87. **One shared map.** Selecting any stadium from its timeline focuses/highlights the actual stadium on the existing historical season map immediately, rather than creating a second map/pop-out. Show the relevant site and compact inline details within the map. Keep the season/team filters and game selection coherent; distinguish a selected historic home period from an actual game location. Stadium navigation must also work when a franchise has no documented games in the selected year; a named but unmapped home must not create a guessed pin. Preserve keyboard/touch and reduced-motion behavior.
- [x] 88. **Era-appropriate, identifiable map.** Use decade-sensitive visual styling and historically appropriate club identities, market geography and venue labels. The proposed implementation uses the existing map geometry rather than introducing a separate map system: legible labeled city/site markers, valid era team marks and differentiated known-site vs city-only markers, with collision handling for dense markets and zoom-dependent details. Clearly identify the selected site/opponent without requiring another click. Do not display present-day teams/stadium names as though they existed in earlier seasons. Label illustrative/reconstructed styling and media honestly; do not invent historical geography.
- [x] 89. **Regular-season unknown venues.** Diagnose ingestion/alias/display issues separately from genuine source gaps. The current local inventory records 9,899 of 16,492 total games without a venue; 1940 is 56/56 sourced and mapped locally, while 1941–98 is sparse. Prioritize verified game-specific venue evidence across the 1940s–60s and then other gaps; pursue a rights-compatible game-site source or separately documented game annotations and report regular-season coverage by year/decade, including named-but-unmapped records. No venue inference from team, city, home designation, home periods, or adjacent games; retain unknowns explicitly, clear stale pin/photo when selected, and do not promise complete coverage without documented evidence. Broader research is an open workstream, not merely a display fix.
- [x] 90. **Compact franchise and stadium timelines.** Unify them into one shallow, horizontally navigable history strip with aligned identity and stadium tracks (or a compact combined rail where no identity changes exist). Keep dated milestones, branching cards, coexisting home venues, inactivity explanations, and selected-event highlighting accessible on demand. No tall stacked default sections or duplicated maps. At phone and desktop widths, minimize vertical footprint without clipping labels or touch targets.
- [x] 91. **Synchronized manual map navigation.** For the selected season, previous/next arrows and a compact date/game-position scrubber select an actual scheduled game, bringing its venue into view, marking home/away with the era-appropriate participating-team identities, score/date and a small sourced stadium image within the main map. Update the calendar focus/highlight and selected game details together; direct calendar/bracket selection updates the same map. Unknown venues remain in chronological stepping and show an honest unknown state, not a stale location. Preserve selected-team/opponent filters, handle keyboard/touch and rapid slider input, and honor reduced motion. Keep stadium-history navigation distinct from the actual-game selection.
- [x] 92. **Schedule-first vertical layout.** Remove the season-map replay/auto-play control (not the separate owner-only Time Machine playback). Use a slim manual control strip integrated into the map, compact overlay/site thumbnail and on-demand selected-game details; place the existing calendar immediately underneath without duplicating an expanded details list or oversized panel. At 375 and 1280 px verify map and first calendar rows can be seen together where viewport permits, no unnecessary page scroll/jump on stepping/scrubbing, and no loss of schedule, visit, bracket, accessibility, filter or history actions.

**Local checkpoint · December 28, 2026.** Branch `feature/history-round3-87-92` in `/workspace/scratch/7be2593b98bf/stadium`, isolated from `feature/history-round2-81-86`. Verified ancestry cd69940 → 53c819f → 897fc9b (base). Git transport failed certificate validation. GitHub main TODO matched cd69940 and canonical dev-skills AGENTS blob 5473129542349308589f56e5b7c4067a121e4244 was verified through GitHub. Superpowers available. Local only, no PR, publication, merge or deployment.

- 87, 88, 90 — One map with a shared year-aligned rail, illustrated decade palettes, collision-aware labels, zoom, historical badges or fallback initials, stadium stepping and optional stadium tour. Tested overlapping Green Bay homes, inactive 1920 Green Bay, unmapped Canton, Chicago identities and Cleveland/Baltimore branching.
- 89 — Registered alias matching, separate facility IDs, seven additional game-specific research annotations and three new mapped facilities. 1940 remains 56/56. Across 1920–2022, 6,215 of 15,901 regular games mapped, 47 named but unmapped and 9,639 unknown. Including playoffs, 9,892 of 16,492 lack a venue. See [evidence and decade totals](docs/stadium-history.md) and [yearly report](data/history/game-coverage.json).
- 91, 92 — First game selected initially. Game arrows, range input, details, calendar and bracket share selection. Calendar immediately follows the map. Removed automatic season playback. The separate owner Time Machine retains playback. Independent review found lost keyboard focus on stadium steps and scrolling to the wrong team row. Both fixed and covered by regression tests.
- Passed Chromium at 375 and 1280 px with the round 3, round 2, stadium history, season history, era, results, access and Time Machine UI scripts. Includes touch emulation, rapid slider input, keyboard, reduced motion, missing venues, saved visits, account transitions and media fixtures. Node era, history, round 2, ownership, results, stadium history and Time Machine checks passed, along with schedule validation, asset stamps and diff whitespace checks.
- [ ] Continue independent venue research, conflicting source reconciliation and authentic period media coverage. Physical device, real sign-in and live media delivery remain untested. Keep Phases 5–6, global navigation, #80 and the earlier introduction overflow separate.

#### Verified archive integration • local branch feature/verified-archive-c047

- [x] Carry the range- and filter-aware 1927 and 1934 notices into the PR #122 snapshot in isolation from the next map and bracket work.
- [x] Add corroborated, game-specific locations and evidence. Rebuild coverage and playback, preserving existing sites, scores, dates, identity keys and unknowns.
- [x] Connect dated franchise evidence, venue histories and credited period references. Keep unresolved permissions out of embedded imagery.
- [x] Verify the integrated experience on mobile and desktop. Keep the research queue, local handoff and any release decision separate.
- Local evidence batch 1 covers 115 dated events across 83 participant IDs, 18 inactivity intervals and 38 departure or suspension notes. It adds 43 stadium profiles and period source links with visible credits. Dedicated browser checks passed at 375 and 1280 px, including missing-source fallbacks.
- Local evidence batch 2 adds 9,289 corroborated locations. Added evidence links, corrected the playback map lookup, and retained the 1950 Rams–Eagles conflict without a pin. The two existing record notices still work on ranged selections. Review also corrected duplicate and misordered franchise cards, bringing the event count to 116. A newly registered venue brings the linked period collection to 159.

- Local evidence batch 3 brings the total to 9,490 added venue annotations, including all 66 games in 1921. The original 1934 Brooklyn–Detroit record now displays the verified Monday game and both dates. All 12 games in the separate 1960 Green Bay route agree. See the [integration checkpoint](docs/verified-archive.md), [coverage and open IDs](docs/verified-coverage.json) and [competing accounts](docs/venue-decisions.json).
- [x] Audit the 402 unnamed game locations from the preceding release. See the venue follow-up below for the remaining work.
- Passed 12 Chromium suites at 375 and 1280 px, 10 Node suites, validation, coverage and asset freshness, and baseline checks on earlier annotations, game rows and identity keys. Browser checks used local fixtures. Physical devices, live identity providers, public media permissions and production delivery remain unverified.

#### 93–97 — Round 4 feedback on deployed PR #122

PR #122 merged and deployed as 05af108. GitHub Pages and archive checks succeeded. Live HTML, CSS, map script, site records and playback summaries matched local b75b0fc. This supersedes the local-only status above. Feedback captured on docs/history-round4-93-97 in the history-round4 worktree from that same tree. GitHub main TODO blob matched local. Design and build approved. Release approved by owner.

- [x] 93. The decade label and land tint do not communicate an era. Design recognizably different illustrated maps using period typography, paper, linework, water, city and stadium symbols and documented historical marks. Compare 1940s, 1950s and 1960s side by side with the same geography. Preserve label contrast and zoom. Identify reconstructed styling.
- [x] 94. Replace the two rows and empty columns with one chronological line. Mix dated franchise milestones and distinct stadium dots. Select a stadium for a compact photo card, name, city and tenure on the shared map. Group concurrent sites without hiding dates. Keep branches, inactivity, tour, return and keyboard/touch navigation.
- [x] 95. Remove the large game panel and 13.75rem reserved height. Use a compact scoreboard with date, team marks, scores and venue, a slim scrubber and one tap for details. Reserve no empty photo area. Keep the calendar directly visible at 375 and 1280 px without moving the drag target.
- [x] 96. Regression from screenshot 41767.png. 1960 GB game 9 of 13, Nov 24, GB 10 at DET 23. Live archive has only Franklin Field for the season. The unknown-site fallback repeats the national overview with Philadelphia still marked. The [1960 game log](https://www.profootballarchives.com/1960nfl-boxscores.html) documents Briggs Stadium, Detroit. Research lists all 12 GB regular season sites as candidates. Reconcile dated, sourced records with existing annotations before integration. Test Milwaukee → Detroit → Chicago using arrows, slider, calendar and direct links. Center the selected site, refresh labels, scores and image, distinguish consecutive games at one site. For genuinely unknown venues show only documented participant markets as approximate context, no unrelated pins, stale photos or inferred sites. Keep filters and owner boundaries.
- [x] 97. Redesign the postseason as two conference paths converging on one shared championship. Proposed phone view has two swipeable, labeled conference slides with one shared final. Desktop mirrors the paths around the final. Use readable team marks, dates, scores, advancing winners, connectors, byes and tappable game links. Use the actual season format and contemporary conference or division names. Preserve qualification-only paths, tiebreaks and pre-playoff seasons without manufacturing rounds. Test 1940, 1941, 1960, 1982, 1994 and 2022.

**Verification for 93–97** on `feature/history-round4-integrated` at application commit `ccd92aa`, including research through `a305738`. Approved for merge and deployment from feature/history-round4-integrated against main 05af108. Verify Pages after merge.

- All 13 browser suites passed. Chromium at 375 and 1280 px covered touch, keyboard, reduced motion on mobile, calendar selection, arrows, slider, deep links, photo placement and control stability. Account transitions used a test identity. Public schedules, owner access, Time Machine, both disputed records and credited media passed.
- All 13 Green Bay games in 1960 have mapped sites. Games 8–10 recenter from Milwaukee to Briggs Stadium in Detroit to Chicago. The disputed 1934 Brooklyn–Detroit game clears the last site and image. Of 16,492 archive games, 15,787 map to sites, 102 have names without coordinates and 603 lack a documented venue. Unverified team artwork retains text fallbacks.
- Checked playoff paths for 1940, 1941, 1960, 1967, 1982, 1994 and 2022. Verified a horizontal touch swipe in 1994, tab and keyboard selection, desktop paths, a single championship and game navigation.
- Schedule validation, archive checks, history, results, ownership, era, playback, stadium, site, media, franchise evidence, asset versions and whitespace checks passed. Physical phone and production checks remain for release.

#### Verified archive release • December 28, 2026

- [x] Owner authorized merging and deploying the verified research at local checkpoint 755c9df. The release also disables automatic image lookup for the new annotations and 81 new venue labels. Only previously curated images are eligible to appear for them. The release preserves the Round 4 interface merged in PR #123 and adds the remaining 201 annotations. The counts above for that earlier build are superseded by 15,983 mapped, 107 named without a usable pin and 402 without a verified venue.
- [x] [PR #124](https://github.com/nglenno18/nfl_schedule/pull/124) merged as d9b6307. [Pages run 134](https://github.com/nglenno18/nfl_schedule/actions/runs/52432290882) succeeded. The live browser loaded the new 1934 explanation with the older field registry. Apply the existing asset versioning to the three linked venue files and verify the live date and field together.
- [x] [PR #125](https://github.com/nglenno18/nfl_schedule/pull/125) merged as 13b5949. [Pages run 135](https://github.com/nglenno18/nfl_schedule/actions/runs/52433105306) deployed the versioned archive. Live verification confirmed both notices, the Monday result and venue for 1934, no pin for 1927 and 50 of 66 mapped for 1921 after refresh.

#### Verified venue follow-up • December 28, 2026

- [x] Audit all 402 unknown venues at 13b5949. Review the owner-approved 301-game batch in an isolated worktree on `research/verified-venues-301-c047`. The [archive checkpoint](docs/verified-archive.md) records scope and reproduction. Keep the private research ledgers and image files outside the release.
- [x] Add 286 mapped games and 15 venue names without coordinates. Rebuild the registry, home spans, playback and [coverage reports](docs/verified-coverage.json). The four outstanding postseason games now have sites. All 16,492 results retain their identities. Both discrepancy notices retain their behavior.
- [ ] Investigate the 76 flagged leads and 25 holds, especially Philadelphia in 1950, Detroit in 1927 and the remaining 1924 and 1926 conflicts. Confirm the disputed Chicago sites using contemporary accounts. Locate precise points for the 122 named games without usable pins, starting with Lakeside Park in Canton. Continue the separate 1,029 modern proposals, period media and permissions research.

#### NFL History review 5 • December 28, 2026

Design and acceptance checks for the [1960 Green Bay example](docs/history-review-5.md). Tracked separately from the completed archive release. Owner approved the build and pull request. Merge and deployment are pending.

- [x] 98. Selecting a stadium dot shows the existing stadium card layout below the map, including team stripe, location and dated statistics. Use rights-reviewed imagery of that facility from the relevant period. Check that the two City Stadiums never share imagery, current capacity or prices. Collapse absent media without reserving space.
- [x] 99. Trace the chronological home venues with dotted lines and numbered, selectable pins. Star the selected stop without losing its number. Separate adjacent sites visually. Distinguish concurrent homes from relocations, reuse pins for renames and skip undocumented locations.
- [x] 100. Condense Archive links and credits into small inline controls, keeping credits accessible, text legible, and generous keyboard and touch targets. No photo caption obscures the map.
- [x] 101. Put Franchise history and the selected franchise event above Timeline. Keep one chronological strip for both stadium and franchise events.
- [x] 102. Shade the historical schedule by home or away, preserving scores and labels. Distinguish neutral games and unknown designations. Check wins and losses have identical shading for the same designation.
- [x] 103. On every game change, center the shared timeline on the relevant date or venue, even after manual scrolling or stadium selection. Test arrows, slider, calendar, playback, links and successive games at the same site. Preserve the selected game when inspecting another era.
- [x] 104. Soften period colors and textures. Keep geographic labels, active features and routes readable at phone and desktop widths.
- [x] 105. Provide visible zoom in, zoom out and fit controls with pan, touch and keyboard support. Retain the chosen scale when following games. Fit the full route on demand. Keep controls clear of pins and the bottom card.

**Local verification for 98–105** on `feature/history-98-105-c047` from main `2b3bdde` includes PR #127. All 16 archive and related Chromium scripts passed, including the two discrepancy notices, historical venue media states and touch navigation. The Node tests, playback index, schedule validation, asset versions and whitespace checks passed. The eight-slide tour kept the Cheer Chart on step 4 at 375 and 1280 px. See [manual checks](docs/history-review-5.md) for retest steps and image limitations. Physical phone and post-deploy verification remain open.

#### History and Time Machine • Testing Feedback 5 • December 29
Follow-up to #128 on feature/history-round5-ceb3 from f4551e6, isolated clone ceb329a48682/nfl_schedule.
- [x] 106. Move the owner-only History card above the combined timeline. Keep the franchise event above it (101).
- [x] 107. Open on the starred stadium route and follow schedule scrolling and selection.
- [x] 108. Show the selected game stadium and period images automatically with expandable facts.
- [x] 109. Open historical playoff brackets by default when available.

Local verification for 106–109 covers 13 Chromium scripts at 375 and 1280 px, six Node scripts, asset stamps and whitespace. Review found a vertical scrolling gap in the league calendar. The 2022 scroll test failed before the fix and passed afterward. Publication, merge, deployment and physical phone checks remain pending.

1. Sign in as owner and open the 1960 Packers. History precedes the timeline and City Stadium is starred on the dotted home route. Signed-out visitors retain the schedule without owner tools.
2. Scroll the calendar or select a game. Verify the map follows without recentering the calendar during a swipe. In 2022 all-team view also scroll vertically.
3. Select Nov 20, 1960. Milwaukee County Stadium shows its credited photo if available. Expand the information button for stats. Advance to Briggs Stadium and check that the previous image clears. External images were simulated in tests.
4. Check 1940 and 1994 for open, collapsible brackets. The 1920 season has no playoff games.

#### Historical research and asset integration • December 29, 2026
Owner requested continued research and integration across the six open areas. [Batch plan and checkpoint](docs/superpowers/plans/2026-12-29-archive-research.md). Keep the separate feedback and introductory tour branches intact.

- [x] Verify dated stadium images, rights, direct delivery and facility matching in stadium and game cards.
- [x] Verify and integrate additional dated team marks with season-specific fallbacks.
- [x] Recheck game-specific venue conflicts and leads, without assuming home sites.
- [x] Extend facility history and investigate unpinned grounds.
- [x] Review franchise gaps and add supported milestones.
- [x] Reconcile 2023–26 site proposals against the current schedule. Preserve explicit overrides.

[Batch report and manual checks](docs/archive-research-6.md). Added 51 venue images and 23 team designs. The 76 new game locations leave 25 unknown, and 121 more have names but no usable map point. Added 12 facility profiles, two supplemental coordinates and seven franchise events. Reconciled all 1,029 proposals with no changes to the modern schedule. Retained the 1927 and 1934 notices. This research branch includes #130 and #131. PR publication authorized. Merge and deployment pending.

- [ ] Continue period image and primary emblem research, starting with defunct clubs and the 1920s. Recheck held files and the two legacy GIFs. Test live delivery on a physical phone.
- [ ] Pursue the 25 open locations, particularly 1938 Chicago and 1950 Philadelphia. Check remaining domestic ground footprints and disputed inactivity or ownership records.
- [ ] Independently corroborate modern venue proposals, preserve international overrides, and resolve the two Buffalo buildings before applying any new map coordinates.

#### History and Time Machine • Testing Feedback 6 • December 29

#131 merged at ade6f52 and Pages run 140 succeeded. Follow-up scope recorded locally on feature/history-feedback6-ceb3. Build approved and verified locally on base cbd6123.

- [x] 110. Give stadium, team logo and ownership changes distinct, accessible icons on the shared timeline. Use verified period marks where available and a distinct fallback for logo changes. Keep dated events selectable and preserve the selected game.
- [x] 111. Hide the standalone History card above the archive timeline for now, superseding 106. Preserve the interactive timeline, selected event details and existing Time Machine access.
- [x] 112. Match the modern selected stadium card in the map for both the initial route and selected games. Reuse the compact summary and expansion behavior. No reserved image space or visible stats grid when collapsed. Keep verified period imagery and dated details accessible. Compare 1960 Green Bay City Stadium without a photo and Milwaukee County Stadium with a photo against modern cards on mobile and desktop. Verify the schedule remains easy to reach.

Local verification for 110–112 passed 13 Chromium scripts and ten Node scripts, plus asset and whitespace checks. Independent review identified moves and wartime combinations without ownership changes. Tests now distinguish these from ownership transfers. Signed-out schedules do not fetch the ownership archive. Publication, merge, deployment and physical device checks are pending.

1. Open the 1960 Packers as owner. Verify stadium icons, the 1923 ownership key and dated marks for 1959 and 1970. Offline marks fall back to a shield. Inspect a milestone and return to the selected game.
2. Check that the archive skips the standalone History card and retains owner access to Time Machine.
3. Compare City Stadium and the November 20 game in Milwaukee. Both closed rows measured about 47 px at 375 and 1280 px. The modern title size, padding, minimum summary height and arrow dimensions matched. Expand to check dated facts and any available credited image. External media and account responses were simulated.

- [x] [Buffalo evidence review](docs/buffalo-checkpoint.md) — independently checked 10 regular-season venues, recorded building and franchise evidence and retained two disputes and 13 missing points. Research only.
- [ ] For Buffalo, seek November 1923 postgame reports and a 1920–21 Villa field plan. Compare the ten IDs with the private proposal export before integration.

- [x] [Philadelphia review](docs/philadelphia-checkpoint.md) — eight 2025 gamebooks, Broadmoor name and relocation, stadium improvements and Frankford evidence recorded. No venue or pin changes.
- [ ] Seek a pre-1976 stadium plan at Broadmoor West and an October 8, 1950 Philadelphia or Los Angeles postgame account. Compare eight Philadelphia IDs to private proposals before import. The two batches leave 1,011 other assignments to check.

- [x] [Why They Play research](docs/why-checkpoint.md) — documented regular and postseason eras for 1920–2026, checked season patterns and reconstructed modern matchup categories. Research only.
- [ ] Continue Why They Play in this research thread. Prioritize annual opponent matrices before 2002, expansion and rank exceptions, postseason seeds and source-backed explanations for individual games. Preserve the distinction between a recorded meeting and a documented selection rule.

#### History and Time Machine • Testing Feedback 7 • December 29

PR #134 merged as 29a7299 and Pages run 144 succeeded. Local feedback on feature/history-feedback7-ceb3. Build and PR approved. Updated to 7172f0d before publication. Reference: 1956 Packers, game 4/12, City Stadium 1957–1964.

- [x] 113. Remove the map game slider. Keep both game arrows and current/total count. Put them alongside both stadium-era arrows and the home date range on one mobile row. Preserve the selected game, a direct return to it, schedule sync, accessible buttons and keyboard navigation.
- [x] 114. Use the tour's actual stadium card presentation for historical picks and games, including compact team and stadium information, inline verified facts and expansion arrow. Share presentation with the tour, retaining period-safe data and no empty photo space. Compare the complete card against the tour at phone and desktop widths.
- [x] 115. Redesign overlapping stadium locations. Group nearby locations at overview scale, star the selected site at its true point, and show nearby venues on zoom or city selection. Draw dotted paths between actual locations. Keep each venue reachable via timeline and arrows, eliminate the offset rows and fan lines, and use a subtle selection treatment with visible keyboard focus. Check Green Bay and Milwaukee, repeated sites and missing coordinates.

13 archive browser scripts, the opening tour checks, 11 Node scripts, asset versions and whitespace checks passed locally. External media and accounts were simulated. Manual checks on feature/history-feedback7-ceb3. Merge, deployment and physical phone review pending.

1. Select 1956 Green Bay and game 4, then City Stadium 1957–1964. Check both arrow pairs on one row. Tap 4 / 12 to return to Oct 21. Home, End and arrow keys navigate when a game control has focus.
2. Compare the tour examples with the historical summary. Verify team, venue and dated facts. Expand to see the period photo when available. No modern prices or assumed capacity.
3. Fit Green Bay and Milwaukee. Check one marker in each area. Tap the selected marker to cycle nearby venues. Zoom to separate sites where coordinates permit. Review caught keyboard zoom drifting off the selected site and zoom after a pinch resetting scale. Both cases have regression checks.

- **Consolidated in 18A.** Separate tour follow-up. The full tour test reports the Playoffs shortcut outside the preview on the starting lineup step at 375 px. Reproduced on unmodified 29a7299. The opening stadium examples pass at 320, 375 and 1280 px.

#### Batch 7 • Historical images and team marks • December 29, 2026
[Research plan and checkpoint](docs/superpowers/plans/2026-12-29-archive-7.md). The preceding batch shipped in #132. Preserve the separate map refinements, tour and supporting venue research.

- [x] Add independently checked stadium images and game-specific artifacts to the period register. Keep dates and reuse conditions visible.
- [x] Verify and integrate historical primary team and helmet marks with source, rights and date evidence.
- [x] Prioritize APFA and NFL images from 1920–29, including defunct teams. Record holds and the exact reason a candidate cannot be used.
- [x] Recount game and franchise coverage, test cards and logo fallbacks on phone and desktop layouts, and review against latest main.

[Batch 7 results](docs/archive-research-7.md) · [Coverage by season, decade and franchise](docs/verified-coverage.json). 1,188 cards can show an image, including 149 in the 1920s. The dated mark catalog now covers 798 team-seasons through 2026.

- [ ] Venue workstream — review the Normal Park newspaper caption for `1925-10-04-milwaukee-ARI` and associated [held photo](docs/period-photo-holds-7.json). Preserve the 1929 Thanksgiving discrepancy.
- [ ] Continue the 604 unillustrated 1920s games and the 1960s. Seek period evidence for defunct-club emblems, 1940s–60s primary marks and the [nine unresolved designs](docs/historical-marks-7.json). Revisit Kezar rights and the Candlestick aerial date.

#### Batch 8 • Dated stadium views • December 29, 2026

[Research checkpoint](docs/archive-research-8.md) · [Display register](data/history/period-photos.json) · [23 held candidates](docs/period-photo-holds-8.json) · [Venue queue](docs/verified-coverage.json)

- [x] Verify 71 additional images for 40 venues, including the first 33 from the local checkpoint. Keep event photos separate from general views and record licensing, dates and exclusions. The app now has general views for 85 of 167 venues and an image for 1,614 of 16,492 games.
- [x] Check season and building boundaries, including the c. 1965 Cotton Bowl guide on seven 1965 Dallas games among 86 Cotton Bowl games. Added an automated date and event test plus phone and desktop checks for 1964, 1965 and 1966.
- [x] Reconcile #135 with #133 and #136 in the isolated review checkout. Preserve the compact stadium facts and map controls. Nine Chromium suites, archive and data checks, generated files and asset stamps passed locally. See [#135](https://github.com/nglenno18/nfl_schedule/pull/135) for integration status.
- [ ] Continue the remaining general-view queue in Batch 9. Keep the floodlit Fenway postcard and the undated photo on the 1987 Houston card out of display. The Minersville, 2017 Twickenham and 2019 Estadio Azteca leads were resolved in Batch 9.

#### Historical standings and franchise-change previews — backlog only • December 29, 2026

- [ ] Expand historical standings/rankings by default when a historical season is selected; retain the ability to collapse the section. Redesign the standings to match Stadium Season's existing branding, typography, colors, spacing and visual hierarchy across mobile and desktop, preserving the era's actual rankings, league alignment, records and team navigation.
- [ ] Display season-appropriate, historically verified team logos beside the rankings. Reuse the existing period mark catalog and historical timeline components; use the established neutral fallback when no verified mark is available rather than substituting a modern or invented logo.
- [ ] Add an independently expandable dropdown to each team row, distinct from the existing team-navigation action. Show the most recent documented franchise change before the selected season and the next documented change after it, with relevant in-season changes clearly distinguished. Cover stadium changes, relocations, ownership changes, team name changes and logo changes. Recalculate the previews when the selected season changes; reuse the historical timeline's event icons, period-appropriate logos and documented dates. Distinguish missing evidence, disputed continuity and no documented earlier/later change; never infer an event or present a future prediction as historical fact.
- [ ] Acceptance checks: historical standings are open initially and can collapse; multiple team dropdowns may be expanded or collapsed independently; team selection and navigation remain intact; changing seasons updates team marks and nearest event previews correctly; early-era, defunct, renamed, relocated and unchanged franchises render accurately; missing/disputed records remain transparent; mobile and desktop styling, keyboard/touch controls and existing standings/rank calculations are preserved. Keep the current historical-feature access policy intact.

Status: deferred; requirements captured only. Owner design/build approval required before implementation. No application code, data, tests or deployment changes authorized by this item.

Build checkpoint for PR #137 requirements on feature/standings-4777, isolated partial checkout nfl from main 7e31a15 plus 6187fbc. Implementation pending integration and visual review. Syntax, whitespace and isolated Node checks passed for default expansion, independent toggles, team navigation, access, adjacent years, ties and missing events. Verify full archive, dated images, ownership data and keyboard/touch layouts on phone and desktop. Chromium executable unavailable locally.

#### History and Time Machine • Testing Feedback 8 • December 29

PR #136 merged as be5801a and Pages run 146 succeeded. Local follow-up on feature/history-feedback8-ceb3, built on 7e31a15 after #135 and reconciled with 839784d after #138. Stadium order and framing verified locally at 320, 375 and 1280 px.

- [x] 116. Restore the stadium numbers on the map, including inside the selected gold star. Each number represents the order in which the franchise first used that stadium. Keep it stable through zoom, renames and selection. Scale the map view, markers and numbers together so the order remains legible at phone and desktop widths. Group crowded sites at overview scale and separate numbered sites as space permits on zoom. Keep the geographic grouping, dotted paths and compact navigation from 113–115. Fit the actual stadium geography tightly. For the Packers, show the Green Bay–Milwaukee corridor, then automatically frame nearby stadiums when selecting a stop. Include local reference points and nearby town names so users can tell which side of the city or which town each site occupied. Fit restores the full journey. Use verified positions, flag approximate or shared points and never invent separation. In the Packers example, verify Green Bay 1, 2, 3 and 8, Milwaukee 4–7, and City Stadium 8. Check phone readability without the old grid or spokes.

- [x] 117. Verified historical brackets locally on be5801a for 1920–2022 at 375 and 1280 px. Across both conference views, all 591 archived postseason games plus the 1932 regular-season decider matched by date, teams and score before and after calendar game selection. Tested with GB selected and separately without a team filter for 1920. No missing archived games or layout changes. This checks rendering against the archive, not independent source completeness.

- [x] 118. Animate the dotted path from the previous stadium to the newly selected stadium using Next, Previous, the timeline, map pins and Stadium tour. Frame both endpoints before drawing the active segment in the direction of navigation, then settle on the numbered gold star. Zoom in for same-city moves so overview grouping cannot hide the leg. Preserve chronology and distinguish overlapping home venues from relocations. Do not draw a move for renames, coincident points or unknown sites. Respect reduced motion and cancel stale transitions on rapid navigation. Test both directions within Green Bay and between Green Bay and Milwaukee.

Local verification for 116 and 118 • `scripts/test-history-round8-ui.py` exercises the 1956 Packers at 320, 375 and 1280 px. At 375 and 1280 px it also checks the in-progress trail in both directions, timeline jumps, tour playback, rapid changes and Fit during arrival. The temporary amber trail follows selections. Teal dots denote first use, including overlapping home periods. Shared map points stay together. Town labels are modern geographic references only. Reviewed for publication through a separate map PR.

Round 8 review • Count each documented stadium once, including sites outside the map. A missing position never gets a marker or animated leg. Checked Kansas City zoom and the Rams’ London and SoFi stops on phone and desktop. The archive frame test covers 1,824 overview and selection views. Local regression checks passed for stadium history, calendar follow, venue cards and map controls. No playoff or standings changes.

#### Batch 9 • Period stadium photographs and dated marks • December 29, 2026

[Checkpoint and manual review](docs/archive-research-9.md) · [Decisions on the 23 earlier holds](docs/period-photo-review-9.json) · [New holds](docs/period-photo-holds-9.json) · [Mark evidence](docs/historical-marks-9.json)

- [x] Audit #138 and the six priority venues. Verify six photographs covering 54 more games and nine archive references covering 33 cards. Two previous holds now qualify for display, three qualify as links and 18 remain withheld.
- [x] Add four dated designs supporting 133 more team-seasons. Keep five other designs outside the dated catalog. Preserve the earlier undated Dayton reference.
- [x] Rebuild the display data and check team identities, game boundaries, generated files and version stamps. Verify browser behavior including period marks in expanded standings. The archive now has 88 of 167 venues with general views and 1,668 of 16,492 illustrated games.
- [ ] Continue the 79 remaining grounds and 604 unillustrated 1920s games. Prioritize the four held Pontiac aerials and clearer licensing for Kezar, Franklin Field and Fenway. Retain the county images in research pending owner review of the license terms.

#### Franchise stories • 1920–1949 • December 29, 2026

- [x] Stage [21 franchise stories](docs/franchise-stories-01.md) and [their evidence](docs/franchise-stories-01.json) for Dayton, Brooklyn, Boston’s separate clubs, Washington and the wartime partnerships. Reviewed 60 source entries and 21 visual references. Verified links to 18 milestones or departures and 40 games, including the three joint seasons. Research only. No UI or runtime data changes.
- [ ] Review the 1945 combination and inactivity wording against four Fenway dates and the Giants game in the Bronx. Keep the five site records. Seek the 1933 Brooklyn sale agreement and contemporary minutes for the Boston grant and Card-Pitt dates. Preserve disputed amounts and dates in the meantime.
- [ ] Continue other early franchises and later seasons in focused batches. Follow individual players, owners and franchise rights separately. Coordinate image permissions and the Kinard publication check with the existing media review. Keep unverified Dayton seasons on hold. Batch 10 independently documented the 1922 program graphic.

Research branch `research/franchise-stories-1920-49-6cf5` checked against #141 at `229449b`. Integration and release remain separate.

#### History and Time Machine • Testing Feedback 9 • December 29
- [x] Fit all verified stadium locations with maximum useful geographic scale. Keep physical points and first-use numbering, show crowded venue numbers together only when necessary, indicate direction of documented venue progression, and retain geographic context on close-ups. Preserve movement animation, individual selection, active years and Fit.
- [x] Restore imagery for modern games and stadium cards using source-reviewed building-specific photographs with visible capture dates; never treat a reference photograph as a photograph of the game or use a replaced building. Audit all current home grounds and assigned neutral venues; record evidence gaps separately.
- Checkpoint: approved build; isolated branch `feedback/adaptive-stadium-map-ad5a` from verified main `229449bd` (PR #141); reconciled against `c23086da` (PR #142, tree verified against local `64b09f8`). Unit and archive geometry tests passed for 320/375/1280-equivalent widths and legacy/new heights, current home and assigned 2023–26 neutral references, return movements, image failures and date/building guards. Independent review fixed return connections, caption occlusion, touch overlap, photo insertion into the matchup sheet and resized non-modal tiles. Browser and live image verification blocked by missing Chromium executable; publication approved, merge/deploy not approved.
- [ ] Manual review: on 320/375/1280, Fit Packers and verify all eight venue numbers across the two metro clusters, directional lines, Wisconsin context, cluster drill-down, both movement directions, arrows and return to selected game. Compare a geographically dispersed franchise and a documented return (Chicago). Confirm no markers are lost to controls and historical thumbnails still match the chosen era. Check modern game detail, selected map card and tour thumbnails/expanded views for Green Bay, SoFi and international games; verify live image loads/credits and failed URL fallback.
- [x] Replaced the construction reference with the August 2026 practice view of the opened Highmark Stadium. The October 4 Patriots photograph requires its own game ID. The modern selector checks all 30 current home buildings and all explicitly named neutral venues in the 2023–26 schedules. Retain clear reference labels and avoid projected or unknown venues.

#### Batch 10 • Historical stadium photography and dated team marks • December 29, 2026

- [x] Reproduced the #142 archive at #143. Ranked all 2,047 incomplete named venue-seasons, checked all 1,088 modern regular-season selections and reconciled 39 postseason records. See the [local checkpoint](docs/archive-research-10.md) and [coverage](docs/batch-10/coverage.json).
- [x] Reviewed six historical venues with display gains, ten link-only records, 27 additional photo holds, six modern candidates and all five disputed marks. The 1922 Dayton program graphic has two period examples. Keep other seasons unresolved. The four Oakland County aerials remain held. The research script passed with unmodified builders and selectors in temporary fixtures.
- [x] Prevent the 125 unintended modern reference changes identified in [the audit](docs/batch-10/modern-audit.json). Pin the 1985 NJ endpoint and restrict the Dayton program graphic to 1922 without creating a logo-change event.
- [ ] Review the six source links that require host checks separately. Preserve all ten link-only items as evidence and keep the four Oakland County aerials on hold.
- [ ] Continue with 1986, 2000 and 2005 Giants Stadium, then the [remaining queue](docs/batch-10/remaining.csv). Seek unrestricted early grounds and first general views of Pontiac, Franklin Field and Fenway. Recheck original URLs that were rate limited. Resolve mark provenance before expanding any date window.

The research-only checkpoint merged in #144 at `820aab6`.

#### Batch 10 activation • December 29, 2026

- [x] Activate 41 historical photographs, the exact March 1985 NJ crop, six modern photos and the 1922 Dayton program graphic. Preserve all event IDs, the two Buffalo buildings and the original date limits. The [recount](docs/verified-coverage.json) verifies 2,018 of 16,492 illustrated games, 89 venues with a general view and 53 distinct dated designs through 2026.
- [x] Verified the [release](docs/archive-research-10.md#activation-after-pr-144) with the archive and modern selectors, mobile and desktop Chromium, 49 image responses and the repository’s history checks.
- Owner approved activation, merge and deployment. Branch `feature/activate-media-10-4f6c` from #144. Track merge and Pages results in the activation PR.

#### Schedule History card removal • December 29, 2026

- [x] Remove the remaining standalone owner-only History card from modern schedule views as well as archive views (supersedes the contextual bar in 64). Preserve the Time Machine dashboard/brand shortcut, public season archive, Playoff Picture, and planning filters. Source regression and history, Time Machine and playoff model tests passed; mobile/desktop browser retest pending because Chromium is unavailable.
- [ ] Review the schedule with Bears selected and a stadium filter; confirm no History card, Playoff Picture when applicable, multi-year planning and owner Time Machine return. Publication, merge and deployment pending. Local branch `fix/remove-context-history-card-1229` from `3a77839`.

#### Batch 11 • Period imagery research • December 29, 2026

- [x] **Priority (verified locally):** Resolve the eight unillustrated 1995 Soldier Field games with an authentic pre-2002-rebuild view, dated 1995 or a documented applicable interval. Verify display eligibility and delivery separately. Never use the rebuilt venue or imply a view of the selected event.
- [ ] Independently clear Giants Stadium 1986 (19), 2000 and 2005 (18 each), then ranked venue-season gaps. Exclude the 1986 partner-only NJ collection and held Pontiac aerials; preserve exact game IDs and modern-building identities.
- [ ] Resolve the seven disputed Batch 10 marks with period evidence; prioritize early/defunct clubs and 1940s–50s designs. Keep Dayton's 1922 program graphic distinct from an official logo.
- [x] Staged [Batch 11 research](docs/archive-research-11.md), four current-builder photo records, three conditional external records, held/source-only records, seven disputed mark re-reviews and [three tested projections](docs/batch-11/coverage.json). Current main: 2,018 illustrated; proposed 2,070 / 2,098 / 2,155 depending on endpoint and Soldier Field range approval. No new dated marks.
- [x] Owner approved the primary public-domain 1994 Soldier Field photo for the documented 1994–2001 structural era; actual 1994 capture caption, precise endpoint and archive-only range verified. All eight 1995 and 65 total games covered locally. Live photo endpoint and local browser delivery verified; not deployed.
- [ ] Resolve the original agency catalog links and stable direct delivery for 1986 Giants Stadium and the exact 2000 Bills–Jets photo. Keep 2005, partner-only 1986 imagery and Pontiac aerials held.
- [x] Research branch `research/batch11-imagery-4e03d4ee` at verified base `2da3c9c0`; checkpoint commit `712d529`, no active data changed in that research commit.

#### Batch 11 activation • December 29, 2026

- [x] Locally activate the 1994 Soldier Field structural-era reference (65 games) and four exact-year MetLife/SoFi images (52 games) with unchanged marks, modern coverage and prior holds. 2,135 of 16,492 illustrated games; +117. Historical recount, negative date/venue/URL tests, 1,305 modern probes, five HTTP 200 JPEGs and mobile/desktop live-source card checks passed. [Activation checkpoint](docs/archive-research-11.md#local-activation--owner-approved-the-five-recommended-photos).
- [ ] Reconcile latest main and open PRs before separate publication approval. Activation branch `feature/activate-media-11-4e03` off `712d529`; not published, merged or deployed. Giants Stadium mirrors remain held; separate workstreams intact.

#### Historical imagery strategy • Owner clarification, December 29, 2026

- [ ] Prioritize an authentic, dated reference for each documented historical stadium configuration/renovation era (including interior, exterior or aerial where suitable), not an individual photograph for every game. Research facility configuration boundaries and independently supported applicability intervals; retain the true capture date and context. A general venue reference may illustrate multiple games in that documented configuration. Never stretch a photo across an undocumented renovation/rebuild, substitute a contemporary building, or imply it depicts the selected event.
- [ ] Pursue authentic contemporary game-specific posters, programs, tickets and other period marketing when valuable and rights-cleared. Keep them separate from general stadium photographs; preserve exact game ID, original date, creator/source, license and restrictions. Link or hold uncertain material rather than display it. Future research should report verified venue-configuration coverage alongside existing game-card and mark metrics; no target requiring a unique image per game.

#### Batch 12 • Stadium renovation eras and period posters • December 29, 2026

- [x] Reproduced the #148 activation after #149 on `9ac0aa19`. [Research checkpoint](docs/archive-research-12.md) and [venue queue](docs/batch-12/venue-queue.json) distinguish 73 venues with no imagery from five with other imagery but no general view.
- [x] Checked 16 configuration windows across nine venues. [Local projection](docs/batch-12/coverage.json) adds 67 cards at six venues, plus seven conditional Carson cards. Verified exact events, adjacent seasons, attribution, exclusions and unchanged modern selection. Mobile and desktop checks passed in a temporary projection.
- [x] Verified 17 official Eagles poster links, three vintage broadsides, one handbill and three newspaper ads. Keep unlicensed reproductions and unapproved source hosts outside the projection. Two additional artifacts remain held.
- [ ] Review each stadium range and the 17 source-page links before activation. The three Commons ranges and conditional California aerial need explicit builder pins. Recheck the California delivery and attribution. No app changes, publication, merge or deployment in this local checkpoint.
- [ ] Prioritize Pontiac roof eras and Franklin Field surface eras. Continue zero-image venues, especially State Fair Park, Lakeside Park and Civic Stadium. Seek additional original poster records with display rights. Revisit Bellevue publication details and the held 1931 and 1951 items.
- [x] Round 14 reconciled `scripts/test-period-media-ui.py` with the single game disclosure. Archive links remain free of nested disclosures. The test passed at 375 and 1280 px.

#### Batch 13 • Stadium configuration and delivery audit • December 29, 2026

- [x] Inventory documented APFA/NFL facilities through the latest recorded season, preserve aliases and rebuilds, and separate approved periods, same-building references, missing views and delivery failures. Count existing schedule rows only. No individual-game image searches.
- [x] Check Soldier Field before 1994, the 1981 Chicago selection and 1994–99 mobile delivery. Investigate Pontiac, Candlestick, Metropolitan, Tampa, Arrowhead, Lambeau and Texas Stadium. Review prior approvals before proposing new views. Keep source leads, event artifacts and pending research separate.
- [x] Coordinate with Round 13. Research and validation only on research/batch13-stadium-eras-4654 from 7479e9d, fast-forwarded to #152 at 1e88529. Runtime assets, selectors and UI remain untouched.

- [x] [Batch 13 findings](docs/archive-research-13.md) and [league gap table](docs/batch-13/gaps.csv) reconcile 177 physical units, 2,435 stadium-seasons and 17,594 named assignments plus 25 unassigned. The isolated 12-range projection adds 86 seasons and 696 stadium uses, or 694 newly illustrated historical cards. Live mobile emulation passed for 1981, 1988 and 1990–99 Chicago on both surfaces. The 1981 gap remains. No individual-game searches.
- [ ] Continue 13F research from the [Chicago log](docs/batch-13/chicago.md). Check the Fisher LRE0016 flight date and rights, 1981 corner seating, CMAP contractor releases, original Pontiac roof and Vanderbilt. Review the Wisconsin derivative separately. Work through zero-photo facilities and the high-gap queue. Recheck remaining approval evidence and unverified construction periods. Do not conflate links or nearest references with stadium coverage.
- [ ] Before any authorized integration, check all source rights, both interval ends and date labels. Resolve 13 rejected interval pins and one external endpoint without weakening event locks. Prevent out-of-period reference changes in the [negative control](docs/batch-13/replay.json). Check six modern postseason alias misses and 60 failing endpoints including [nine alternate delivery leads](docs/batch-13/delivery-leads.json). Recheck on a phone.
- [x] Owner authorized publication, merge and Pages deployment of the Batch 13 research checkpoint `5fc9c53`. Rechecked main and open PRs before integration. See the linked PR on this commit for final release status. Image activation still requires separate approval.
