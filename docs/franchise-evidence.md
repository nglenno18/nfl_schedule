# Franchise evidence • December 28, 2026

The optional historical [evidence file](../data/history/franchise-evidence.json) supplements the existing franchise rail and inactive-team notice. It never changes team membership, identity periods, game rows or franchise continuity. Existing links still work when the evidence request fails. All new source IDs are namespaced. The register stores claim references and credits for independent facts only.

The integration uses the December 28 research packet's 83 participant IDs, 131 milestone candidates, 14 gap intervals and 48 departure reviews. The published-data candidate has three collections.

- **Events.** 116 high-confidence entries include selected grants, championship milestones, ownership connections and 21 regular-season debuts checked by date, opponent and score. A single event can involve several participants. Initial AFL and AAFC awards precede NFL participation. They add no outside-league schedules. The year or month shown is the narrowest supported interval where a day is uncertain.
- **Absences.** 18 half-open intervals cover gaps, temporary combinations and additional approved suspensions. The joint participant owns each game. For Louisville, the team’s 1925 absence remains unexplained.
- **Departures.** 38 records include suspensions and transfers. A suspension alone provides no franchise expiry date. The first inactive season controls the notice. A separate eventDate controls timeline placement. An eventType links a notice to an existing transaction by team, type and date, so the transaction appears once. Medium-confidence annotations present documented limits and retain individual sources, including attribution to Joe Horrigan for single-source suspension evidence.

## Additional research

The [Patriots’ review of the AFL meeting minutes](https://www.patriots.com/news/patriots-official-born-on-date-nov-22-1959) resolves the team’s recognized founding date as November 22, 1959. Owners voted on November 23. The November 16 date in later media guides is superseded for this purpose.

The [Hall chronology](https://www.profootballhof.com/football-history/football-history/1869-1939/1933) and [transaction study](https://profootballresearchers.com/archives/Website_Files/Coffin_Corner/18-03-647.pdf) support 1920 playing-team disbandments for the Chicago Tigers and Detroit Heralds. Exact cancellation days remain unknown. A 1921 Detroit rename is disputed.

For Cleveland, the [1923 press archive](https://www.packershistory.net/1923packers) and [PFRA season account](https://profootballresearchers.com/articles/Ditto.pdf#page=1) support a late July meeting. Only July was promoted for the franchise entry. The Kansas City and Cincinnati grant days and the 1944 Card-Pitt approval day remain unresolved.

Run `node scripts/test-franchise-evidence.mjs` and `node scripts/test-history-round2.mjs`. For the 375 and 1280 pixel checks, serve the repository locally and set ARCHIVE_URL to its base URL and CHROMIUM to the executable before running `python scripts/test-franchise-evidence-ui.py`. The browser fixture blocks external requests.
