# Why They Play across the NFL archive

December 29, 2026. Isolated checkout 16e1031cd418, branch research/why-eras-16e1, base 29a7299c269bfccdfd6d33555a61b6836998db9f. Head is the commit adding this checkpoint, the three research files below and TODO.md. Combined with the venue reviews in PR #133.

## What the evidence supports

The [era register](why-eras.json) covers 107 seasons with 16 regular-season periods, eight postseason periods and five exceptions. End years are exclusive. Use the season year even when a game takes place in January. Check the exception first. Then select the phase and era. Cite the underlying schedule as well as the linked source for any claim about an actual pairing.

- In 1926 owners arranged schedules. A repeat game can be documented without knowing why two owners agreed to it. The 1932 title decider needs its own explanation despite the regular-season tag.
- The 1933 division split established a route to the championship. Four pairs of division opponents met just once in 1945. In 1960 Dallas met every other team once. Atlanta did the same in 1966.
- In 1967 the Packers yearbook gives a six-plus-four-plus-four plan. In 1968 the Giants and Saints switched divisions. Green Bay played the Saints and missed the Giants, so matching only on the current division would misdescribe that year's cross-conference games.
- In 1976 and 1977 the Seahawks and Buccaneers met as expansion partners. Over those two years each faced all 26 existing teams. Their division labels alone would predict the wrong number of meetings.
- The early 1980s guides explain how a first-place club could draw fourth-place opponents. In 1999–2001 the AFC Central alone required ten division meetings per club. A modern same-place explanation would mislead in both cases.
- For postseason games, use the recorded round and cited format. Verify actual seeds, tiebreaks, byes and intervening results before claiming why two teams advanced to meet. Do not add missing AFL games, championship games or canceled fixtures.

## Reproduction and limits

Run from the repository root with Python 3 and assertions enabled.

- `python docs/why-audit.py` regenerates the [season audit](why-seasons.json).
- `python docs/why-audit.py --games` emits one JSON line per 2002–2026 regular-season matchup. Join by season, phase, away and home. Resolve citations from the era register. This derives opponent categories only. No host rationale, stadium, rank number or broadcast reason follows from the classification.

The [audit](why-audit.py) uses data/history/results through 1998, data/matchup-history.json for 1999–2022 regular seasons and 1999–2025 postseason, and data/seasons for 2023–26 regular schedules. It intersects data/history/alignments.json with actual participants. The meeting histogram counts unordered pairs in the same listed group, including zero meetings. It measures observed frequency, not an obligation. The 2026 schedule includes unplayed games. Postseason is unknown for 2026.

Modern full blocks require all 16 distinct pairings. The remaining four-pair blocks identify standings slots under the applicable formula. The canceled 2022 game completes the planned block only. The 2002 transition needs separate prior-rank evidence. No standings tiebreaks were reconstructed. The 2023–26 comparison is a same-data consistency check.

Verified 16,989 regular schedule rows and 630 postseason rows, including 6,495 modern regular matchups. Tested annual coverage, slot totals, recent category agreement, expansion opponents and exceptions. No runtime changes or UI tests. Further verification of early contracts, year-specific pre-2002 formulas and individual playoff paths remains open.
