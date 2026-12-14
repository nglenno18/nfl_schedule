#!/usr/bin/env node
// Builds data/past-games.json: results of games played at today's 30 stadiums
// before the first season in data/seasons, so "My visits" can name the game
// you saw on an older visit. Uses only Node's standard library.
//
//   curl -L -o /tmp/games.csv https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv
//   node scripts/build-past-games.js --games /tmp/games.csv
//
// Games are matched to a stadium by nflverse's stadium_id, not the home team,
// so a game moved to another team's stadium (Bills at Ford Field, 2022) or a
// Super Bowl lands at the right place. Stadium ids are tied to our stadium
// keys from recent seasons' home games. Games at stadiums that are gone are
// left out, since they can't be picked in "My visits".
//
// Output: { version, through, games: { "<stadium key>": [[date, away, awayScore, home, homeScore], ...] } }

const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : null;
};
const gamesCsv = arg("--games");
if (!gamesCsv) {
  console.error("usage: build-past-games.js --games <games.csv>");
  process.exit(1);
}

const league = JSON.parse(fs.readFileSync(path.join(root, "data/teams.json"), "utf8"));
const index = JSON.parse(fs.readFileSync(path.join(root, "data/seasons/index.json"), "utf8")).seasons;
const firstSeason = Math.min(...index.map((e) => e.season));
const TEAM_FIX = { LA: "LAR", OAK: "LV", SD: "LAC", STL: "LAR" };
const fix = (id) => TEAM_FIX[id] ?? id;
// Same rule as js/stadiums.js homeKey: a shared stadium goes by its first team.
const homeKey = (id) => {
  const name = league.teams.find((t) => t.id === id).stadium.name;
  return league.teams.find((t) => t.stadium.name === name).id;
};

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  const head = lines[0].split(",");
  return lines.slice(1).map((line) => {
    const cells = line.split(","); // nflverse games.csv has no quoted commas in the fields used here
    return Object.fromEntries(head.map((h, i) => [h, cells[i]]));
  });
}

const rows = parseCsv(fs.readFileSync(gamesCsv, "utf8"));

// stadium_id -> stadium key, from regular-season home games in our real seasons.
const votes = new Map();
for (const r of rows) {
  if (Number(r.season) < firstSeason || r.location !== "Home" || !r.stadium_id) continue;
  const key = homeKey(fix(r.home_team));
  const v = votes.get(r.stadium_id) ?? new Map();
  v.set(key, (v.get(key) ?? 0) + 1);
  votes.set(r.stadium_id, v);
}
const keyOf = new Map([...votes].map(([id, v]) => [id, [...v].sort((a, b) => b[1] - a[1])[0][0]]));

const games = {};
let n = 0;
for (const r of rows) {
  if (Number(r.season) >= firstSeason || r.away_score === "" || r.away_score === "NA") continue;
  const key = keyOf.get(r.stadium_id);
  if (!key) continue;
  (games[key] ??= []).push([r.gameday, fix(r.away_team), Number(r.away_score), fix(r.home_team), Number(r.home_score)]);
  n++;
}
for (const list of Object.values(games)) list.sort((a, b) => a[0].localeCompare(b[0]));

const sorted = Object.fromEntries(Object.keys(games).sort().map((k) => [k, games[k]]));
const out = { version: 1, through: firstSeason - 1, source: "https://github.com/nflverse/nfldata", games: sorted };
const json = "{\n" + Object.entries(out).map(([k, v]) => k === "games"
  ? `  "games": {\n${Object.entries(v).map(([s, l]) => `    ${JSON.stringify(s)}: [\n${l.map((g) => `      ${JSON.stringify(g)}`).join(",\n")}\n    ]`).join(",\n")}\n  }`
  : `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n}\n";
fs.writeFileSync(path.join(root, "data/past-games.json"), json);
console.log(`past-games.json: ${n} games at ${Object.keys(sorted).length} stadiums, through ${firstSeason - 1}`);
