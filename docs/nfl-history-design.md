# NFL History and Time Machine — product and technical design

Approved design • Stadium Season • 27 December 2026

The [20 interview decisions](../TODO.md#future-work--nfl-seasons-and-team-history) define scope. Start league-wide in 1920 with the APFA/NFL, including defunct clubs. Exclude other leagues’ seasons and games until the future expansion. A merger may appear as an NFL event without importing the other league’s schedule. Approval of this document alone does not authorize coding or release.

## What a visitor can do

Open History on the current season. Keep the existing map controls and a season rail visible. Place **Play NFL History** first, followed by **Explore a Franchise**, **Explore a City** and **Resume** when available. Put the searchable directory, featured stories and sourced On This Day entries below the primary actions. Omit empty modules. On desktop dock details beside the map. On phones use a collapsible bottom sheet with the selected year and transport controls pinned. Keep the selected marker above the sheet.

**Example journey.** Search for the Staleys, select a historical identity and see its years on the Bears timeline. Step through a move. The map follows the route and the card explains the change. Select the event year to see the league around that team. Open a game, inspect Why They Play and return to the same year, team, map bounds and paused position. Show the name used on the game date throughout. A stadium with several tenants opens a team chooser for the selected year.

**Play.** Rewind to 1920 on a fresh league tour. Proposed default is Quick Tour with storytelling on. Full History includes all significant events. Franchise Journey and City History filter the event sequence. Custom selects dates, categories and speed. Preview upcoming stops. Manual mode waits for Next. Automatic mode advances after a visible countdown at chapter stops. Pause the countdown when reading details. Group simultaneous events and let users choose among them. Scrubbing pauses playback and cancels stale transitions. Skip, replay, rewind and switch off storytelling without losing position.

**Presentation.** Brief events get illustrated pin callouts. Major events get a map transition, period image and written narrative. Expand either for evidence. Offer independent era styling as specified in decision 13C. Use text and team colors as fallbacks. Provide captions, keyboard controls, visible focus, a synchronized text list and a reduced-motion mode that changes locations instantly. Do not autoplay on entry. Save resume state locally by default, with a clear option and a working fallback when storage is disabled.

**Map language.** Solid paths follow official moves. Dashed paths show operations transfers. Label ownership and merger links with distinct icons and text in a legend. Display the selected relationship layer only to limit clutter. Distinguish city moves from venue changes. Mark primary and smaller secondary homes, separate temporary and neutral sites, count games per venue and focus the actual site on week selection. If no single primary home is documented, show coequal sites. A city-only location uses a labeled area, never a stadium pin. The city timeline includes former sites, present use with an as-of date, renovations, names, capacity and tenant periods.

## Architecture and compatibility

Retain vanilla JavaScript, static JSON and the existing map. Proposed approach is a versioned historical catalog generated offline with Node. This permits reproducible review and keeps ordinary schedule loads small. A live third-party API would add a runtime dependency. Enlarging the current 32-team file would entangle past identities with modern projections.

The current [season index](../data/seasons/index.json) starts in 2023. Keep the [existing format](data-model.md), current team IDs, saved game identifiers and current/future generation intact. Add a separate data/history manifest with schema version, release identifier, file hashes, season availability and coverage. Use a shared lookup adapter for both sources. One authoritative game per ID. For overlapping years use existing schedule records plus historical annotations keyed by ID. Flag unmatched or conflicting records for review. Never guess a match from date alone.

| Proposed record | Identity and rules |
|---|---|
| Franchise and identity period | Immutable franchise key, dated aliases, historical city, branding, activity and league membership. Map modern IDs explicitly. Keep hiatuses as gaps. |
| Season and participant | League, year, membership, alignment, rules, title method and references. Joint teams have their own participant key linked to contributing franchises. Count each game once. |
| Venue and occupancy | Site and facility keys, names, coordinates with precision, dated tenants and primary, secondary or temporary roles. Rebuilt facilities may share a site. |
| Game and result | Immutable game key, two participants, date precision, optional week and venue, home designation, neutral flag, outcome, competition type and standings treatment. |
| Event and relationship | Date or interval with precision, subject, object, type, location, narrative, milestone level and sources. Only official continuity joins franchise records. |
| Owner and holding | Separate person, family, group, company and community entities. Dated stake, documented control, sale terms and evidence. Unknown percentage stays unknown. |
| Claim and evidence | Entity, field, value, status, source IDs, page or locator, retrieval date, reviewer and competing claims. Store rights, credit and permitted use per dataset and asset. |

Use start-inclusive, end-exclusive intervals and retain original date precision. Keep unknown, estimated, disputed, inapplicable and pending distinct. Never convert year-only evidence to a fabricated event day. A verified score counts toward head-to-head totals even if the site is unknown. Explain omitted records next to affected totals. Exclude estimates from exact aggregates by default.

**Delivery.** Generate small year summaries, per-season game files, team/city event indexes and pair-to-game indexes from canonical records. Load the manifest on History entry, fetch selected details on demand and prefetch only adjacent tour stops. Keep images lazy. Use bounded requests and list virtualization for All seasons. Cancel superseded requests. Offer retry on missing files. A failed history load must leave the modern schedule usable. Publish immutable files before switching the manifest and retain the prior manifest for rollback.

**Navigation.** Extend the existing fragment parser with a History view, season, mode and optional stable entity/event keys. Validate keys against the manifest. Keep legacy links unchanged. Use browser history for deliberate navigation and replace the current entry during playback. Store map bounds and return focus in local navigation state. Never include private visits or account identifiers in public links. Keep personal visits linked to the actual venue and game. Preserve existing Game Plan, sharing, sign-in, Game Day, introductory tour and standalone Division Rotation behavior.

## Evidence and reuse review

| Source | Proposed use | Release condition |
|---|---|---|
| [Existing schedule pipeline](schedule-data.md) and [nflverse schedule licensing discussion](https://github.com/nflverse/nfldata/issues/35) | Reconcile modern games and investigate earlier coverage. | The issue asks about rights. It does not grant them. Verify the exact artifact, upstream terms, attribution and redistribution permissions before expanding imports. |
| [Pro Football Hall of Fame](https://www.profootballhof.com/news/playoff-results-1930s) | Check title methods, exceptions and historical context. | Cite the relevant page. Independently record verified facts. Do not assume permission to copy prose, tables or imagery. |
| [Wikidata structured data](https://www.wikidata.org/wiki/Wikidata:For_developers) | Candidate entity IDs, aliases and location leads under CC0. | Cross-check against primary records. Linked media require separate review. |
| [Library of Congress, Chronicling America](https://www.loc.gov/collections/chronicling-america/about-this-collection/rights-and-access/) | Contemporary reporting, dates, venue evidence and possible clippings. | Check each item and embedded third-party material. Link out when display rights remain unclear. |

No complete, redistribution-cleared 1920–present game feed has been established. Phase 1 should inventory gaps by year before estimating Phase 2. Do not hold verified identity data for missing photos or games. Use rights-cleared assets only, including team marks.

**Editorial workflow.** Register source and allowed uses, stage imports outside published data, normalize IDs, compare independent accounts, queue conflicts and review the diff before publishing. Require a citation for each published historical claim. Record single-source limitations. Keep official rulings alongside documented alternatives. Offer an expandable evidence drawer with a correction form for the selected claim. Proposed intake uses an external issue template with a public visibility notice, evidence URL and suggested correction. Offer copyable text for users without an account. Never auto-publish submissions or include personal app data. Validate outbound links and render submissions as text. Track unresolved questions and review dates separately from public claims.

## Six delivery phases and acceptance checks

Each phase applies across the league. Examples are regression cases. Release only the surfaces supported by the available data.

1. **Identities and seasons.** Produce the catalog, source register, validator and coverage report. Every season since 1920 has a reviewed membership inventory or explicit unresolved entries. Every modern ID resolves uniquely. Historical aliases resolve by date. Verify a rename, defunct team, reused name, temporary combination and Cleveland’s hiatus. Baltimore’s operations link must not inherit Cleveland’s record. Reject broken references, contradictory active intervals and unsourced published claims. Report verified, disputed and unknown counts per year and franchise. Do not claim percentage completeness without a known denominator.
2. **Schedules and venues.** Enable historical From–To selection as files become available. Filter divisions by era. Show era-correct standings, champions, playoff formats and scheduling explanations only when supported. Test 1920 without invented official standings and the 1932 deciding game counted once under its historical treatment. Verify split home sites, neutral venues, ties, missing weeks and unknown locations. Cross-check matchup totals against season files. Save and reopen a historical visit. Confirm current games and projections remain unchanged.
3. **History and playback.** Verify the example journey, all five modes, map and card entry points, timeline, featured events, resume, manual navigation and uninterrupted playback. Test narrow mobile and desktop layouts, keyboard and reduced motion, rapid scrubbing, failed fetches and return from a schedule. Confirm ordinary schedule entry loads no historical media.
4. **Ownership.** Show controlling owners initially, optional minority links and filters for person, family, group, stake and dates. Demonstrate simultaneous and successive holdings, community ownership, unknown percentages, swaps, rescues and mergers. Every claimed causal link to a move must have evidence. Verify links in both directions without changing team records.
5. **Storytelling.** Verify minor callouts, major chapters, era transitions, independent styling and storytelling switches, replay, skip, rights-cleared credits and missing-image fallbacks. Confirm users can inspect competing accounts and propose corrections without changing published facts.
6. **Matchups and rivalries.** Every pairing is searchable, including former names. Distinguish no documented meetings from incomplete coverage. Link Why They Play to the same game records and back. Verify stadium, decade and era splits, margins, streaks, playoffs, trophy history and mapped tours. Add sourced narratives for established and forgotten rivalries, including interruptions, dominance and revival. Check a relocated pairing for double counting.

Before integration, compare existing links, saved data and current/future schedule output against the latest main branch. Review accessibility, load behavior and data quality. Document checks run and outstanding gaps per phase. Keep other leagues deferred.

## Approval status

Phases 1–3 were authorized and merged in PRs #109, #111 and #112. The owner authorized the Phase 4 ownership implementation and review plan; merge and deployment require separate approval. Phases 5–6 and global navigation redesign (PR #115 backlog) remain deferred.

## Owner refinement round 2 — feedback 81–86

Approved local implementation after #121, base cd69940. Ordinary public schedules from 1920 retain contextual franchise identity, sourced inactive notices, related franchise links, qualification evidence and chronology; these contextual archive cards are not the owner-only History dashboard, ownership network or Time Machine. The latter remain account-gated. Branch exploration changes selected franchise temporarily without assigning wins, titles or records across separately modeled identities. Back restores the original year and filters. Inactivity is explained only where evidence supports it; unknown causes remain explicitly unknown.

The existing calendar is primary; a selected game detail is synchronized with the map/season stepping, playoff bracket and accessible collapsed list. The pre-1967 title presentation distinguishes qualifying division/conference records from actual postseason games. Early qualifying ties do not become fictional games. Additional dated venue annotations and attributed media follow the evidence limits in stadium-history.md. Phases 5–6, global navigation, remaining historical site/media research, physical phone and real sign-in review remain deferred or open. Publication, merge and deployment require explicit approval.
