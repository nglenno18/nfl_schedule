# Stadium Season backlog

## Interactive introduction

- [x] Separate the welcome title and tagline into their own guided opening section before the three stadium stops. Keep the Seattle map visible without a selected stadium; do not repeat the welcome heading on the stadium stops. Preserve original narration, the three cards and 14 main steps. Verified standalone title/tagline, unfiltered first map request and back navigation, original narration across all stops, real cards, 14-step flow and regression suite. Live visual verification pending merge.

- [x] Change the demo's starting team to Seattle; replace the opening LA/SoFi stop with Miami/Hard Rock Stadium, preserving the other narration, guided popouts, and deliberate Bears/Denver example. Verified real Hard Rock Stadium card, unchanged remaining narration and 14-step navigation, Seattle filters, and actual projected trips in 2028/2030; merged and deployed in PR #99; verified in desktop browser.

- [x] Replace the opening's tappable text with three consecutive guided popouts: LA/SoFi, Mahomes/Arrowhead, and Chicago/Soldier Field. Use the exact script and a real stadium card in each, with Next/Back inside the popout and an automatically selected map pin. Prevent users from scrolling the underlying app during the tour; lock the preview during welcome and Google sign-in while keeping intended later modal interactions available. Keep app state isolated and preserve 14 main steps and the copy link. Verified exact narration across the three stops, actual collapsed/expanded stadium cards, forward/back navigation, locked welcome and sign-in frame, and isolation in the targeted automated tests; Merged/deployed in PR #98 and verified in a desktop browser; physical mobile verification pending.

- [x] Implement interactive welcome pitch: tap the original LA, Mahomes/Arrowhead, and Soldier Field/Chicago phrases to select their actual stadium on the live preview map and display matching games. Preserve the verbatim script, 14 steps, copy link, and isolated demo state. Implementation verified by automated transcript, example selection/deselection, real stadium key, isolation, sharing, Game Day, network and asset tests. Merged in [PR #97](https://github.com/nglenno18/nfl_schedule/pull/97) and verified on the live site. Superseded by the guided popout design above.

- [x] Implement the 14-step tour: restore the original opening pitch, consolidate Division Rotation and the Denver matchup/Game Plan callouts, retain the actual app views and copy link. Implementation verified by the transcript/navigation, isolation, sharing, Game Day, network, and asset-stamp tests against PR #95 and the latest schedule data on 2026-12-27. [PR #95](https://github.com/nglenno18/nfl_schedule/pull/95) records integration status; check the GitHub Pages deployment for live status.
- [ ] Verify visual layout and scrolling on a physical mobile device, especially the longer opening popup.
- [ ] Consider defaulting the Cheer Chart example to a genuinely competitive playoff goal when the illustrated team has clinched a berth. This is a suggested refinement, not approved implementation scope.
- [ ] Add Rivalries jersey release countdowns and scheduled debut games to Division Rotation when the information is available; identified in the original tour brief as planned, not yet verified implemented.

## Division Rotation

- [x] Remove the formula banner and shorten the descriptions without losing all three standings-based opponents or future pairing/host data. Verified concise descriptions, no formula box, all years grouped by host, and actual dialog navigation through 2036. Merged and deployed in PR #99; verified in desktop browser.

- [x] Add all three prior-season same-place opponents to the real Division Rotation page, including the two same-conference standings opponents and the cross-conference 17th game. Explain the complete 17-game formula and show later years for each pairing from available schedule data, distinguishing home/away for standings games and projected seasons. Verified all indexed seasons 2023–2036, both same-conference home/away pairings per division, the 17th-game pairing, recurrence years and hosts, and actual dialog year navigation. Merged/deployed in PR #98 and verified in a desktop browser.

## Development policy

- [ ] Reconcile the project AGENTS.md policy against the newer canonical dev-skills revision (conditional phase separation and consistent thread naming) via an approved documentation update.
