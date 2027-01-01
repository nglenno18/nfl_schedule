# Stadium Season

A free, static website that shows the NFL schedule for any team, division, conference or the whole league, for the current season and years into the future.

- Plain HTML, CSS and vanilla JavaScript. No framework, no build step, no paid services (optional sign-in uses Firebase's free plan).
- Data lives in JSON files under `data/` (see [docs/data-model.md](docs/data-model.md)).
- Future seasons are projected from the NFL's scheduling formula: opponents and home/away only. Dates, kickoff times, TV networks and venues appear only once the NFL announces them.

## Using it

- **Seasons**: the default range is 2026–2040. Projections extend through 2045. Pick the same season twice for one year, or a later "To" season to stack the seasons one after another and scroll through them. "This season" jumps back to the season under way (links made with it, `#season=current`, move on to the next season by themselves), and "All" picks every season.
- **Teams**: open the picker to choose any mix of teams, divisions and conferences (search by name or abbreviation; tap a division for all four teams). Selected items show as chips you can remove, plus an "All teams" chip to go back to every team in one tap. Nothing selected means all 32 teams. The choice is kept in the URL (`#season=2026-2030&teams=AFC-W,CHI`), so a view can be bookmarked or shared, and the last view is remembered.
- **View**: Timeline (default) is a grid with one row per team. Official seasons have one column per week: home games shaded, away games marked @, wins and losses colored, byes hatched, and the upcoming week highlighted. Projected seasons use the same grid, but because weeks aren't set yet the columns are the formula's game types (division, conference rotation, other conference, standings, 17th game), home games first. Tap a game for its details. The current season has a Game Day toggle for multi-team timelines: each week independently orders its unique matchups by kickoff, including completed games and scores. Turn it off to restore the division-grouped team rows. Official game squares display the weekday and kickoff in your time zone, with blue Saturdays and gold named holidays.
- **Game Day shortcut**: above the season and team filters, shows the remaining games in the next active NFL week, grouped by day and kickoff time. It always covers the full league, independent of the schedule filters.
- **Stadiums**: a US map with every NFL stadium (and a collapsible list). Tap one or more stadiums to filter: the timeline and list narrow to every future game the selected teams play there (any team selection), and the seasons widen to everything still to come. The matches also show right under the map. While you scroll the schedule, a bar pinned to the top of the screen keeps showing the picked stadiums and opponents (tap × to drop one, or Clear). The timeline groups its rows by picked stadium: the home team first, then the teams that visit, each row showing only that stadium's games. With All teams, a note says these are every team's games there and links to the team picker ("Choose Your Teams"). Projected seasons count the home team's stadium; standings games whose home team isn't known yet show as "maybe". Links keep the filter (`at=GB,KC`, keyed by home team; MetLife = NYJ, SoFi = LAC). International and neutral-site games get a corner marker on the timeline.
- **Map taps on a phone**: pins that sit close together (Baltimore and Washington, the Northeast, Ohio) are spread apart with a short line to the real spot. A tap picks the nearest pin; when two or three are too close to tell apart, a short "which one?" list opens.
- **Opponents**: switch the map to "Games vs this team" (or use the Opponent dropdown) to narrow to every future game the selected teams play against those opponents, home or away. Works together with the stadium filter. Links keep it (`vs=GB,DEN`).
- **Stadium facts**: every stadium has a card with seats, year opened, roof, grass or turf, miles to downtown, ratings, reputation, game day souvenirs and future plans (new stadiums and big renovations), each with sources. Tap a stadium on the map for a short card that opens to the full one; the Stadium List and My Visits have a "Stadium facts" line on every row, and the Stadium List can show only stadiums with changes coming. Data in `data/stadium-facts.json`, kept by hand.
- **My visits**: log the days you went to each stadium. Visits are saved in this browser only (localStorage), get a green ring on the map, and show the game played that day when the data has it.
- **Share link**: "Copy share link" (in Game Plan and My Visits) makes a link to send a friend. Opening it shows the sender's Game Plan and visits with a bar pinned to the bottom ("You're looking at Nolan's Game Plan..."): nothing in the opener's own lists or signed-in account changes unless they tap "Choose what to save", select individual games or dated stadium visits, and confirm "Save selected". Nothing is selected by default, and existing entries are never removed or duplicated. "Back to my lists" closes it. The sender's first name comes from their Google sign-in. Old backup links (`?b=`) also support selective restoration.
- **Sign-in prompt**: while signed out, Game Plan and My Visits open with a note ("Saved on this browser only", which opens a short explanation when tapped) and a Sign in with Google button, and the first game or visit saved shows a one-time pop-up saying the same. Neither shows when sign-in is unavailable. In a shared view the lists can't be changed: a star or visit tap makes the bottom bar say "Tap Back to my lists to change your own".
- **Google sign-in** (optional, free): sign in to keep Game Plan and My Visits in sync on every device. Off until `js/firebase-config.js` is filled in; setup in [docs/sign-in.md](docs/sign-in.md).
- **Playoff Picture** (one section per picked team, for 1 to 4 teams, from the halfway point of a season to its last week): pick a goal (make the playoffs, win the division, #1 seed). It shows the odds, the seed if the season ended today, and what the team needs, grouped by how its own last games go ("Win out: in if the Rams lose at least once..."). A Cheer Chart ranks every other game by how much it moves the odds; tap a team to pick it to win and everything recalculates (picks are kept for the browser tab). The numbers come from playing out the rest of the season 5,000 times per own-record path, every game a coin flip, seeded with the NFL's tiebreakers down to strength of schedule. Engine in `js/playoffs.js`, checked by `node scripts/test-playoffs.mjs` against the real 2023-2025 seeds.
- **Who they play**: the division breakdown and its league mini-grid start collapsed; tap the heading to expand both.
- **Why they play**: every game has a short explanation from the scheduling formula. Tap "Why they play" on a game, or tick "Show why teams play" to open them all.

## Run it locally

Browsers block `fetch()` from `file://`, so serve the folder:

```
python3 -m http.server 8000
# then open http://localhost:8000
```

## Update the data

Season files are built by `scripts/build-seasons.js` from free nflverse data plus the NFL's rotation formula. See [docs/schedule-data.md](docs/schedule-data.md) for sources and the update commands.

## Check the data

```
node scripts/validate.js
node scripts/test-gameday.mjs
```

## Layout

```
index.html            page shell
css/style.css         styles
js/data.js            loads teams and seasons, filter helpers
js/app.js             filters, state and URL (#season=2026&team=KC)
js/view.js            renders the season (list view, game cards)
js/stadiums.js        stadium map and filter
js/gameday.js         shared kickoff ordering, holiday labels, and upcoming week logic
js/timeline.js        timeline grid: teams x weeks (or x game type for projected seasons)
data/teams.json       32 teams, divisions, conferences
data/stadium-facts.json  facts and future plans per stadium, with sources
js/facts.js           stadium fact cards
js/playoffs.js        Playoff Picture engine: standings, tiebreakers, simulations
js/playoff-view.js    Playoff Picture section
js/backup.js          share links, Copy list
js/shared.js          the shared view (someone else's lists, in memory only)
js/account.js         Google sign-in and syncing the lists (Firebase, free plan)
js/firebase-config.js the Firebase project's public settings (null = no sign-in)
data/seasons/         one JSON file per season, plus index.json
docs/data-model.md    the data format
scripts/validate.js   data checker (Node, no dependencies)
scripts/build-seasons.js  builds data/seasons/ (Node, no dependencies)
scripts/build-map.js      builds data/us-map.json (map outline + stadium positions)
scripts/stamp-assets.js   versions the CSS/JS links in index.html
```

## After changing CSS or JS

```
node scripts/stamp-assets.js
```

This writes a short content hash for every file in `css/` and `js/` into `index.html` (and an import map for the JS modules), so browsers always load a matching set of files after an update instead of mixing cached old ones with new ones. `--check` reports whether the stamps are current.

## Hosting

Meant for GitHub Pages (Settings → Pages → deploy from branch `main`, root folder). GitHub Pages is free for public repositories; a private repository needs a paid plan to use Pages.
