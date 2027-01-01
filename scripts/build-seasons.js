#!/usr/bin/env node
// Builds data/seasons/*.json: real seasons from nflverse's free schedule data,
// and projected seasons from the NFL's scheduling rotation formula.
// Uses only Node's standard library. See docs/schedule-data.md.
//
//   curl -L -o /tmp/games.csv     https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv
//   curl -L -o /tmp/standings.csv https://raw.githubusercontent.com/nflverse/nfldata/master/data/standings.csv
//   node scripts/build-seasons.js --games /tmp/games.csv --standings /tmp/standings.csv --from 2023 --through 2045
//
// Options
//   --games <csv>       nflverse games.csv. Seasons in it from --from on are imported as real seasons.
//   --standings <csv>   nflverse standings.csv, for division finishes of completed seasons.
//   --from <year>       first season to write (default 2023)
//   --through <year>    last season to write; seasons after the last real one are projected (default at least 2045 or ten years ahead)
//   --check             backtest: project every real season in the CSV from the others and compare
//   --today <date>      date written to "updated" (default: today)
//
// Without --games, only projected seasons are (re)built, seeded from the real season files already in data/seasons.

const fs = require("fs");
const path = require("path");
const { preserveNetworks } = require("./refresh-networks.js");

const root = path.join(__dirname, "..");
const seasonsDir = path.join(root, "data/seasons");
const league = JSON.parse(fs.readFileSync(path.join(root, "data/teams.json"), "utf8"));
const teamById = new Map(league.teams.map((t) => [t.id, t]));
const divOf = (id) => teamById.get(id).division;
const confOf = (id) => teamById.get(id).conference;
const divConf = (d) => d.slice(0, 3);
const divisions = league.divisions.map((d) => d.id);

const NFLVERSE = { name: "nflverse open NFL schedule data", url: "https://github.com/nflverse/nfldata" };
const FORMULA = { name: "NFL scheduling formula", url: "https://operations.nfl.com/gameday/nfl-schedule/creating-the-nfl-schedule/" };
const FLIP_17TH = {
  name: "17th-game home conference flips after the 2028 season (reported NFL plan)",
  url: "https://www.cbssports.com/nfl/news/nfl-tweak-scheduling-formula-if-regular-season-stays-at-17-games/",
};

// ---------- small helpers ----------

function args(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) continue;
    const key = a.slice(2);
    if (argv[i + 1] && !argv[i + 1].startsWith("--")) o[key] = argv[++i];
    else o[key] = true;
  }
  return o;
}

function parseCsv(text) {
  const rows = [];
  let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') field += '"', i++;
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") row.push(field), (field = "");
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field), rows.push(row), (row = []), (field = "");
    } else field += c;
  }
  if (field || row.length) row.push(field), rows.push(row);
  const head = rows.shift();
  return rows.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

const TEAM_FIX = { LA: "LAR", OAK: "LV", SD: "LAC", STL: "LAR" };
const team = (abbr) => {
  const id = TEAM_FIX[abbr] || abbr;
  if (!teamById.has(id)) throw new Error(`Unknown team abbreviation ${abbr}`);
  return id;
};

/** Offset of an IANA time zone at a UTC instant, in minutes. */
function tzOffset(tz, ms) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(new Date(ms)).map((x) => [x.type, x.value])
  );
  return (Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - ms) / 60000;
}

