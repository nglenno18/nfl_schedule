# Stadium Season backlog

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
- [ ] Investigate the existing 375 px introduction guide test failure. Playoff control outside frame, reproduced on both #109 and the Phase 2 branch.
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
- [ ] Check real sign-in, phone touch targets, calendar legibility, and animation during owner review. Changing the archive team in the local filter still leaves the original URL unchanged. Consider preserving archive filters in copied links and on reload.

Isolated checkout review, branch feature/history-season-62-67 from merged #118 at ab1554c. Tested synthetic sessions and signed-out Chromium at 375 and 1280 px. Access, season exploration, results, matchup, ownership and playback suites passed, plus 12 Node suites, data validators, playback index and asset stamps. No changes to historical source data. Awaiting PR review and separate release approval.

#### 68–73 — Historical team selection and game navigation

Owner review of #119. Recheck at phone and desktop widths, preserving public schedules and owner-only History tools.

- [x] 68. Separate champion from selected team. Show Akron Pros with a verified era logo where available or clearly identified substitute. Below the team show a compact dotted timeline with years, icons and contemporary names for the same franchise only. Test Decatur Staleys → Chicago Staleys → Chicago Bears and preserve disputed Akron labels.
- [x] 69. Packers → 1920 clears the filter and leaves the Akron champion prominent. Preserve selection across years under the correct historical name. For absent teams keep the choice visible with first league year and explicit actions to jump to 1921 Green Bay or explore 1920 Akron. Never link Akron to Green Bay as a predecessor.
- [x] 70. Pan to and highlight each documented game location on step, playback and direct selection. Keep map visible, honor reduced motion and clear stale highlights for unknown sites. Test repeat venues and filtered gaps.
- [x] 71. Expand season evidence into a visual bracket with era team marks, rounds, scores and winner icons. Retain sources. For 1920 show the league vote and champion, for 1932 the special decider. Avoid invented playoff rounds.
- [x] 72. Suggest documented opponents and stadiums from the selected team and season with game counts. Narrow venues by opponent, preserve broader historical matchup lookup and reset stale choices. Check missing venue coverage.

- [x] 73. Offer opponents from other eras and suggest shared APFA/NFL membership ranges, retaining gaps. Open the available archive years with both teams selected. Distinguish shared seasons from documented games. Show each team's years when they never overlapped.

Approved build in isolated stadium checkout on feature/archive-team-journeys from main 0ea50eb4150e7d861ed7ac3a7e7b605ebb106a01. Local verification passed for era overlap, results, asset stamps and Chromium at 375 and 1280 px (era, results, season history and access). Checked GB in 1920, Akron 1921–26, no overlap, 1994 map movement and bracket connectors. Akron uses a custom illustration, same-name modern franchises use current marks with initials as fallback. External logo delivery, real account sign-in and physical phone testing remain unverified. Historical data unchanged. Pending PR integration and deployment approval.

#### 74–80 — Season navigation and stadium history

Follow-up to merged #120 (833dc16). Approved for implementation. Keep historical schedules public and existing History / Time Machine access restrictions intact.

- [x] 74. Hide the franchise track for unchanged teams, including Green Bay. Show genuine changes of name or market, ignoring identical adjacent labels. Preserve inactive-season guidance.
- [x] 75. Place a home stadium timeline beneath franchise changes, or directly beneath the selection when no franchise changes exist. Include dates, shared and overlapping homes and venue renames. “Show on map” animates dated dotted paths between verified locations. Support stepping, replay, reduced motion and return to game view. Distinguish missing locations from confirmed stops.
- [x] 76. Remove the standalone champion banner. Reveal the champion with the playoff bracket or the era's actual title decision. Retain sources.
- [x] 77. Strengthen the bracket with connected winners, readable rounds, byes where documented, dates, scores, team logos, and tappable game details. Source era-specific marks for historical teams across brackets and timelines. Label substitutes where authentic assets are unavailable.
- [x] 78. Game rows below the map, calendar cells and bracket games should all bring the stadium into view, including without a team filter. Highlight the pin and show a stadium photo and sourced stats, with dates and explicit gaps. Clear stale map and card information for unknown venues.
- [x] 79. Multi-year selections need swipe, previous/next, and direct season selection with position in range. Preserve filters and range totals across years. Test a range crossing 2022–23.
- [x] 80. Unify historical and modern filters using the current picker, consistent selected chips and reset behavior. Retain era names, defunct teams, season-specific opponent and stadium suggestions, and shared-year shortcuts.

Isolated build on feature/stadium-history-74-80 from main 833dc162168033f288484f14e06efe3ba55435ac. Changes span archive filtering, range navigation, stadium evidence and playback, bracket presentation and tests. [Sources and coverage](docs/stadium-history.md). Local checks passed for history, results, era, venue facts, ownership, playback, asset stamps and Chromium at 375 and 1280 px (stadium history, season history, era, results, access, Time Machine and matchup). Awaiting PR review and separate merge approval.

- [ ] Extend observed home dates to verified tenures beyond Green Bay and Chicago. Forty team IDs have venue observations or curated periods. Map support covers 131 of 139 original named records, including aliases. Eight sites lack a map point and many games lack any site evidence.
- [ ] Check actual third-party media delivery and attribution in a connected browser. Expand era marks, stadium photos and dated capacity sources where only substitutes or missing data are shown. Physical device and real sign-in verification remain outstanding.

- [ ] Investigate the existing 375 px introduction header test failure. The Playoff standings control falls outside the frame in the starting lineup step on both unmodified 833dc16 and the refinement build. The guide ring aligns. Retest scripts/test-tour-ui.py at all three widths after the targeted tour fix.
