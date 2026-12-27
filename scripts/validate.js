#!/usr/bin/env node
// Checks the JSON data files against the data model in docs/data-model.md.
// Usage: node scripts/validate.js [extra season files...]
// Uses only Node's standard library.

const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

const STATUSES = ["projected", "announced", "in_progress", "final"];
const TYPES = ["REG", "PRE", "POST"];
const MATCHUPS = [
  "division",
  "conference_rotation",
  "interconference_rotation",
  "conference_standings",
  "interconference_17th",
];
const FINISHES = ["same"];

let errors = 0;
const fail = (where, msg) => {
  errors++;
  console.error(`✗ ${where}: ${msg}`);
};

// ---- teams.json ----
const teamsPath = path.join(root, "data/teams.json");
const league = readJson(teamsPath);
const confIds = new Set(league.conferences.map((c) => c.id));
const divIds = new Set(league.divisions.map((d) => d.id));
const teamIds = new Set(league.teams.map((t) => t.id));

if (league.teams.length !== 32) fail("teams.json", `expected 32 teams, found ${league.teams.length}`);
if (teamIds.size !== league.teams.length) fail("teams.json", "duplicate team ids");
if (league.divisions.length !== 8) fail("teams.json", `expected 8 divisions, found ${league.divisions.length}`);
for (const d of league.divisions) {
  if (!confIds.has(d.conference)) fail("teams.json", `division ${d.id} has unknown conference ${d.conference}`);
  if (d.teams.length !== 4) fail("teams.json", `division ${d.id} has ${d.teams.length} teams`);
  for (const id of d.teams) {
    const t = league.teams.find((x) => x.id === id);
    if (!t) fail("teams.json", `division ${d.id} lists unknown team ${id}`);
    else if (t.division !== d.id || t.conference !== d.conference)
      fail("teams.json", `team ${id} disagrees with division ${d.id}`);
  }
}
for (const t of league.teams) {
  for (const k of ["id", "location", "name", "conference", "division", "timezone"])
    if (!t[k]) fail("teams.json", `team ${t.id || "?"} is missing ${k}`);
  if (!divIds.has(t.division)) fail("teams.json", `team ${t.id} has unknown division ${t.division}`);
}

// ---- season files ----
const isDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));
const isKickoff = (s) =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/.test(s) && !isNaN(Date.parse(s));

function checkSide(where, side) {
  if (typeof side === "string") {
    if (!teamIds.has(side)) fail(where, `unknown team ${side}`);
    return side;
  }
  if (side && typeof side === "object") {
    if (!divIds.has(side.division)) fail(where, `opponent slot has unknown division ${side.division}`);
    if (!FINISHES.includes(side.finish)) fail(where, `opponent slot has unknown finish ${side.finish}`);
    return null;
  }
  fail(where, "must be a team id or an opponent slot");
  return null;
}

function checkSeason(file, isSample = false) {
  const name = path.relative(root, file);
  let s;
  try {
    s = readJson(file);
  } catch (e) {
    return fail(name, `not valid JSON (${e.message})`);
  }
  if (s.version !== 1) fail(name, "version must be 1");
  if (!Number.isInteger(s.season)) fail(name, "season must be a year");
  if (!STATUSES.includes(s.status)) fail(name, `status must be one of ${STATUSES.join(", ")}`);
  if (!isDate(s.updated)) fail(name, "updated must be YYYY-MM-DD");
  if (s.byes)
    for (const [team, wk] of Object.entries(s.byes)) {
      if (!teamIds.has(team)) fail(name, `bye for unknown team ${team}`);
      if (!Number.isInteger(wk)) fail(name, `bye week for ${team} must be a number`);
    }
  if (!Array.isArray(s.games)) return fail(name, "games must be a list");

  const ids = new Set();
  for (const g of s.games) {
    const where = `${name} game ${g.id || "?"}`;
    if (!g.id) fail(where, "missing id");
    else if (ids.has(g.id)) fail(where, "duplicate id");
    ids.add(g.id);
    if (!TYPES.includes(g.type)) fail(where, `type must be one of ${TYPES.join(", ")}`);
    const home = checkSide(`${where} home`, g.home);
    const away = checkSide(`${where} away`, g.away);
    if (home && away && home === away) fail(where, "team plays itself");
    if (!home && !away) fail(where, "at least one side must be a known team");
    if (g.matchup != null && !MATCHUPS.includes(g.matchup)) fail(where, `unknown matchup ${g.matchup}`);
    if (g.explanation != null && typeof g.explanation !== "string") fail(where, "explanation must be text");
    if (g.week != null && !(Number.isInteger(g.week) && g.week > 0)) fail(where, "week must be a positive number");
    if (g.date != null && !isDate(g.date)) fail(where, "date must be YYYY-MM-DD");
    if (g.kickoff != null && !isKickoff(g.kickoff)) fail(where, "kickoff must be ISO 8601 with an offset");
    if (g.kickoff != null && g.date == null) fail(where, "kickoff is set but date is not");
    if (g.network != null && (typeof g.network !== "string" || !g.network.trim())) fail(where, "network must be nonempty text");
    if (g.venue != null && !g.venue.name) fail(where, "venue needs a name");
    if (g.result != null && !(Number.isInteger(g.result.home) && Number.isInteger(g.result.away)))
      fail(where, "result needs home and away scores");
  }
  if (s.divisionFinish) {
    for (const [team, place] of Object.entries(s.divisionFinish)) {
      if (!teamIds.has(team)) fail(name, `divisionFinish for unknown team ${team}`);
      if (![1, 2, 3, 4].includes(place)) fail(name, `divisionFinish for ${team} must be 1-4`);
    }
  }
  if (s.playoffs != null) {
    if (!Array.isArray(s.playoffs)) fail(name, "playoffs must be a list");
    else for (const g of s.playoffs) {
      const where = `${name} playoff game ${g.away}@${g.home}`;
      if (!["WC", "DIV", "CON", "SB"].includes(g.round)) fail(where, "round must be WC, DIV, CON or SB");
      if (!teamIds.has(g.home) || !teamIds.has(g.away)) fail(where, "needs two known teams");
      if (!(g.result && Number.isInteger(g.result.home) && Number.isInteger(g.result.away))) fail(where, "result needs home and away scores");
    }
  }
  // Since 2021 every team plays 17 regular-season games (opponent-slot entries count for their team).
  if (s.season >= 2021 && !isSample) {
    const count = new Map(league.teams.map((t) => [t.id, 0]));
    for (const g of s.games)
      if (g.type === "REG") for (const side of [g.home, g.away]) if (count.has(side)) count.set(side, count.get(side) + 1);
    for (const [team, n] of count) if (n !== 17) fail(name, `${team} has ${n} regular-season games, expected 17`);
  }
  return s;
}

