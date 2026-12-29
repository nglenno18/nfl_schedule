# Historical venue facts

The archive loads [the facility register](../data/history/facility-evidence.json) when someone opens **Venue facts**. A failed request leaves the original summary visible. Selecting another game creates a new card, so a slow response cannot overwrite a later selection. This file never assigns venues to games or positions to the map.

The first edition contains 43 facilities, 31 dated seating observations and 57 listed improvements. It draws on the 39-facility research batch and four additional checks for Canton, Newark, Charleston and Johnstown. Each row cites its evidence. Only historical facts and links are included. The source articles, graphics and maps remain with their publishers.

## Reading the register

- Use the facility ID from the game or home-period record. Never match by city, club, nickname or a partial string. Alias labels share the same register entry. The two Green Bay City Stadium facilities and the two St. Louis Busch sites have separate identities.
- Name windows support selected season labels. The start year is inclusive and the end year exclusive. A missing window is unresolved. In particular, the Orange Bowl sources disagree about the rename.
- Dates retain their available precision. A new building on the same land has its own history. The historical opening year at Newark, for example, refers to the original structure.
- A seating figure is a snapshot in its specified configuration. Do not extend it across seasons, equate it to attendance or use baseball seating for football. The Milwaukee opening figure is specifically labeled as baseball. Improvements include expansions, renovations and equipment upgrades.
- Canton’s Lakeside Park is corroborated by a dated box score. The location reference describes overlapping ballparks in the larger amusement park. A precise 1920 playing field still needs a contemporary map.

## Checks

Run `node scripts/test-stadium-history.mjs` and `CHROMIUM=/path/to/chromium python3 scripts/test-facility-evidence.py`. The Python check supplies its own local server, blocks remote media, and exercises phone and desktop widths, the two City Stadium identities, Shibe Park, request reuse and offline fallback.
