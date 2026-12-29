# Buffalo venue review • December 29, 2026

One local batch after #132 (3eb477f). Isolated clone 16e1031cd418, branch research/venue-audit-16e1, base cbd6123ac6c53880a8965540b2e6d484f1e0f29d. The branch tip contains this checkpoint, [evidence](buffalo-evidence.json) and the TODO update. Prepared for pull request review. Merge and deployment pending.

## Decisions

- The two 1923 ties remain open. On November 4 the team log places the game in Buffalo while the linescore places it in Cleveland. On November 25 both agree on Buffalo but disagree on the field. Check local papers dated November 5 and 26. Do not change host order.
- The 13 Canisius games predate the 1925 grandstands. A campus description and a later capacity cannot establish the earlier field center. Retain all 25 unknowns and 121 missing points. Low confidence applies to assigning a site or pin.
- Join facilities by building ID. Keep approximate seating separate from exact capacity. Keep both Orchard Park coordinates pending surveyed footprints. Merge the absence by id and half-open interval, resolving franchise keys against franchise-evidence.json plus the supplemental source. The PFRA hearing account supports a conditional return. It does not establish a Duluth transfer, uninterrupted legal continuity or a link to the modern Bills. Treat PFRA editions as a single lineage.
- Nine NFL gamebooks identify Highmark for the 2025 season, including January 4, 2026. The Jets recap and the AP account of the September 17 Detroit opener distinguish the two buildings across the street. The latter independently confirms the new venue beyond the Bills recap already in modern-names-6.json. Never join on BUF00 or the display name alone.
- Ten of 1,029 venue assignments checked against independent game evidence, 1,019 outside scope. Reconstructed keys from public season files and the Batch 6 name register. The private proposal directory was unavailable for direct row comparison. Join by ID and recheck date, teams and site before import. Leave overrides intact.

## Verification

Targeted Python assertions passed for unique regular game IDs, dates, participants, completed results, absence of overrides, season-specific building IDs and names, hold membership, Canisius event labels, franchise interval and source keys. No runtime files changed. UI and full regression tests skipped. Stop here pending approval.