const seasonsDir = path.join(root, "data/seasons");
const index = readJson(path.join(seasonsDir, "index.json"));
const files = new Set();
for (const entry of index.seasons) {
  const f = path.join(seasonsDir, entry.file);
  if (!fs.existsSync(f)) {
    fail("seasons/index.json", `${entry.file} does not exist`);
    continue;
  }
  const s = checkSeason(f);
  files.add(f);
  if (s && s.season !== entry.season) fail("seasons/index.json", `${entry.file} says season ${s.season}, index says ${entry.season}`);
  if (s && s.status !== entry.status) fail("seasons/index.json", `${entry.file} says ${s.status}, index says ${entry.status}`);
}
for (const f of fs.readdirSync(seasonsDir)) {
  const full = path.join(seasonsDir, f);
  if (f.endsWith(".json") && f !== "index.json" && !files.has(full))
    fail("seasons/index.json", `${f} is not listed`);
}
checkSeason(path.join(root, "docs/examples/season-sample.json"), true);
for (const extra of process.argv.slice(2)) checkSeason(path.resolve(extra));

// ---- stadium-facts.json ----
{
  const facts = readJson(path.join(root, "data/stadium-facts.json"));
  const names = new Set(league.teams.map((t) => t.stadium.name));
  const ROOFS = ["open", "retractable", "dome", "canopy"];
  const SURFACES = ["grass", "turf", "hybrid"];
  const FUTURES = ["none", "new", "replacing", "renovating", "exploring", "upgrades"];
  const PINS = ["yes", "seen", "unknown"];
  for (const n of names) if (!facts.stadiums[n]) fail("stadium-facts.json", `no facts for ${n}`);
  for (const [n, f] of Object.entries(facts.stadiums)) {
    const w = `stadium-facts.json ${n}`;
    if (!names.has(n)) fail(w, "not a current stadium in teams.json");
    if (!Number.isInteger(f.capacity) || f.capacity < 40000) fail(w, "bad capacity");
    if (!Number.isInteger(f.opened)) fail(w, "bad opened year");
    if (!ROOFS.includes(f.roof)) fail(w, `bad roof ${f.roof}`);
    if (!SURFACES.includes(f.surface)) fail(w, `bad surface ${f.surface}`);
    if (!FUTURES.includes(f.future?.status)) fail(w, `bad future status ${f.future?.status}`);
    // Roof type is required for every stadium, and for every change coming (new, renovated or planned).
    if (f.future?.status !== "none" && ![...ROOFS, "tbd"].includes(f.future?.roof)) fail(w, `future.roof is required (open, retractable, dome, canopy or tbd), found ${f.future?.roof}`);
    if (!PINS.includes(f.souvenirs?.pins)) fail(w, `bad souvenirs.pins ${f.souvenirs?.pins}`);
    if (!PINS.includes(f.souvenirs?.tickets)) fail(w, `bad souvenirs.tickets ${f.souvenirs?.tickets}`);
    for (const id of [...(f.sources ?? []), ...(f.future?.sources ?? []), ...(f.souvenirs?.ticketSources ?? []), ...(f.souvenirs?.pinSources ?? [])]) {
      if (!facts.sources[id]) fail(w, `unknown source ${id}`);
    }
  }
}

if (errors) {
  console.error(`\n${errors} problem(s) found.`);
  process.exit(1);
}
console.log(`✓ teams.json: ${league.teams.length} teams, ${league.divisions.length} divisions`);
console.log(`✓ ${files.size} season file(s) plus the sample are valid`);
console.log("✓ stadium-facts.json covers every stadium");
