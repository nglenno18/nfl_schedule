# Green Bay and Milwaukee home grounds

## The first two sites

Green Bay played on the same grounds at Hagemeister through three configurations. The stadium disclosure lets readers change the view without selecting a game, creating a season, or adding a map stop. The existing league schedule records nine Hagemeister games in 1921–22 and twelve Bellevue games in 1923–24.

| Period | Evidence and treatment |
| --- | --- |
| 1919 | Open field. No fence or seating. [The Packers’ team portraits](https://www.packers.com/news/the-greatest-story-in-sports-19053957) were taken at the Indian Packing garage. Leave this view without an image. |
| 1920 | The first [Neville photograph](https://www.packers.com/news/tale-of-two-hagemeister-ballparks-13197116) shows the Council Meats advertisement and uncovered bleachers. Cliff Christl identifies this as very likely the 1920 park. Two sections seated about 1,500 by late October. The lease required dismantling the fence after the season. |
| 1921–22 | The second image shows a grandstand roof over the Canned Meats sign. The museum caption suggests September 1922. The rebuilt structure supports 1921 or 1922. No specific game is assigned. Seating grew to about 3,600 in 1921. |
| 1923–24 | Builders cleared the old site for East High and [reused the wood at Bellevue](https://www.packers.com/news/when-did-packers-start-wearing-face-guards-here-s-a-detailed-history), [across the East River beside the Hagemeister Brewery](https://www.packers.com/news/why-no-championship-trophies-from-1929-31-in-packers-hall-of-fame-18988690). The [crowd photo](https://commons.wikimedia.org/wiki/File:Bellevue_Park_1923_1924.png) has a two-year date range. |

The [Neville Public Museum of Brown County](https://www.nevillepublicmuseum.org/collections/collections-department/find-a-photo/) requires permission for website display. The era links open the corresponding image from [Packers History](https://www.packershistory.net/1920packers) only when selected. The Bellevue record also stays external while original publication details are uncertain. No copies of these three images are bundled or fetched as previews.

## Dated photographs added to cards

| Stadium | Year and view | Eligible cards |
| --- | --- | ---: |
| Wisconsin State Fair Park | 1937 USDA aerial over the West Allis racetrack | 2 |
| Milwaukee County Stadium | 1988 upper deck during baseball | 3 |
| Lambeau Field | 2010 Atrium | 8 |
| Lambeau Field | 2020 New Year’s fireworks | 10 |
| Lambeau Field | 2024 view from Titletown | 9 |
| Lambeau Field | 2025 night exterior | 8 |
| Lambeau Field | 2026 seating bowl | 8 |

The four [archive additions](../data/history/period-photos.json) increase illustrated cards from 2,135 to 2,158 of 16,492 and buildings with general views from 89 to 90 of 167. The [modern register](../js/modern-venue-photos.js) limits the last three to 25 reviewed regular-season game IDs. These photographs document the venue. None adds an event photograph. See the [aerial reproduction notes](../media/venues/README.md) for the one local derivative.

## Other dated sources

[The source table](../js/packers-ballparks.js) records the season interval, photo label, HTTPS link and attribution for 42 additional references. The links do not increase the embedded totals. Each scheduled home period through 2026 has at least one dated view or source. Some years still lack a photo from the year itself. The 1919–20 views are pre-league context.

- The [2013 Packers media guide](https://library.sfo2.cdn.digitaloceanspaces.com/publications/football/yearbooks/FGBAYMG-2013-green-bay-packers-media-guide.pdf) has Lambeau construction stages on PDF page 581 and the other parks on page 586. A reader that ignores page anchors may start at the cover. Distinguish the original City Stadium from the 1957 building renamed Lambeau Field in 1965.
- Borchert Field in 1933, State Fair Park in 1934–36 and 1938, and Marquette Stadium in 1952 have field-level newspaper views. The 1937 aerial stays in that year because [the stands and field position changed](https://www.packers.com/news/part-ii-from-state-fair-park-to-county-stadium). The 1939 link identifies the championship seating montage. A later photo on the same page is undated.
- County Stadium has several baseball views. The 1976 source shows the dugout. The 1992 source opens with the August exterior, followed by a 1998 interior and a 1992 interior. The 1994 football aerial comes from the guide. A ticket stub does not establish what the stadium looked like.
- Lambeau’s 1963 photograph and the 1964 yearbook show the office interior. A full view for those years is still missing. Keep the finished 2003 facade out of the 2001–02 construction period. The 2004 panorama is a source link outside the game for which it was reviewed. The 2023 snow photo is a link for eight verified Lambeau dates.
- Test the dated lists and game eligibility with `node scripts/test-packers-ballparks.mjs`. Use a local HTTP server on 127.0.0.1 port 8124 and run `python scripts/test-packers-ballparks-ui.py` with Chromium. The test blocks external requests.
