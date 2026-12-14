# NFL Schedule

A free, static website that shows the NFL schedule for any team, division, conference or the whole league, for the current season and years into the future.

- Plain HTML, CSS and vanilla JavaScript. No framework, no build step, no paid services.
- Data lives in JSON files under `data/` (see [docs/data-model.md](docs/data-model.md)).
- Future seasons are projected from the NFL's scheduling formula: opponents and home/away only. Dates, kickoff times, TV networks and venues appear only once the NFL announces them.

## Using it

- **Season**: one year at a time. Real seasons show weeks, dates, kickoff times (in your time zone) and scores; projected seasons show opponents and home/away only.
- **Show**: All, Conference, Division or Team. The choice is kept in the URL, so a view can be bookmarked or shared, and the last view is remembered.
- **View**: Timeline (default) is a grid with one row per team and one column per week: home games shaded, away games marked @, wins and losses colored, byes hatched, and the upcoming week highlighted. Tap a game for its details. List shows the same games week by week as cards. Projected seasons have no weeks yet, so their timeline lists each team's home and away opponents.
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
```

## Layout

```
index.html            page shell
css/style.css         styles
js/data.js            loads teams and seasons, filter helpers
js/app.js             filters, state and URL (#season=2026&team=KC)
js/view.js            renders the season (list view, game cards)
js/timeline.js        timeline grid: teams x weeks
data/teams.json       32 teams, divisions, conferences
data/seasons/         one JSON file per season, plus index.json
docs/data-model.md    the data format
scripts/validate.js   data checker (Node, no dependencies)
scripts/build-seasons.js  builds data/seasons/ (Node, no dependencies)
```

## Hosting

Meant for GitHub Pages (Settings → Pages → deploy from branch `main`, root folder). GitHub Pages is free for public repositories; a private repository needs a paid plan to use Pages.
