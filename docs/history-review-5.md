# Stadium Season — History review 5

December 28, 2026 · Approved implementation. See [tasks 98–105](../TODO.md). The standalone preview uses the 1960 Packers regular season. The project’s public schedules and owner-only History boundary stay in effect.

## Interaction

1. Put Franchise history first. A franchise event updates this text above the single Timeline. Keep the Archive links control on this same line. Show full citations in the disclosure. Keep compact captions operable by touch and keyboard.
2. A stadium dot switches the shared map to the chronological home stadiums. A dotted path connects numbered stops in order of first use. A star frames the selected number. Connect offset numbers to actual site positions with fine lines. List any unmapped sites as such. The sequence is not a travel itinerary. Milwaukee and Green Bay overlap. A rename is the same physical stop.
3. Place a team-striped stadium card immediately beneath the map, with the existing stadium heading, location, information control and two-column stats. Put the credited, dated image inside the card. Omit an empty media area. Exclude unverified image lookups, present-day prices, undated seat counts and photos from other eras or facilities. Keep the game score, return control, arrows and scrubber available.
4. On a game change, stop the stadium tour, return to game mode, restore season context and center the exact game on the timeline. A road game is a game marker, never a franchise move. The schedule uses pale blue home cells and white away cells with explicit vs and @ labels. Retain results as text. Keep neutral and disputed designations distinct and respect documented alternate homes.
5. Use a softer illustrated map with readable foreground labels, separate zoom and fit buttons, dragging, pinch zoom and keyboard control. Keep the scale across game changes. Fit the whole stadium sequence on entry. A missing venue cannot borrow the preceding point, route, photo or an assumed home.

## Evidence for the design example

The schedule, facility IDs, period names, points, tenure and results come from the local archive, supplement and map. The 12 regular-season games exclude the December 26 championship. Games 8–10 are Milwaukee County Stadium, Briggs Stadium and Wrigley Field. All 13 remain in the full-season data.

