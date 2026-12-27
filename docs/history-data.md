# Reviewing the APFA/NFL catalog

Use Node 22 or newer from the repository root. The application does not load these files.

```sh
node scripts/test-history.mjs
node scripts/history.mjs
node scripts/validate.js
node --input-type=module -e "import {season,resolve,links} from './scripts/history.mjs'; console.log(season(1920),resolve('Steagles',1943),links('CLE'))"
```

Edit canonical files in [data/history](../data/history/), then run
`node scripts/history.mjs --write` and review the manifest diff. Default mode
checks consistency and byte-for-byte regeneration without writing. Keep a
previous release via Git. The release identifies the canonical file hashes
and coverage. The 2027 exclusive cutoff is a review boundary. Advance it
only after checking membership, names, alignment and the annual evidence.

## How to read the data

- A period is an APFA/NFL **participation** interval [start, end) in season years.
  The key remains stable across official moves and changes of name. The
  manifest maps the 32 current keys to teams.json. Other keys remain distinct
  even if a name is reused. Search by ID, full name or listed alias within
  one season. A disputed alternative returns the same flagged record.
- Market is the historical designation. It may name a region or a sponsor.
  Never infer a stadium, municipality or coordinates from it. Moves record
  transitions between home markets at season precision. For instance the
  Tennessee Oilers changed home cities during a single brand period.
  Phoenix to Arizona is a branding change. Joint teams have no single market.
- A link has direction and can be queried at either endpoint. No link
  carries records. For Cleveland, the last pre-transfer season is 1995,
  Baltimore starts in 1996 and Cleveland returns in 1999. Combined teams
  replace both regular participants for one season. In 1934 Cincinnati and
  St. Louis are separate partial participants. Never infer a full season
  or exact transaction date from presence. Selected purchases, asset sales
  and successive ownership are documented. The full network is Phase 4.
- Intersect each alignment group with that season's active periods. The
  1967–69 prefix denotes conference. C after 1970 means Central. The
  1982 playoff exception does not erase regular division affiliations.
  There are no divisions before 1933. No standings or games are generated.

## Evidence and limits

Review date and credits are in [sources.json](../data/history/sources.json).
Use the franchise heading for Hall entries, the named transaction or year
for team articles, and the season's teams and standings sections for
annual references. The manifest expands the season citation URL for each
year. League naming uses the Hall chronology. Current ID mapping uses
the existing team file. The Hall list contains stale open-ended periods.
Later relocations and names use dated club evidence and season cross-checks.
The 1920 inventory uses retrospective membership, without official standings.

Each participant-year contributes three fields to each set of counts —
membership, name and alignment. Verified means reviewed against cited
evidence. Annual names were checked against season articles, including
aliases, with roster totals and alignment changes checked separately.
An annual article can be the only evidence for a division placement.
References may share upstream material. Consistency checks cannot prove
historical accuracy. The report excludes optional relationships, venue
research and games from these counts. Game availability indicates only
whether the current index supplies a season file. No schedule is duplicated.

Keep unknown evidence separate from pending review, estimates, conflicting
accounts and fields that do not apply. Review disputed names before display.
The Hall lists Indians for Cleveland in 1921 and Akron from 1923. The
annual accounts use Tigers and Pros respectively for the flagged years.
Both names are searchable. Seek contemporary club material before resolving.
Review Detroit's 1920–21 continuity separately. The Hall lists separate
entries while the 1921 account describes a rename. Keep separate keys
until lineage is confirmed.

## Reuse decisions, 27 December 2026

- This edition contains independently recorded facts and original schema.
  See the Copyright Office Compendium discussion of facts and compilations
  (rights). No permission to redistribute source tables, prose, graphics,
  logos or photos is assumed. The Hall reserves rights. NFL terms restrict
  reuse. Team pages and Wikipedia articles are references only. No upstream
  dataset or media is bundled. Source-use labels are project limits.
- Wikidata's developer documentation covers structured data under CC0.
  Media and linked sources need their own review. No Wikidata import was
  needed for this edition. No blanket clearance was established for a
  historical game feed. The nflverse issue is a question about upstream
  rights. Existing modern schedule processing stays unchanged.
- Stage proposed imports outside published files. Record license, exact
  artifact, credit, permitted distribution and source locator. Compare
  independent accounts and retain conflicting evidence. Require review
  of data and generated coverage before release. Check archival rights
  per item. Keep corrections and personal data out of the public catalog.
