# Period media links · December 28, 2026

The archive links point to credited source pages. Opening the disclosure makes no third-party request. A visitor can choose to open an external page. No graphic is copied or served by this module. The source archive’s license claim is a research lead. Display rights and trademark permissions require separate review.

## Evidence

The first two research batches supplied 213 references. The [supplement](period-media-supplement.json) adds 25 references, including programs for both the [1940 championship](https://commons.wikimedia.org/wiki/File:1940NFLChampionshipGameProgram.jpg) and the [1941 championship](https://commons.wikimedia.org/wiki/File:1941NFLChampionshipGameProgram.jpg). Twenty direct image responses were decoded and hashed. Five image links returned an image through web retrieval. No binaries are committed. The additional verified source pages supersede earlier failed retrievals of the same items. The 1959 Browns program and 1949 Ebbets Field scene remain outside the application because of conflicting dates. The 1925 Packers photograph remains unconfirmed. The filename “1920 Packers” led to a [1917 high school game](https://commons.wikimedia.org/wiki/File:1920_Packers.jpg) and was excluded entirely.

## Matching rules

- The game card shows exact game artifacts first, then any dated facility records and team references. Match on the existing ordered game ID and season. January playoff games retain their season year. A printed program or ticket cannot assign a venue.
- The facility key must come from that game. Never fill it from a team or filter. Match photos on their recorded year and postcards on their stated issue interval. Approximate dates remain visible. A facility view does not depict the selected event unless a separate game record identifies it.
- Team links use a single photograph year or a candidate design interval with exclusive end. A logo archive is an attributed secondary reference. No design is automatically placed on a uniform. Exclude unresolved periods, inactive teams, current snapshots, later site views and low-confidence items. Where two sources describe the same mark and period, present one reference.
- The [projection](../data/history/period-media.json) includes item IDs, credits, rights codes, labels and source URLs. PD denotes a Commons public domain claim. BY2 and SA4 denote CC BY 2.0 and CC BY-SA 4.0. SL identifies SportsLogos.Net, which cannot grant team rights. Proprietary items have no established reuse license. These codes never grant automatic display rights.

## Verification

Run from the repository root. The checked-in projection and tests work without the research archive. For regeneration, provide the media directory from the separate research checkpoint containing logos.json, assets.json and gaps.json. Omit the check flag to write the projection. Inspect the diff when adding another documented facility.

```sh
node scripts/build-period-media.mjs /path/to/checkpoint/docs/research/media --check
node scripts/test-period-media.mjs
CHROMIUM=/path/to/chromium python scripts/test-period-media-ui.py
```

The browser test serves a temporary local site and blocks external HTTPS. It checks Chicago's 1940 selection, both championship links, range navigation into 1941, disclosure behavior and mobile and desktop width.

## Batch 9 additions

[Batch 9](archive-research-9.md) adds nine source-only references. REF identifies external records whose images are not cleared for inline display. The public projection contains the credited source page and the matching event or venue window. The direct image and restrictions stay in the research supplement.
