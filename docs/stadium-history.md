# Stadium history and season pages

## Reading the evidence

The archive shows one season at a time while matchup totals use the whole selected archive range. The team picker uses contemporary names. A franchise can have multiple home stadiums in the same season. The gold underline marks every active period. Dotted lines show the order of stadium dates, not a travel itinerary.

The schedule only places games at documented sites. The timeline never supplies missing game locations. See [results and venue evidence](results.md) for schedule provenance. Run `node scripts/stadium-history.mjs` from the repository root to regenerate the timeline index, followed by `node scripts/test-stadium-history.mjs`.

- [Green Bay's early parks](https://www.packers.com/news/letters-to-lee-remmel-2459862), [Milwaukee years](https://www.packers.com/news/letters-to-lee-remmel-2452860) and [the City Stadium rename](https://www.packers.com/news/yes-lambeau-field-was-dedicated-in-1965) support the Packers' overlapping dates. League years start in 1921. The 1925 building and 1957 building are separate.
- [Staley Field](https://en.wikipedia.org/wiki/Staley_Field), [Chicago's Wrigley tenure](https://www.chicagobears.com/photos/baseball-stadiums-that-hosted-bears-games), [the December 1926 name change](https://www.mlb.com/cubs/history/ballparks), [Champaign in 2002](https://en.wikipedia.org/wiki/Memorial_Stadium_(Champaign,_Illinois)) and [the Soldier Field return](https://www.chicagobears.com/news/mccaskey-was-instrumental-in-renovation-of-soldier-field-building-of-halas-hall) support Chicago's main venues.
- Other teams use observed home designations in the results archive, including alternate sites. Neutral games identified in the data and Super Bowls are excluded. Nonconsecutive observations stay separate. The imported venue column has sparse coverage before 1999. No observed games does not establish that a stadium was unused.
- [Additional venue facts](../data/history/venue-facts.json) include a source URL per facility. Coordinates use the Albers projection and control points in [build-history-map.py](../scripts/build-history-map.py). The extra early Packers sites have source titles in [stadium-history.js](../js/stadium-history.js). Facility aliases share a location. Modern capacities use the [2026 reference data](../data/stadium-facts.json). Reference capacities can differ from the configuration at game time.

## Media

Images are requested from their hosts without a referrer. The historical team files below are marked public domain on Wikimedia Commons. Marks represent teams and may cover only part of a tenure. Current logos use the site's ESPN image host. Akron and the Staleys have illustrated badges. Other unavailable images show initials.

- [Canton](https://commons.wikimedia.org/wiki/File:Bulldogs.png), [Chicago Cardinals](https://commons.wikimedia.org/wiki/File:Chicago_Cardinals_logo.png), [Dayton](https://commons.wikimedia.org/wiki/File:Dayton_Triangles_(AFPA)_logo.png), [Frankford](https://commons.wikimedia.org/wiki/File:FrankfordYellowjackets27a.gif), [Portsmouth](https://commons.wikimedia.org/wiki/File:Portsmouth-Spartans-Logo-1929-1933.png), [Rock Island](https://commons.wikimedia.org/wiki/File:RockIslandIndependants18.png) and [Houston](https://commons.wikimedia.org/wiki/File:Houston_oilers_wordmark_1980-1996.gif).
- [Lambeau Field](https://commons.wikimedia.org/wiki/File:LambeaufieldGreenbay.jpg) by Schreibkraft, December 2003, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), unchanged. [Soldier Field](https://commons.wikimedia.org/wiki/File:Soldier_Field_aerial.jpg) by NASA and [Milwaukee County Stadium](https://commons.wikimedia.org/wiki/File:06CountyStadium09-24-2000.jpg) by Jwhouk are public domain.
- Other venue cards request a free lead photograph from the venue article via Wikipedia PageImages, accepting Commons JPEG thumbnails with a credit link. These are venue illustrations, never evidence of a game's date or attendance. If unavailable, the venue card still presents local facts.

## Review

Serve the root on port 8124 and set CHROMIUM to the browser executable. Run the Python stadium history, season history, results, era, access and Time Machine UI scripts. They use isolated browser contexts and blocked third-party requests. The stadium test simulates one photo response to exercise replacement on a game change. Check external images separately in a connected browser.
