# NFL Schedule

A free, static website that shows the NFL schedule for any team, division, conference or the whole league, for the current season and years into the future.

- Plain HTML, CSS and vanilla JavaScript. No framework, no build step, no paid services.
- Data lives in JSON files under `data/` (see [docs/data-model.md](docs/data-model.md)).
- Future seasons are projected from the NFL's scheduling formula: opponents and home/away only. Dates, kickoff times, TV networks and venues appear only once the NFL announces them.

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
js/app.js             page logic
data/teams.json       32 teams, divisions, conferences
data/seasons/         one JSON file per season, plus index.json
docs/data-model.md    the data format
scripts/validate.js   data checker (Node, no dependencies)
scripts/build-seasons.js  builds data/seasons/ (Node, no dependencies)
```

## Hosting

Meant for GitHub Pages (Settings → Pages → deploy from branch `main`, root folder). GitHub Pages is free for public repositories; a private repository needs a paid plan to use Pages.
