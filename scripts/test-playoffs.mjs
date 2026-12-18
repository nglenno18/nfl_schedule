#!/usr/bin/env node
// Checks the Playoff Picture engine (js/playoffs.js) against real seeds:
// every finished season's 7 seeds per conference and its division finishes.
//
//   node scripts/test-playoffs.mjs

import fs from "fs";
import { prepare, standings, seedConference, rng } from "../js/playoffs.js";

const data = new URL("../data/", import.meta.url);
const read = (p) => JSON.parse(fs.readFileSync(new URL(p, data)));
const league = read("teams.json");
league.teamById = new Map(league.teams.map((t) => [t.id, t]));

// The NFL's actual seeds, 1 to 7.
const SEEDS = {
  2023: { AFC: "BAL BUF KC HOU CLE MIA PIT", NFC: "SF DAL DET TB PHI LAR GB" },
  2024: { AFC: "KC BUF BAL HOU LAC PIT DEN", NFC: "DET PHI TB LAR MIN WAS GB" },
  2025: { AFC: "DEN NE JAX PIT HOU BUF LAC", NFC: "SEA CHI PHI CAR LAR SF GB" },
};

let bad = 0;
for (const [year, want] of Object.entries(SEEDS)) {
  const season = read(`seasons/${year}.json`);
  const P = prepare(league, season);
  const S = standings(P);
  for (const conf of ["AFC", "NFC"]) {
    const order = seedConference(P, S, conf, rng(1));
    const got = order.slice(0, 7).map((i) => P.ids[i]).join(" ");
    if (got !== want[conf]) { bad++; console.error(`✗ ${year} ${conf}: got ${got}, want ${want[conf]}`); }
    for (const d of league.divisions.filter((x) => x.conference === conf)) {
      order.filter((i) => P.div[i] === d.id).forEach((i, k) => {
        const id = P.ids[i];
        if (season.divisionFinish && season.divisionFinish[id] !== k + 1) { bad++; console.error(`✗ ${year} ${id}: finished ${k + 1}, want ${season.divisionFinish[id]}`); }
      });
    }
  }
}
if (bad) process.exit(1);
console.log(`✓ playoff seeds and division finishes match for ${Object.keys(SEEDS).join(", ")}`);