- [1948 original City Stadium postcard](https://commons.wikimedia.org/wiki/File:City_Stadium_(NBY_2272).jpg) · [file](https://upload.wikimedia.org/wikipedia/commons/f/f1/City_Stadium_%28NBY_2272%29.jpg) · Curt Teich Postcard Archives, The Newberry Library, NBY 2272. Commons marks it public domain in the United States. Check separate photographer or trademark rights before reuse. The 1925 building at East High is distinct from the 1957 stadium.
- [September 1960 Milwaukee County Stadium](https://commons.wikimedia.org/wiki/File:Milwaukee_Braves_at_Milwaukee_County_Stadium_1960.jpg) · [file](https://upload.wikimedia.org/wikipedia/commons/a/af/Milwaukee_Braves_at_Milwaukee_County_Stadium_1960.jpg) and [second view](https://commons.wikimedia.org/wiki/File:Milwaukee_Braves_at_Milwaukee_County_Stadium_1960-2.jpg) · [file](https://upload.wikimedia.org/wikipedia/commons/7/71/Milwaukee_Braves_at_Milwaukee_County_Stadium_1960-2.jpg). Both are Braves baseball views by Robert Jahnke’s grandfather via Robert Jahnke and Wikimedia Commons, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Credit, link and disclose cropped thumbnails. All three images opened and were visually checked. No approved 1960 photograph of the new City Stadium was verified.
- The [Packers’ 1960 seating account](https://www.packers.com/news/lambeaus-return-to-green-bay-was-money-in-the-bank) gives 32,154 seats before the 1961 expansion. [1965 name change](https://www.packers.com/news/yes-lambeau-field-was-dedicated-in-1965). [Hagemeister Park in 1921](https://www.packers.com/news/tale-of-two-hagemeister-ballparks-13197116).
- [Packers historian](https://www.packers.com/news/part-ii-from-state-fair-park-to-county-stadium) gives 35,646 football seats at County Stadium in 1953 while [an earlier answer](https://www.packers.com/news/letters-to-lee-remmel-2452860) gives 45,000. Neither establishes a 1960 count. The existing 36,011 figure is for baseball. Use dated tenure and game totals instead.

## Design checkpoint

The initial design checkout was `round5` on `design/history-98-105-c047` at 5309ee6. The private preview covered the twelve regular-season games at 375, 390 and 1280 pixels. It is separate from the application. The owner then approved the build.

## Approved implementation plan

Initial implementation of 98–105 followed the interactive example. Worktree `build5`, branch `feature/history-round5-c047`, based directly on verified main `92766363357d1fb79715e5e65fc413952ff7c418`. The separate introductory tour is outside this change.

1. Exercise the selected game, rail order, calendar colors, zoom, route and keyboard behavior in Chromium at 375 and 1280 pixels. Add focused venue evidence and route tests. Verify the new checks catch the current behavior.
2. In stadium-history.js, historical.js and period-media.js, place the event summary and source disclosure above the shared rail. Insert a dated matchup in chronological order and center it through the shared game selection handler. Keep navigation back from an inactive franchise intact.
3. In season-travel.js and stadium-route.js, fit the full home sequence, preserve each map mode’s scale, support pan, pinch, keyboard and fit, and distinguish neutral and disputed designations in the archive calendar. Limit the lighter palette to the map background.
4. Use verified media and dated venue evidence in the selected card below the map. Keep game mode compact. Check failure paths, unknown coordinates, alternating homes and the 1965 rename.
5. Stamp assets, run the history and related regression suites, inspect the rendered layout and review the diff. Record the results before requesting release.

## Combined build and manual checks

The combined checkout is `combined5`, branch `feature/history-98-105-c047`. The base is `2b3bdde276489290d581aed4eaaee556d9d256d7` from PR #127. The repository's Git tree was verified before replaying the history changes. The tour stylesheet and backlog entry remain in place. The import map was regenerated on this base. No results, score, franchise, account or visit IDs changed.

| Item | Setup and expected behavior |
| --- | --- |
| 98 | Open the 1960 Packers schedule. Select Milwaukee County Stadium. Inspect the card below the map and open the September 1960 baseball photo, attribution and second view. Compare the 1948 postcard at Original City Stadium with City Stadium's 32,154 seats and no substitute image. |
| 99 | Select a numbered stop. The gold star follows the selection on the dotted sequence. City Stadium and Lambeau Field share number 8. Canton’s unmapped Lakeside Park gets no invented pin. |
| 100 | Select Chicago in 1940. Open the small Archive links control beside the heading. Confirm that the full credit and original source remain accessible. |
| 101 | Select a franchise dot. Its card appears above Timeline. Collapse it and verify that the previously selected venue remains marked. |
| 102 | Compare the Packers’ opening home loss and next home win in 1960. Both have home shading. Away cells are unshaded. The Nov 5, 1936 Pittsburgh–Philadelphia game marks a disputed designation. |
| 103 | Scroll the rail to 1919. Navigate through Nov 20, Nov 24 and Dec 4, 1960. The date centers on each selection and the map follows Milwaukee, Detroit and Chicago. Inspect a stadium, return to the game and try a calendar cell. |
| 104 | Compare the same map across the 1940s, 1950s and 1960s. The era textures are lighter and the selected marker stays legible. |
| 105 | Pinch, drag or use the buttons and keyboard. Switch games while zoomed. Fit shows the entire current leg or home sequence. Open a source during the stadium tour and verify that the tour pauses. |

## Verification and limits

- All 16 targeted Chromium scripts passed on the combined base. These cover season history, era, results, access, rounds 2–5, historical venue cards, venue evidence, stadium navigation, record notices, period media, franchise evidence, ownership and Time Machine. The 375 px run of round 5 exercised two-finger input, dragging, keyboard controls, the Chicago–San Francisco leg, disputed and neutral designations and the two City Stadiums. The 1280 px run also checked dark mode.
- The combined base passed the 18 JavaScript test modules, history and schedule validation, the playback index check, asset stamping checks and whitespace review. A separate Chromium walkthrough checked all eight introduction steps and the Cheer Chart on step 4 at 375 and 1280 px. The legacy tour browser script expects 11 steps and was excluded.
- Review caught and corrected a jump during pinch zoom, a missing previous endpoint on long trips, lost timeline selection after opening a franchise event, clipped mobile labels and an inferred 1921 rename of Cubs Park. The stadium tour pauses on card interaction.
- The dates and image-source links are in this record. The automated suites simulate remote image loads and failures. Local inspection also used retrieved image bytes. Availability on the production host and testing on a physical phone remain open. Unverified images and capacity figures stay absent.
- The owner authorized opening a pull request. This checkpoint does not authorize merging or deploying.
