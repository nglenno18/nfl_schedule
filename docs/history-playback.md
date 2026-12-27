# NFL History & Time Machine — Phase 3 implementation and review

Scope authorized 27 December 2026. Phases 1 (#109, 5562b7f) and 2
(#111, bca2d7b) are ancestors of main 7b49bc8 (#110). This implementation
is isolated on `history/time-machine-7b49bc8`, rebased onto 32e9713 (schedule refresh only). It does not change canonical
identity, alignment, game, venue, modern schedule, or saved-list records.
Merge and deployment require separate owner approval.

## What to test

1. On an ordinary schedule open **History & Time Machine**. The current
   season map and its season rail appear without autoplay. Tap MetLife or
   SoFi: choose among the actual current tenants. The text location list
   offers the same actions, including unmapped records.
2. **Explore a Franchise**, search Staleys and select Decatur Staleys.
   Advance to 1921: the documented Decatur–Chicago path appears; jump to
   1922 to see the Bears identity. Use the city and venue lists, map zoom,
   reset and keyboard pan. The 1996 Browns gap does not inherit Ravens games.
3. **Play NFL History** starts at 1920 with Quick Tour. Switch Full History
   for additional stops. Select Franchise Journey or City History through
   the directory. Custom can constrain years, categories and seconds per
   event. Turn Automatic off to step manually. Previous/Next step between
   eligible event years; simultaneous events are selectable. Automatic Quick
   and Full run through intermediate seasons; filtered modes jump between
   eligible stops. Replay repeats an event, scrubbing pauses, and evidence
   expansion pauses the countdown. No autoplay occurs on entry or resume.
4. In City History search Chicago; inspect observed venue dates. A 1932
   Chicago Stadium pin opens its actual decider; inspect Why They Play,
   then return. Zoom and year persist. A modern game card and Stadium List
   or selected stadium card offer History links too. Browser Back/Forward
   preserve deliberate history selections; automatic movement replaces
   the current entry. Legacy schedule hashes remain valid.
5. Exit a journey and enter History again; Resume restores the prior year,
   mode, bounds, selection and paused position. Clear saved exploration;
   the browser-local resume record disappears. Storage failure falls back
   to in-memory resume during the page session. No account data is sent.
6. At phone and desktop widths inspect the collapsible detail panel,
   sticky season/transport controls, focus, keyboard, narrow map hit
   targets, reduced motion, rapid year scrubbing and missing-data retry.
   Verify normal schedule filtering, Game Day, tour, game cards, sharing
   and visits are otherwise unchanged.

## Data and design boundaries

- The event model derives year-precision membership, identity, relocation,
  temporary combinations, organizational transfer, and alignment events
  from the Phase 1 manifest and records. Derived events link the original
  source register. No year-only evidence acquires a fabricated date. Quick
  selects major events; Full includes all derived significant events.
  Ownership networking, archival media, era-specific design, narrative
  chapters and advanced rivalry analysis remain Phases 4–6.
- `data/history/playback-index.json` is a compact, deterministic summary of
  the Phase 2 archive (103 years, 91 dated championship/decider records).
  It includes year venue counts, mapped points or unresolved locations,
  documented participants and one game key per observed venue. The
  first observed appearance is **not** an opening date, and an observed
  range does not prove continuous tenancy. Dated On This Day entries are
  drawn only from this limited set of actual dated records and omit the
  module when nothing matches. Current-season counts use the existing
  modern schedule and current home assignments; earlier modern schedules
  map only explicit venues rather than back-projecting current homes.
  Unknown sites remain unknown; Phase 2's 9,955 missing sites are unchanged.
  Historical home/secondary/temporary occupancy classifications,
  renovation dates, capacity and full venue history remain unavailable
  absent evidence; no classification is guessed. Incomplete markers are
  still listed. Joint clubs without a single documented market are not
  invented as city markers.
- The existing lower-48 Albers map is reused. For cities without precise
  venue evidence the UI uses visibly approximate market areas, **not stadium
  pins**. City areas are independent approximate geographic facts from the
  MIT-licensed [US Cities Database, pinned
  ab0961970](https://github.com/kelvins/US-Cities-Database/tree/ab0961970d41f43f731314ef6f91e36606aafaac)
  (CSV; source upstream is noted in its README). The extract rounds city
  coordinates to 0.1° before projecting; the original license is retained.
  Modern locations are not evidence of historical venue occupancy.
  Ambiguous/unresolved markets (e.g. Oorang, regional labels) remain
  unmapped. The 1921 Bears move uses approximate Decatur and Chicago city
  areas, not asserted stadium positions.
- The catalog, venue summary and city areas are requested only when opening
  History. The 232 KB uncompressed summary is loaded once instead of
  fetching every archived game file during playback. The selected modern
  season loads on demand with an abortable request and a three-season
  bounded cache; stale requests cannot overwrite later years. No imagery,
  third-party runtime API, credentials, or personal identifiers added.
  Phase 1 catalog ends in 2026; extend the canonical catalog for subsequent
  seasons before publishing them in the historical timeline.
- The app exposes the existing schedule and Why They Play for modern
  records. Historical results gain contextual Why They Play text only
  where supported (e.g. documented championship context or post-2002
  same-division opponents); precise reasons otherwise explicitly unknown.
  No future scheduling formula is applied to early games.
- Public hash parameters are limited to view/year/mode/entity/event,
  validated date range, categories and speed/manual setting. Map bounds,
  selection, detail-sheet state and scroll position live in browser
  navigation/local resume, not in public links; invalid keys are dropped.
  The return path from a schedule uses actual archive/team/game keys.
  The user's regular schedule filters and saved personal lists are not
  reset by History playback. Resume and archive are independent.

## Reproduction

Run from repository root:

```sh
node scripts/history.mjs
node scripts/test-history.mjs
node scripts/test-results.mjs
node scripts/build-history-playback.mjs --check
node scripts/test-time-machine.mjs
node scripts/validate.js
node scripts/stamp-assets.js --check
# One terminal
python -m http.server 8124
# Another terminal; set CHROMIUM to a local Chromium executable
CHROMIUM=/path/to/chromium python scripts/test-time-machine-ui.py
```

To refresh the derived index after changes to the source archive run
`node scripts/build-history-playback.mjs`; review the diff.
To reproduce city areas, acquire the pinned `csv/us_cities.csv` from the
source above and run `python scripts/build-history-map.py /path/to/us_cities.csv`.
Projection is checked against the existing map using stadium controls. The
new read-only PR workflow verifies the historical checks, index and asset
versions. No historical media or new deployment workflow.

## Verification checkpoint

- All Node test suites, Phase 1/2 validators, history-playback index check,
  source CSV projection reproduction, schedule validation and asset stamp
  check passed on 32e9713 plus Phase 3. Historical schedule and matchup
  Chromium regressions passed at 375 and 1280 px.
- New browser suite verifies the actual route, shared venue chooser, mode
  filters, manual and automatic advancement, uninterrupted no-story playback,
  reduced-motion preference, keyboard, rapid scrubbing, archive game and
  return navigation, deep links and reload, resume and clear, blocked resume
  storage fallback and both manifest and season-fetch retry. No historical
  network requests on ordinary modern entry. Local light-mode screenshots
  at 375 and 1280 reviewed; physical-device and full visual-accessibility
  checks remain manual.
- Independent read-only Superpowers review found no critical blockers;
  important temporal identity/disputed evidence, event-card-free playback,
  map/panel restore, and post-failure retry concerns corrected and retested.
- Existing tour browser test fails at the 375 px Playoff standings control
  visibility assertion, reproduced on unchanged 7b49bc8 and Phase 3.
  This pre-existing issue is already recorded in TODO.md; it was not altered.
  All tour Node regressions passed. No merge or deploy performed.
