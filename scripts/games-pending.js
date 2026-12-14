#!/usr/bin/env node
// Is a score due? Prints "yes" when a game in the site's own data kicked off
// in the last 8 hours and has no result yet, otherwise "no". The data refresh
// workflow uses this so its 30-minute checks only do work on game days,
// whatever day the NFL puts games on (Thursday, Sunday, Monday, Saturday,
// Christmas, Black Friday, a Wednesday...).
//
//   node scripts/games-pending.js [--now 2026-12-14T03:00:00Z] [--hours 8]

const fs = require("fs");
const path = require("path");

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : dflt; };
const now = Date.parse(opt("now", new Date().toISOString()));
const windowMs = Number(opt("hours", 8)) * 3600 * 1000;

const dir = path.join(__dirname, "..", "data", "seasons");
const index = JSON.parse(fs.readFileSync(path.join(dir, "index.json"), "utf8")).seasons;
const pending = [];
for (const entry of index.filter((e) => e.status !== "projected" && e.status !== "final")) {
  const season = JSON.parse(fs.readFileSync(path.join(dir, entry.file), "utf8"));
  for (const g of season.games) {
    if (!g.kickoff || g.result) continue;
    const t = Date.parse(g.kickoff);
    if (t <= now && now - t <= windowMs) pending.push(`${g.away} @ ${g.home} (${g.kickoff})`);
  }
}
for (const p of pending) console.error(`waiting on: ${p}`);
console.log(pending.length ? "yes" : "no");
