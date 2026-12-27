# Stadium Season backlog

## Interactive introduction

- [x] Implement interactive welcome pitch: tap the original LA, Mahomes/Arrowhead, and Soldier Field/Chicago phrases to select their actual stadium on the live preview map and display matching games. Preserve the verbatim script, 14 steps, copy link, and isolated demo state. Implementation verified by automated transcript, example selection/deselection, real stadium key, isolation, sharing, Game Day, network and asset tests. Branch: `tour/interactive-opening-map`; merge, deployment and live visual verification pending.

- [x] Implement the 14-step tour: restore the original opening pitch, consolidate Division Rotation and the Denver matchup/Game Plan callouts, retain the actual app views and copy link. Implementation verified by the transcript/navigation, isolation, sharing, Game Day, network, and asset-stamp tests against PR #95 and the latest schedule data on 2026-12-27. [PR #95](https://github.com/nglenno18/nfl_schedule/pull/95) records integration status; check the GitHub Pages deployment for live status.
- [ ] Verify visual layout and scrolling on a physical mobile device, especially the longer opening popup.
- [ ] Consider defaulting the Cheer Chart example to a genuinely competitive playoff goal when the illustrated team has clinched a berth. This is a suggested refinement, not approved implementation scope.
- [ ] Add Rivalries jersey release countdowns and scheduled debut games to Division Rotation when the information is available; identified in the original tour brief as planned, not yet verified implemented.

## Development policy

- [ ] Reconcile the project AGENTS.md policy against the newer canonical dev-skills revision (conditional phase separation and consistent thread naming) via an approved documentation update.
