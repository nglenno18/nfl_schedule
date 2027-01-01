import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadLeague, loadSeasonIndex, loadSeason } from "../js/data.js";
import { wheelAngle } from "../js/rotation-wheel.js";
import { rotationModel, pairings, rotationHistory, laterPairings } from "../js/rotation-model.js";

globalThis.fetch = async url => ({ ok: true, json: async () => JSON.parse(await readFile(new URL(url), "utf8")) });
const league = await loadLeague();
const seasons = await Promise.all((await loadSeasonIndex()).map(loadSeason));
const years = new Map(seasons.map(s => [s.season, s]));
const model = year => rotationModel(league, years.get(year), years.get(year - 1));

const projected = model(2030);
assert.deepEqual(projected.byDivision.get("NFC-N"), {
  all: "NFC-W", home: "NFC-S", away: "NFC-E", cross: "AFC-E", extra: "AFC-S", extraSite: "away"
});
assert.deepEqual(projected.splits.get("CHI").cross, { home: ["BUF", "MIA"], away: ["NE", "NYJ"] });
assert.equal(projected.matchups.size, 0, "unresolved standings slots never produce named games");
assert.equal(model(2028).byDivision.get("NFC-N").extraSite, "home");
assert.equal(model(2029).byDivision.get("NFC-N").extraSite, "home");
assert.equal(model(2010).league.teamById.get("LV").code, "OAK");
assert.equal(model(2010).league.teamById.get("LAR").code, "STL");
assert.deepEqual(model(2022).splits.get("BUF").all.away, ["BAL"]);
assert.ok(!model(2022).splits.get("CIN").all.home.includes("BUF"));
assert.deepEqual(model(2023).matchups.get("NFC-N@NFC-E")[0], { away: "MIN", home: "PHI", rank: 1 });

const sample = { away: "MIN", home: "PHI", matchup: "conference_standings" };
const rank = (game, prior) => rotationModel(league, { season: 2023, games: [game] }, prior)
  .matchups.get("NFC-N@NFC-E")[0].rank;
assert.equal(rank(sample, { season: 2022, divisionFinish: { MIN: 1, PHI: 1 } }), 1);
assert.equal(rank(sample, { season: 2022, divisionFinish: { MIN: 1, PHI: 2 } }), null);
assert.equal(rank(sample, { season: 2021, divisionFinish: { MIN: 1, PHI: 1 } }), null);
assert.equal(rank({ ...sample, explanation: "both finished 1st in 2021." }), null);
const partial = rotationModel(league, { season: 2020, games: [
  { ...sample, type: "POST" }, { ...sample, home: "BUF", matchup: "interconference_17th" }
] });
assert.equal(partial.matchups.size, 0);
assert.deepEqual(partial.byDivision.get("NFC-N"), {
  all: null, home: null, away: null, cross: null, extra: null, extraSite: null
});

const history = rotationHistory(league, seasons);
const north = league.divisionById.get("NFC-N"), east = league.divisionById.get("NFC-E");
const returns = laterPairings(history, "conference_standings", north, east, 2030);
assert.deepEqual(returns.filter(r => r.year <= 2045).map(r => [r.year, r.host.id]), [
  [2032,"NFC-N"], [2033,"NFC-N"], [2035,"NFC-E"], [2036,"NFC-E"],
  [2038,"NFC-N"], [2039,"NFC-N"], [2041,"NFC-E"], [2042,"NFC-E"],
  [2044,"NFC-N"], [2045,"NFC-N"]
]);
for (let year=2038; year<=2045; year++) assert.ok(years.has(year), "missing season "+year);
assert.equal(model(2044).byDivision.get("NFC-N").extraSite, "home");
assert.equal(model(2045).byDivision.get("NFC-N").extraSite, "home");

for (const season of seasons) {
  const year = season.season;
  const { byDivision, splits, matchups } = model(year);
  assert.equal(byDivision.size, 8);
  if (year < 2021) assert.equal(wheelAngle(model(year), "extra"), null);
  assert.equal(splits.size, 32);
  const pairs = pairings(league, season);
  assert.equal(pairs.interconference_17th.length, year < 2021 ? 0 : 4);
  for (const { x, y } of pairs.conference_standings) {
    assert.equal(byDivision.get(x.id).away, y.id);
    assert.equal(byDivision.get(y.id).home, x.id);
  }
  for (const { x, y } of pairs.interconference_17th) {
    assert.equal(byDivision.get(x.id).extra, y.id);
    assert.equal(byDivision.get(y.id).extraSite, "home");
  }
  // A rigid interconference ring must align every division, in either ring order.
  for (const key of year < 2021 ? ["cross"] : ["cross", "extra"]) {
    const aligned = [..."NESW"].map(d => byDivision.get("NFC-" + d)[key].at(-1)).join("");
    const position = "ESNWESNW".indexOf(aligned);
    assert.ok(position >= 0, year + " " + key);
    assert.equal(wheelAngle({byDivision},key),-90 * position);
  }
  for (const { id } of league.divisions) {
    const { all, home, away, cross, extra, extraSite } = byDivision.get(id);
    assert.deepEqual(new Set([id, all, home, away]), new Set(league.divisions.filter(d => d.conference === id.slice(0,3)).map(d => d.id)));
    assert.equal(byDivision.get(home).away, id);
    assert.equal(byDivision.get(all).all, id);
    assert.equal(byDivision.get(cross).cross, id);
    if (year < 2021) assert.deepEqual([extra, extraSite], [null, null]);
    else {
      assert.equal(byDivision.get(extra).extra, id);
      assert.equal(byDivision.get(extra).extraSite, extraSite === "home" ? "away" : "home");
    }
  }
  // Compare both perspectives of every full rotation game against the schedule.
  for (const [team, split] of splits) {
    for (const [key, kind] of [["all", "conference_rotation"], ["cross", "interconference_rotation"]]) {
      for (const site of ["home", "away"]) {
        const expected = season.games.filter(g => g.matchup === kind && g[site] === team)
          .map(g => g[site === "home" ? "away" : "home"]);
        assert.deepEqual([...split[key][site]].sort(), expected.sort(), [year, team, kind, site].join(" "));
      }
    }
  }
  const named = season.games.filter(g => ["conference_standings", "interconference_17th"].includes(g.matchup)
    && typeof g.away === "string" && typeof g.home === "string");
  assert.equal([...matchups.values()].flat().length, named.length);
  for (const { away, home } of named) {
    const key = league.teamById.get(away).division + "@" + league.teamById.get(home).division;
    const rows = matchups.get(key);
    const result = rows.find(row => row.away === away && row.home === home);
    assert.ok(result, [year, away, home].join(" "));
    if (year < 2023) assert.equal(result.rank, null);
    else {
      assert.deepEqual(rows.map(row => row.rank), [1,2,3,4]);
      if (years.get(year - 1).divisionFinish) assert.equal(result.rank, years.get(year - 1).divisionFinish[away]);
    }
  }
}
console.log("Division assignments, named standings games and team splits passed for", seasons.length, "seasons.");
