const assert = require("node:assert/strict");
const { applyBroadcasts, preserveNetworks } = require("./refresh-networks.js");

const game = { id: "2026-REG-WAS-MIN", week: 16, away: "WAS", home: "MIN", kickoff: "2026-12-26T19:00:00-06:00" };
const other = { id: "other", week: 16, away: "CHI", home: "GB", kickoff: game.kickoff };
const event = (away, home, names, changes = {}) => ({
  season: { year: 2026, type: 2 }, week: { number: 16 }, date: "2026-12-27T01:00Z",
  competitions: [{ competitors: [{ homeAway: "away", team: { abbreviation: away } }, { homeAway: "home", team: { abbreviation: home } }],
    broadcasts: [{ market: "national", names }, { market: "local", names: ["Local TV"] }] }], ...changes,
});
const s = { season: 2026, games: [{ ...game }, { ...other }] };
applyBroadcasts(s, 16, { events: [event("WSH", "MIN", ["NFL Net"]), event("CHI", "GB", ["Fox", "ABC", "Fox"])] });
assert.equal(s.games[0].network, "NFL Network");
assert.equal(s.games[1].network, "FOX / ABC");
applyBroadcasts(s, 16, { events: [event("WSH", "MIN", ["TBD"])] });
assert.equal(s.games[0].network, undefined);
assert.equal(s.games[1].network, "FOX / ABC");
applyBroadcasts(s, 16, { events: [event("WSH", "MIN", ["CBS"], { date: "2026-12-27T04:00Z" }), event("WSH", "MIN", ["NBC"], { season: { year: 2025, type: 2 } })] });
assert.equal(s.games[0].network, undefined);
const fresh = { season: 2026, games: [{ ...game }, { ...other, kickoff: "2026-12-27T12:00:00-06:00" }] };
preserveNetworks(fresh, { season: 2026, games: [{ ...game, network: "NFL Network" }, { ...other, network: "FOX" }] });
assert.equal(fresh.games[0].network, "NFL Network");
assert.equal(fresh.games[1].network, undefined);
console.log("✓ network matching, normalization, simulcasts, TBD, flex and preservation");
