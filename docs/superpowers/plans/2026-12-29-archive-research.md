# Stadium Season research and asset integration

Implementation checkpoint for the approved continuation of the archive. Branch `research/period-archive-c047-6` in isolated worktree `archive6`. GitHub main base `f4551e6a359811f393bc428cbad087935d66ba3e`. Checked universal policy blob `54731295`. Prior scope and constraints in [archive checkpoint](../../verified-archive.md), [stadium history](../../stadium-history.md) and [design](../../nfl-history-design.md). Preserve canonical results, map routes, the two notices and the independent UI work.

1. Confirm baseline with `node scripts/verified-coverage.mjs`. Compare the earlier private research archives to the current registers. Separate evidence, holds and display permission.
2. Check direct files, source metadata, dated attribution and usage restrictions. Add season, tenure and negative cases before editing js/venue-evidence.js, js/stadium-history.js and js/era.js. Pass years to existing surfaces. Keep unknown images absent. Check real image content independently of simulated browser delivery.
3. Cross-check remaining game IDs and disputed sites. Register corroborated venues in data/history/sites.json. Rebuild the existing coverage and timeline outputs. Investigate coordinate precision and dated facility facts. Verify franchise evidence against team and institutional histories, without changing identity keys.
4. Compare proposed venues for completed games with data/seasons by game ID, date, participants and scores. Report disagreements and alternate locations. No blanket overrides.
5. Run targeted data tests and desktop/mobile browser checks for credits, fallbacks, dates, selection, both notices and archive navigation. Inspect combined diff, check main for overlapping changes, record results and next steps. Publication, merge and deployment remain separate.

## Reviewed checkpoint

The isolated branch fast-forwarded to the verified main trees for PR #130 (`8c8d119`) and PR #131 (`ade6f52caa4135b2cfdd0f036a74d7bd367cc6d0`). Kept the new policy, automatic card display, calendar follow, playoff behavior, UI tests and backlog. Reapplied only the archive year, game ID and photo handling changes to overlapping JavaScript. Regenerated import-map hashes. No production or access changes. Owner authorized one branch and PR. No approval for merge or deployment of this batch.

The [report and manual tests](../../archive-research-6.md) record outcomes, links, disputes and follow-ups for all six areas. Runtime inputs, source and reuse registers, provenance and coverage are in data/history and docs. The branch diff and pull request identify the final publication SHA. The private packet, vendor feed, image binaries and user data stay out of Git.

- Ran 18 Node archive modules including regenerated data checks, all new tests, historical identities, results, playback logic, reference and image selection. Also passed the playback index check, asset stamp check, schedule validation and whitespace review.
- Ran Chromium at 375 and 1280 pixels on the combined checkout. All 15 targeted scripts passed, covering photos, automatic card selection, history rounds 2–5, venue cards, the stadium journey, team marks, evidence, season schedule, results, owner access, archive links and record notices. Time Machine and ownership also passed separately before the final UI reconciliation.
- For the four new card samples, browser interception served the previously fetched Commons preview bytes locally. Live third-party delivery, device behavior and post-deploy checks are still open. Missing images collapse gracefully. Source and direct-file checks were separate from browser tests.
- Reproduced the modern report using the private proposal directory and the 2023–26 subset of games.csv at blob `b6a06f52ad57609e251faf91d0942f7a2cc1d4c6`. Its published report contains the aggregate and exceptions only.
- Independent review caught two stale 1926 test expectations, a Pittsburgh event photo needing its game ID, an oversized Wrigley source and a duplicate history reference. Corrected all five before the final checks.

For the next batch, update the rights registers first. Run `node scripts/build-period-photos.mjs --write`, `node scripts/test-results.mjs --write`, `node scripts/stadium-history.mjs`, `node scripts/build-history-playback.mjs`, `node scripts/verified-coverage.mjs --write` and `node scripts/stamp-assets.js` when applicable. Run the corresponding checks and review the [open work](../../../TODO.md).
