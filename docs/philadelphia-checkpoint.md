# Philadelphia research • December 29, 2026

Isolated clone 16e1031cd418, branch research/philadelphia-16e1 at the commit containing this checkpoint, [structured evidence](philadelphia-evidence.json) and TODO.md. Base cbd6123ac6c53880a8965540b2e6d484f1e0f29d. Combined with Buffalo and Why They Play in PR #133.

## Findings and integration

- Eight distinct NFL gamebooks verify all 2025 regular-season Philadelphia home sites by opponent and date, including January 4, 2026. Join on game ID and compare the private proposal file before import. The site ID comes from the public archive. The private rows were unavailable. Across these two branches 18 of 1,029 assignments have game-specific evidence, leaving 1,011 outside these reviews.
- The 2018 Temple guide dates the football capacity observation. Avoid adding the 2014 seat increase again.
- Use the 1939 name only for the documented season. The Gazette ties the game to Will Rogers Stadium. Contemporary trade reporting confirms the name and the resort documents relocation. Broadmoor West covered both an arena and a stadium. A site plan is needed to locate the field.
- The 1954 Rams guide adds score evidence only. Both 1950 alternatives remain. Total holds remain 25 unknown and 121 named without a point.
- Enrich the existing PHI franchise event dated July 8, 1933. Preserve its sources and the confidence of the grant itself. The moderate rating concerns the added financial detail. The PFRA editions share a lineage. Keep Frankford separate and retain the competing accounts.

## Checks

Passed targeted checks for gamebook dates and venue text, unique games, schedule dates, participants, completed results present, override exclusion, site keys, decision and coverage membership, franchise source references and capacity. No UI or runtime changes. Full regression and browser tests skipped. Stop here pending approval.
