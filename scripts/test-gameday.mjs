// Focused tests: no external data downloads or browser dependencies.
import assert from "node:assert/strict";
import fs from "node:fs";

process.env.TZ = "America/Chicago";
const { scheduleDay, holidayName, gameDayInfo, compareKickoff, chronologicalWeeks, upcomingWeek } = await import("../js/gameday.js");
const game = (id, week, date, kickoff, result) => ({ id, week, date, kickoff, result, away: "CHI", home: "GB" });
const score = { away: 21, home: 24 };

assert.equal(holidayName("2026-11-26"), "Thanksgiving");
assert.equal(holidayName("2026-11-27"), "Black Friday");
assert.equal(holidayName("2027-11-25"), "Thanksgiving");
assert.equal(holidayName("2026-12-24"), "Christmas Eve");
assert.equal(holidayName("2026-12-25"), "Christmas");
assert.equal(holidayName("2026-12-31"), "New Year's Eve");
assert.equal(holidayName("2027-01-01"), "New Year's Day");
assert.equal(holidayName("2026-11-19"), null);
assert.equal(gameDayInfo(game("sat", 16, "2026-12-26", "2026-12-26T16:30:00-05:00")).category, "saturday");
assert.equal(gameDayInfo(game("sat", 16, "2026-12-26", "2026-12-26T16:30:00-05:00")).compactTime, "3:30p");
assert.equal(gameDayInfo(game("holiday-sat", 16, "2027-12-25")).category, "holiday");
assert.equal(gameDayInfo(game("day-tbd", 16, "2026-12-26")).day, "Sat");
assert.equal(gameDayInfo(game("day-tbd", 16, "2026-12-26")).time, null);
assert.equal(gameDayInfo(game("tbd", 16)).day, null);
assert.equal(scheduleDay(game("fallback", 16, undefined, "2026-12-26T23:40:00-06:00")), "2026-12-27");

const thurs = game("thur", 16, "2026-12-24", "2026-12-24T20:15:00-05:00", score);
const christmas = game("xmas", 16, "2026-12-25", "2026-12-25T12:00:00-06:00", score);
const stale = game("stale", 16, "2026-12-26", "2026-12-26T10:00:00-06:00");
const sat = game("sat", 16, "2026-12-26", "2026-12-26T16:30:00-05:00");
const lateSat = game("late", 16, "2026-12-26", "2026-12-26T19:00:00-06:00");
const sun = game("sun", 16, "2026-12-27", "2026-12-27T12:00:00-06:00");
const tbd = game("tbd", 16, "2026-12-27");
const next = game("next", 17, "2027-01-03", "2027-01-03T13:00:00-05:00");
const season = { season: 2026, status: "in_progress", games: [sun, lateSat, thurs, next, tbd, sat, christmas, stale] };
const cols = chronologicalWeeks([...season.games, sat], 18);
assert.deepEqual(cols[15].map(g => g.id), ["thur", "xmas", "stale", "sat", "late", "sun", "tbd"]);
assert.deepEqual(cols[16].map(g => g.id), ["next"]);
assert.equal(cols.flat().length, season.games.length);
assert.equal(compareKickoff(tbd, sun) > 0, true);
assert.equal(compareKickoff(game("unknown", 16), tbd) > 0, true);
assert.equal(compareKickoff(game("a", 16), game("b", 16)) < 0, true);
assert.deepEqual(upcomingWeek(season, new Date("2026-12-26T18:00:00Z")).games.map(g => g.id), ["sat", "late", "sun", "tbd"]);
assert.equal(upcomingWeek(season, new Date("2026-12-29T00:00:00Z")).week, 17);
assert.equal(upcomingWeek(season, new Date("2027-01-05T00:00:00Z")), null);
assert.equal(upcomingWeek({ ...season, status: "final" }), null);
assert.equal(upcomingWeek({ ...season, status: "projected" }), null);
const flex = { ...season, games: [...season.games, game("flex", 18)] };
assert.equal(upcomingWeek(flex, new Date("2027-01-05T00:00:00Z")).week, 18);

// Exercise the actual current data, without making tests brittle to new scores.
const index = JSON.parse(fs.readFileSync(new URL("../data/seasons/index.json", import.meta.url)));
const entry = index.seasons.find(e => e.status === "in_progress") ?? index.seasons.filter(e => e.status !== "projected").at(-1);
const real = JSON.parse(fs.readFileSync(new URL(`../data/seasons/${entry.file}`, import.meta.url)));
const actualCols = chronologicalWeeks(real.games, real.weeks);
const expected = new Set(real.games.filter(g => Number.isInteger(g.week) && g.week >= 1 && g.week <= real.weeks).map(g => g.id));
assert.equal(actualCols.flat().length, expected.size);
assert.equal(new Set(actualCols.flat().map(g => g.id)).size, expected.size);
for (const [i, col] of actualCols.entries()) {
  assert.ok(col.every(g => g.week === i + 1));
  assert.ok(col.every((g, j) => j === 0 || compareKickoff(col[j - 1], g) <= 0));
}
console.log(`✓ Game Day: holiday dates, time labels, chronological columns, deduplication, TBDs, and upcoming-week selection (${expected.size} real matchups)`);