/** UTC instant of a wall-clock time in a zone. */
function zonedToUtc(tz, date, time) {
  const [y, m, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  let ms = guess - tzOffset(tz, guess) * 60000;
  ms = guess - tzOffset(tz, ms) * 60000;
  return ms;
}

/** ISO 8601 local time with offset, plus the local date, in a zone. */
function localIso(tz, ms) {
  const off = tzOffset(tz, ms);
  const local = new Date(ms + off * 60000).toISOString().slice(0, 16);
  const sign = off < 0 ? "-" : "+";
  const a = Math.abs(off);
  const hh = String(Math.floor(a / 60)).padStart(2, "0");
  const mm = String(a % 60).padStart(2, "0");
  return { kickoff: `${local}:00${sign}${hh}:${mm}`, date: local.slice(0, 10) };
}

const gameId = (season, away, home) => `${season}-REG-${sideKey(away)}-${sideKey(home)}`;
const sideKey = (s) => (typeof s === "string" ? s : `${s.division}-${s.finish}`);
const slot = (division) => ({ division, finish: "same" });
const pairKey = (a, b) => [a, b].sort().join("|");

// Neutral-site and international venues. nflverse's stadium ids for some of these are wrong,
// so they are keyed by season and teams and checked against NFL.com's announcements.
const VENUES = {
  "2023-ATL-JAX": ["Wembley Stadium", "London", "GB", "Europe/London"],
  "2023-JAX-BUF": ["Tottenham Hotspur Stadium", "London", "GB", "Europe/London"],
  "2023-BAL-TEN": ["Tottenham Hotspur Stadium", "London", "GB", "Europe/London"],
  "2023-MIA-KC": ["Deutsche Bank Park", "Frankfurt", "DE", "Europe/Berlin"],
  "2023-IND-NE": ["Deutsche Bank Park", "Frankfurt", "DE", "Europe/Berlin"],
  "2024-GB-PHI": ["Arena Corinthians", "São Paulo", "BR", "America/Sao_Paulo"],
  "2024-NYJ-MIN": ["Tottenham Hotspur Stadium", "London", "GB", "Europe/London"],
  "2024-JAX-CHI": ["Tottenham Hotspur Stadium", "London", "GB", "Europe/London"],
  "2024-NE-JAX": ["Wembley Stadium", "London", "GB", "Europe/London"],
  "2024-NYG-CAR": ["Allianz Arena", "Munich", "DE", "Europe/Berlin"],
  "2025-KC-LAC": ["Arena Corinthians", "São Paulo", "BR", "America/Sao_Paulo"],
  "2025-MIN-PIT": ["Croke Park", "Dublin", "IE", "Europe/Dublin"],
  "2025-MIN-CLE": ["Tottenham Hotspur Stadium", "London", "GB", "Europe/London"],
  "2025-DEN-NYJ": ["Tottenham Hotspur Stadium", "London", "GB", "Europe/London"],
  "2025-LAR-JAX": ["Wembley Stadium", "London", "GB", "Europe/London"],
  "2025-ATL-IND": ["Olympiastadion", "Berlin", "DE", "Europe/Berlin"],
  "2025-WAS-MIA": ["Santiago Bernabéu", "Madrid", "ES", "Europe/Madrid"],
  "2026-SF-LAR": ["Melbourne Cricket Ground", "Melbourne", "AU", "Australia/Melbourne"],
  "2026-BAL-DAL": ["Maracanã Stadium", "Rio de Janeiro", "BR", "America/Sao_Paulo"],
  "2026-IND-WAS": ["Tottenham Hotspur Stadium", "London", "GB", "Europe/London"],
  "2026-PHI-JAX": ["Tottenham Hotspur Stadium", "London", "GB", "Europe/London"],
  "2026-HOU-JAX": ["Wembley Stadium", "London", "GB", "Europe/London"],
  "2026-PIT-NO": ["Stade de France", "Paris", "FR", "Europe/Paris"],
  "2026-CIN-ATL": ["Santiago Bernabéu", "Madrid", "ES", "Europe/Madrid"],
  "2026-NE-DET": ["Allianz Arena (FC Bayern Munich Stadium)", "Munich", "DE", "Europe/Berlin"],
  "2026-MIN-SF": ["Estadio Banorte", "Mexico City", "MX", "America/Mexico_City"],
};

// ---------- plain-English reason for each game ----------

const divName = (d) => league.divisions.find((x) => x.id === d).name;
const sideDiv = (side) => (typeof side === "string" ? divOf(side) : side.division);
const ORDINAL = { 1: "1st", 2: "2nd", 3: "3rd", 4: "4th" };

/**
 * Which conference hosts the 17th game, said plainly: AFC in odd years through 2028,
 * then (the NFL's reported plan) NFC in odd years, flipping every 8 seasons.
 */
function hostRule(season) {
  const start = 2021 + 8 * Math.floor((season - 2021) / 8);
  const odd = seventeenthHomeConf(start), even = odd === "AFC" ? "NFC" : "AFC";
  const rule = `the ${odd} hosts the 17th game in odd years and the ${even} in even years`;
  return start === 2021 ? ` Through 2028, ${rule}.` : ` From ${start}, ${rule}.`;
}

/** Why these two teams meet this season, from the scheduling formula. prevFinishes: last season's places, if known. */
function explain(g, season, prevFinishes) {
  const a = sideDiv(g.away), h = sideDiv(g.home);
  const place = [g.away, g.home].map((t) => typeof t === "string" && prevFinishes && prevFinishes[t]).find(Boolean);
  const known = typeof g.away === "string" ? g.away : g.home;
  const slotSide = typeof g.away === "string" ? g.home : g.away;
  const pending = typeof slotSide !== "string" &&
    `the ${teamById.get(known).name} play whichever ${divName(slotSide.division)} team finishes in the same place in its division as they do in ${season - 1}.`;
  const resolved = place &&
    `${divName(a)} and ${divName(h)} teams that finished in the same place the season before: both finished ${ORDINAL[place]} in ${season - 1}.`;
  switch (g.matchup) {
    case "division":
      return `Division game: ${divName(h)} rivals play each other twice every season, once at each stadium.`;
    case "conference_rotation":
      return `Conference rotation: every ${divName(h)} team plays every ${divName(a)} team this season. Same-conference divisions meet this way once every 3 years.`;
    case "interconference_rotation":
      return `Cross-conference rotation: every ${divName(h)} team plays every ${divName(a)} team this season. Each AFC division meets each NFC division this way once every 4 years.`;
    case "conference_standings":
      return `Standings game: ${pending || resolved || `${divName(a)} and ${divName(h)} teams that finished in the same place the season before.`}`;
    case "interconference_17th":
      return `17th game: ${pending || resolved || `${divName(a)} and ${divName(h)} teams that finished in the same place the season before.`}${hostRule(season)}`;
    default:
      return undefined;
  }
}

// ---------- real seasons from nflverse ----------

function classify(games) {
  // Division pairs with a full set of cross-division games are that year's rotation.
  const pairCount = new Map();
  for (const g of games) {
    const a = divOf(g.away), h = divOf(g.home);
    if (a !== h) pairCount.set(pairKey(a, h), (pairCount.get(pairKey(a, h)) || 0) + 1);
  }
  for (const g of games) {
    const a = divOf(g.away), h = divOf(g.home);
    const sameConf = divConf(a) === divConf(h);
    if (a === h) g.matchup = "division";
    else if (pairCount.get(pairKey(a, h)) >= 12) g.matchup = sameConf ? "conference_rotation" : "interconference_rotation";
    else g.matchup = sameConf ? "conference_standings" : "interconference_17th";
  }
}

const ROUNDS = ["WC", "DIV", "CON", "SB"];

function importSeason(season, rows, finishes, updated, needVenues, prevFinishes) {
  const reg = rows.filter((r) => +r.season === season && r.game_type === "REG");
  if (!reg.length) return null;
  const played = (r) => r.home_score !== "" && r.away_score !== "";

  // Unplayed week-18 games all sitting on one date and time are placeholders: the NFL sets
  // week 18 dates and times after week 17, so leave them undecided.
  const wk18 = reg.filter((r) => +r.week === 18 && !played(r));
  const placeholder18 = wk18.length > 1 && new Set(wk18.map((r) => r.gameday + r.gametime)).size === 1;

  const games = reg.map((r) => {
    const away = team(r.away_team), home = team(r.home_team);
    const g = { id: gameId(season, away, home), type: "REG", away, home, week: +r.week };
    const v = VENUES[`${season}-${away}-${home}`];
    if (r.location === "Neutral" && !v && needVenues) throw new Error(`No venue for neutral-site game ${season} ${away} at ${home}`);
    const venue = v && { name: v[0], city: v[1], country: v[2], timezone: v[3], neutral: true };
    const tz = venue ? venue.timezone : teamById.get(home).timezone;
    if (!(placeholder18 && +r.week === 18 && !played(r)) && r.gameday) {
      if (r.gametime) {
        // nflverse times are US Eastern.
        // Date and kickoff are given at the venue's local time.
        Object.assign(g, localIso(tz, zonedToUtc("America/New_York", r.gameday, r.gametime)));
      } else g.date = r.gameday;
    }
    if (venue) g.venue = venue;
    if (played(r)) g.result = { home: +r.home_score, away: +r.away_score, overtime: r.overtime === "1" };
    return g;
  });
  classify(games);
  for (const g of games) g.explanation = explain(g, season, prevFinishes);
  // Key order: id, type, away, home, matchup, explanation, week, date, kickoff, venue, result
  const ordered = games.map(({ id, type, away, home, matchup, explanation, week, date, kickoff, venue, result }) =>
    JSON.parse(JSON.stringify({ id, type, away, home, matchup, explanation, week, date, kickoff, venue, result })));
  ordered.sort((a, b) => a.week - b.week || (a.kickoff || "~").localeCompare(b.kickoff || "~") || a.id.localeCompare(b.id));

  const weeks = Math.max(...ordered.map((g) => g.week));
  const byes = {};
  for (const t of league.teams) {
    const w = new Set(ordered.filter((g) => g.home === t.id || g.away === t.id).map((g) => g.week));
    for (let i = 1; i <= weeks; i++) if (!w.has(i)) byes[t.id] = i;
  }
  const allPlayed = ordered.every((g) => g.result);
  const anyPlayed = ordered.some((g) => g.result);
  const s = {
    version: 1,
    season,
    status: allPlayed ? "final" : anyPlayed ? "in_progress" : "announced",
    updated,
    sources: [NFLVERSE],
    weeks,
    byes: Object.fromEntries(Object.entries(byes).sort()),
  };
  if (allPlayed && finishes) s.divisionFinish = finishes;
  // Playoff games played so far, for the Playoff Standings bracket.
  const post = rows.filter((r) => +r.season === season && ROUNDS.includes(r.game_type) && played(r)).map((r) => ({
    round: r.game_type, away: team(r.away_team), home: team(r.home_team),
    result: { home: +r.home_score, away: +r.away_score, overtime: r.overtime === "1" },
  })).sort((a, b) => ROUNDS.indexOf(a.round) - ROUNDS.indexOf(b.round));
  if (post.length) s.playoffs = post;
  s.games = ordered;
  return s;
}

function readFinishes(rows, season) {
  const out = {};
  for (const r of rows) if (+r.season === season) out[team(r.team)] = +r.div_rank;
  return Object.keys(out).length === 32 ? Object.fromEntries(Object.entries(out).sort()) : null;
}

// ---------- the rotation formula ----------
//
// Every season, each team plays (17 games):
//   6  division         its 3 division rivals, home and away
//   4  conference_rotation       all 4 teams of one same-conference division (3-year cycle)
//   4  interconference_rotation  all 4 teams of one other-conference division (4-year cycle)
//   2  conference_standings      same-place finishers of the 2 remaining same-conference divisions
//   1  interconference_17th      same-place finisher of the other-conference division it will
//                                play in the rotation two years later
//
// Home and away repeat with the cycle, flipped: a rotation pairing (or a standings pairing of two
// divisions) that met N years ago (N = the cycle length) meets again with home and away swapped.
// The 17th game's home conference alternates every year, AFC in odd years through 2028; the NFL has
// said it will flip after the 2028 season, so from 2029 the NFC hosts in odd years, and so on every 8.
//
// Rather than hard-code the pairings, the projection copies them from the nearest real season in
// the same cycle position and flips home/away as often as the cycle has turned since.

function seasonFacts(s) {
  // Rotation partner of each division, per-team-pair home for rotation games, and home division for
  // each standings division pair, from a real season.
  const f = { conf: new Map(), inter: new Map(), pairHome: new Map(), stdHome: new Map(), seventeenth: new Map() };
  for (const g of s.games) {
    const a = divOf(g.away), h = divOf(g.home);
    if (g.matchup === "conference_rotation") f.conf.set(a, h), f.conf.set(h, a), f.pairHome.set(pairKey(g.away, g.home), g.home);
    if (g.matchup === "interconference_rotation") f.inter.set(a, h), f.inter.set(h, a), f.pairHome.set(pairKey(g.away, g.home), g.home);
    if (g.matchup === "conference_standings") f.stdHome.set(pairKey(a, h), h);
    if (g.matchup === "interconference_17th") f.seventeenth.set(a, h), f.seventeenth.set(h, a);
  }
  return f;
}

function seventeenthHomeConf(year) {
  const odd = year % 2 !== 0;
  const flipped = Math.floor((year - 2021) / 8) % 2 !== 0;
  return odd !== flipped ? "AFC" : "NFC";
}

/** Real seasons a multiple of `cycle` years from `year`, nearest first. */
function seedYears(real, year, cycle) {
  const cands = [...real.keys()].filter((y) => y !== year && (((y - year) % cycle) + cycle) % cycle === 0);
  return cands.sort((a, b) => Math.abs(a - year) - Math.abs(b - year) || b - a);
}

function nearest(real, year, cycle) {
  const c = seedYears(real, year, cycle);
  if (!c.length) throw new Error(`No real season a multiple of ${cycle} years from ${year} to seed the ${cycle}-year cycle`);
  return c[0];
}

/** Project a season's 272 matchups. real: Map(year -> season object with matchups). */
function project(year, real, finishes, updated) {
  const y3 = nearest(real, year, 3), y4 = nearest(real, year, 4), y17 = nearest(real, year + 2, 4);
  const f3 = seasonFacts(real.get(y3)), f4 = seasonFacts(real.get(y4)), f17 = seasonFacts(real.get(y17));
  const flip3 = (Math.abs(year - y3) / 3) % 2 === 1;
  const games = [];
  const add = (away, home, matchup) => games.push({ id: gameId(year, away, home), type: "REG", away, home, matchup });
  const placeOf = (t) => finishes && finishes[t];
  const sameFinisher = (division, t) => league.divisions.find((d) => d.id === division).teams.find((x) => placeOf(x) === placeOf(t));

  // division: home and away
  for (const d of league.divisions)
    for (const a of d.teams) for (const h of d.teams) if (a !== h) add(a, h, "division");

  // rotations
  // Each team pair's home side comes from the nearest real season in the same cycle position that
  // has the game (a cancelled game can leave a gap), flipped once per turn of the cycle since.
  const rotation = (facts, cycle, matchup) => {
    const partner = matchup === "conference_rotation" ? facts.conf : facts.inter;
    const seeds = seedYears(real, year, cycle).map((y) => [y, seasonFacts(real.get(y)).pairHome]);
    const done = new Set();
    for (const d of divisions) {
      const p = partner.get(d);
      if (done.has(p)) continue;
      done.add(d);
      for (const a of league.divisions.find((x) => x.id === d).teams)
        for (const b of league.divisions.find((x) => x.id === p).teams) {
          const seed = seeds.find(([, m]) => m.has(pairKey(a, b)));
          if (!seed) throw new Error(`No seed home team for ${a}-${b}`);
          const seedHome = seed[1].get(pairKey(a, b));
          const flip = (Math.abs(year - seed[0]) / cycle) % 2 === 1;
          const home = flip ? (seedHome === a ? b : a) : seedHome;
          add(home === a ? b : a, home, matchup);
        }
    }
  };
  rotation(f3, 3, "conference_rotation");
  rotation(f4, 4, "interconference_rotation");

  // standings games: one game per place; with unknown finishes, one entry per team with an opponent slot
  const standingsGame = (homeDiv, awayDiv, matchup) => {
    const H = league.divisions.find((x) => x.id === homeDiv).teams;
    const A = league.divisions.find((x) => x.id === awayDiv).teams;
    if (finishes) {
      for (const h of H) add(sameFinisher(awayDiv, h), h, matchup);
    } else {
      for (const h of H) add(slot(awayDiv), h, matchup);
      for (const a of A) add(a, slot(homeDiv), matchup);
    }
  };
  for (const conf of ["AFC", "NFC"]) {
    const ds = divisions.filter((d) => divConf(d) === conf);
    for (let i = 0; i < ds.length; i++)
      for (let j = i + 1; j < ds.length; j++) {
        const a = ds[i], b = ds[j];
        if (f3.conf.get(a) === b) continue;
        const seedHome = f3.stdHome.get(pairKey(a, b));
        const home = flip3 ? (seedHome === a ? b : a) : seedHome;
        standingsGame(home, home === a ? b : a, "conference_standings");
      }
  }
  const homeConf = seventeenthHomeConf(year);
  for (const d of divisions.filter((x) => divConf(x) === homeConf)) standingsGame(d, f17.inter.get(d), "interconference_17th");

  for (const g of games) g.explanation = explain(g, year, finishes);
  games.sort((a, b) => a.id.localeCompare(b.id));
  const sources = [FORMULA, { ...NFLVERSE, name: `${NFLVERSE.name} (seed seasons ${[...new Set([y3, y4, y17])].sort().join(", ")})` }];
  if (year >= 2029) sources.push(FLIP_17TH);
  return { version: 1, season: year, status: "projected", updated, sources, games };
}

// ---------- main ----------

function writeJson(file, obj) {
  fs.writeFileSync(file, JSON.stringify(obj, null, 2) + "\n");
}

function main() {
  const o = args(process.argv.slice(2));
  const from = +(o.from || 2023), through = +(o.through || Math.max(2045, new Date().getUTCFullYear() + 10));
  const updated = o.today || new Date().toISOString().slice(0, 10);
  const rows = o.games ? parseCsv(fs.readFileSync(o.games, "utf8")) : null;
  const standRows = o.standings ? parseCsv(fs.readFileSync(o.standings, "utf8")) : [];

  // Real seasons: from the CSV if given, else the real season files already written.
  const real = new Map();
  if (rows) {
    const years = [...new Set(rows.filter((r) => r.game_type === "REG").map((r) => +r.season))].filter((y) => y >= (o.check ? 2018 : from));
    for (const y of years) {
      const s = importSeason(y, rows, readFinishes(standRows, y), updated, y >= from, readFinishes(standRows, y - 1));
      if (s) real.set(y, s);
    }
  } else {
    for (const f of fs.readdirSync(seasonsDir)) {
      if (!/^\d{4}\.json$/.test(f)) continue;
      const s = JSON.parse(fs.readFileSync(path.join(seasonsDir, f), "utf8"));
      if (s.status !== "projected") real.set(s.season, s);
    }
  }
  if (!real.size) throw new Error("No real seasons to seed the formula. Pass --games.");

  if (o.check) return backtest(real);

  const lastReal = Math.max(...real.keys());
  const written = [];
  for (let y = from; y <= through; y++) {
    let s = real.get(y);
    if (!s) {
      if (y < lastReal) continue;
      const prev = real.get(y - 1);
      const finishes = prev && prev.status === "final" ? prev.divisionFinish : null;
      s = project(y, real, finishes || null, updated);
    }
    const file = path.join(seasonsDir, `${y}.json`);
    if (rows && s.status !== "projected" && fs.existsSync(file))
      preserveNetworks(s, JSON.parse(fs.readFileSync(file, "utf8")));
    writeJson(file, s);
    written.push({ season: y, status: s.status, file: `${y}.json` });
  }

  // Keep any season files outside the range in the index.
  const indexFile = path.join(seasonsDir, "index.json");
  const index = JSON.parse(fs.readFileSync(indexFile, "utf8"));
  const bySeason = new Map(index.seasons.map((e) => [e.season, e]));
  for (const e of written) bySeason.set(e.season, e);
  index.seasons = [...bySeason.values()].sort((a, b) => a.season - b.season);
  writeJson(indexFile, index);
  for (const e of written) console.log(`wrote ${e.file} (${e.status})`);
}

// Scheduled but never played, so missing from the real data.
const CANCELLED = new Set(["2022-BUF@CIN"]);

/** Project each real season from the other real seasons and compare the matchups. */
function backtest(real) {
  let bad = 0;
  const years = [...real.keys()].filter((y) => y >= 2021).sort(); // 17-game seasons
  for (const y of years) {
    const prev = real.get(y - 1);
    let p;
    try {
      p = project(y, real, prev && prev.divisionFinish, "x");
    } catch (e) {
      console.log(`${y}: skipped (${e.message})`);
      continue;
    }
    const key = (g) => `${sideKey(g.away)}@${sideKey(g.home)}`;
    const actual = new Set(real.get(y).games.map(key));
    const resolved = p.games.filter((g) => typeof g.away === "string" && typeof g.home === "string");
    const missing = resolved.filter((g) => !actual.has(key(g)) && !CANCELLED.has(`${y}-${key(g)}`));
    console.log(`${y}: ${resolved.length - missing.length}/${resolved.length} projected matchups match the real schedule` +
      (prev && prev.divisionFinish ? "" : " (no prior standings, so standings games left as slots)"));
    for (const g of missing.slice(0, 10)) console.log(`   not in real schedule: ${key(g)} (${g.matchup})`);
    bad += missing.length;
  }
  process.exit(bad ? 1 : 0);
}

if (require.main === module) main();
else module.exports = { hostRule };
