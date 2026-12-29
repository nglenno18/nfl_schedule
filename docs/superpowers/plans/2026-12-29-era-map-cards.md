# History and Time Machine refinement plan

Isolated checkout `stadium`, branch `feature/era-map-cards-2193`, initial base `2da3c9c0cf8ee94e54246e04f264c53235d1d0a6`, reconciled base `c323251702a6ed56ae7f2fe3a4719df5ecf1ab14` (#148). The owner approved the [design](../specs/2026-12-29-era-map-cards.md) and local build. See [TODO](../../../TODO.md) for review IDs and release status.

1. Reproduce sparse seasons, expanded standings, stretched pills, missing card details and Fit in Chromium at narrow and wide widths. Verify projected counts and date eligibility separately.
2. Change filtered rendering in view.js, standings in historical.js and playoff-league.js, and fact disclosure layout. Keep the season selector independent of results.
3. Extend the historical atlas controls with league and opponent selection. Style the selected eras and exercise zoom, Fit, keyboard and return navigation. Diagnose route label collisions separately.
4. Reuse gameScoreboard, dated venue disclosures and the matchup sheet. Connect results, postseason and saved games. Test historical scheduling against the repository evidence and actual season alignments. Preserve source links and the access boundary.
5. Stamp assets, run focused browser and model checks, inspect the diff, reconcile the backlog and recheck upstream. Hold publication, integration and deployment for separate approvals.

## Local retest guide

Run a static server on port 8124 and point `CHROMIUM` to Chromium. Use a fresh browser context at 375 and 1280 px, plus 320/390 px for label and card checks. No live account is required.

| IDs | Browser checks in scripts/ | Test case |
| --- | --- | --- |
| 1A–C, 2A–B | test-retro-modern-ui.py and test-refinement-ui.py | CHI at GB vs BUF in 2027–36. Switch across 2022/23. Compare 1920 records with 1995 and 2025 playoff years. |
| 3A–B | test-retro-modern-ui.py and test-league-atlas-ui.py | Compare GB in 1975/85/95/2005. Zoom out and select opponents on the 1995 map. Repeat the GB and DET combination across the archive boundary. |
| 4A–C, 5, 6A–D | test-refinement-ui.py, test-matchup-ui.py and test-archive-photos-ui.py | Check score and sourced venue for each opening path. Compare 2001 visits with the 1995 archive and CHI at BUF in 2026. Verify Denver tag widths after image load. |
| 7 | test-history-round8-ui.py and test-history-stories-ui.py | Verify both Packers city groups after Fit, including narrow screens and interrupted motion. Check the 1940 Washington tenure on a selected clustered pin. |
| 8 | test-history-access-ui.py and test-time-machine-ui.py | Start signed out, use the owner fixture, navigate to the 1932 title decider and return. |

Run `node scripts/test-archive-rotation.mjs` against the unfiltered archive and the existing era evidence. Run the history checks, schedule validation, playback and asset stamp checks before integration. Run test-archive-11-ui.py with verified local previews for #148. The dated photo register stays outside this patch. The initial comparison used #148 at `533c2379`. After #148 merged into main, both backlog entries were retained and the generated asset block was rebuilt.
