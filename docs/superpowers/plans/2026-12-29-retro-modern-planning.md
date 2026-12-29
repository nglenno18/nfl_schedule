# Retro map and modern planning refinement — Implementation plan

Approved scope: four refinements in the build handoff. Base 2f61f4329a4ad33579afb176bbc585f3b7c2cc02; isolated clone feature/retro-modern-planning-2f61f43. No research/data edits or remote publication before approval.

- [x] Reproduce modern range regression in Chromium; preserve all modern calendar rows and map-filter counts in season-pages.js. Historical range paging remains; mixed ranges retain archive navigation and show aggregate modern rows.
- [x] Test historical and modern AFC round direction on narrow/wide displays; mirror AFC only, preserve championship and round links (era.js, playoff-league.js, style.css).
- [x] Test distinct land, water, boundary and paper styles for 1970/80/90/2000; use illustrative cartographic treatments, not invented historic roads or boundaries (season-travel.js, style.css).
- [x] Test selected cards in archive and modern sheets; add readable two-team scoreboards, period marks where documented, date/stage/venue and projection status; preserve star, visits, archive links and rotation (historical.js, matchup.js, style.css).
- [x] Run targeted browser tests, regression tests, standard local CI checks; stamp assets; update TODO.md with evidence and review diff before requesting permission to publish.

## Verification checkpoint

- New regression script reproduced all four missing behaviors before fixes, plus the mixed-range aggregate option and selected archive photo.
- Final new browser suite passed at 375 and 1280 px. Visual inspection of the four map themes and both selected-card layouts at 375 px.
- Existing browser tests passed: matchup, stadium history, record notes, results, archive photos and history round 7 (before the final aggregate/photograph refinement; other listed browser checks rerun after it).
- Node checks passed: historical integrity, results, Time Machine, ownership, stadium route, adaptive map, playoffs, matchup, intro, Game Day, networks, network UI, asset stamps, playback index and schedule validation.
- Existing round-8 Fit assertion failed identically on clean base and feature; tracked separately in TODO. Remote media was blocked or mocked, not independently live-verified. No actual account writes or deployments.
- Main rechecked at 2f61f43 prior to publication gate. Changes are limited to app UI, test, asset hashes and documentation.

Owner refinement before publication: 1990s original arcade-football CRT/neon theme; 2000s original console-football green/steel broadcast treatment. Preserve all existing pins, labels, geography and routes. Updated browser regression checks dark-map colors, route contrast, distance-scale contrast and zoom; inspected mobile screenshots.
