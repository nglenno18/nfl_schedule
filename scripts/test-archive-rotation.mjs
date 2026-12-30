import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {normalize, roster, postseason} from "../js/results.js";
import {archiveRotationModel} from "../js/archive-rotation.js";

// A filtered card must use its own season's alignment and the full league
// schedule, including when the two teams also met in a different round.
const read = path => JSON.parse(readFileSync(new URL("../"+path, import.meta.url)));
const rules = read("docs/why-eras.json");
const periods = read("data/history/periods.json");
const alignments = read("data/history/alignments.json");
const modern = read("data/matchup-history.json").games;
const sites = read("data/history/sites.json");
const audit = read("docs/why-seasons.json");
function season(year) {
  const rows = year < 1999 ? read("data/history/results/"+year+".json") : modern.filter(r => r[0]===year);
  const games = normalize(rows,sites);
  const teams = roster(year,periods,alignments);
  const stages = new Map(postseason(games).flatMap(r => r.games.map(g => [g.id,r.label])));
  const name = id => teams.find(t => t.id===id)?.name;
  function context(game) {
    assert.ok(game, "Selected test fixture must exist in "+year);
    return {year,game,games,teams,name,stage:stages.get(game.id) ?? "Regular season"};
  }
  return {games,context};
}
function example(year,away,home,round="REG") {
  const {games,context} = season(year);
  return context(games.find(g => g.away===away && g.home===home && g.round===round));
}
const explain = (...args) => archiveRotationModel(example(...args), rules);
// Use the actual intradivision schedule, not a current six-game template.
// Playoff rematches cannot inflate either the regular-season row or its count.
// Milwaukee as an alternate host must not obscure the actual NFC Central count.
const central=explain(1981,"GB","CHI");
assert.match(central.text,/Packers.*Bears.*NFC Central.*twice.*8 of 16/);
assert.doesNotMatch(central.text,/home and away/);
const incomplete=example(1981,"GB","CHI");
incomplete.games=incomplete.games.filter(g=>g.id!=="1981-09-27-MIN-GB");
assert.doesNotMatch(archiveRotationModel(incomplete,rules).text,/8 of 16/);
const dome = explain(2000,"CHI","MIN");
assert.match(dome.text,/home and away/i);
assert.match(dome.text,/Bears.*Vikings.*8 of 16/);
const selected=example(2000,"CHI","MIN");
const partial=selected.games.filter(g=>g.home!=="IND"&&g.away!=="IND");
assert.doesNotMatch(archiveRotationModel({...selected,games:partial},rules).text,/8 of (?!16)/);
assert.match(explain(2021,"NYG","WAS").text,/Giants.*Washington/);
assert.deepEqual(dome.series.map(g=>g.date),["2000-09-03","2000-10-15"]);
assert.equal(explain(2000,"MIN","CHI").series[0].site.name,"Hubert H. Humphrey Metrodome");
assert.equal(explain(2010,"GB","CHI").series.length,2);
assert.equal(explain(2010,"GB","CHI").rows.length,3);
assert.equal(explain(2010,"GB","CHI","CON").series.length,0);
assert.match(explain(2001,"CLE","PIT").text,/10 of 16/);
assert.match(explain(2022,"CHI","MIN").text,/6 of 17/);
assert.doesNotMatch(explain(1977,"MIN","TB").text,/home and away/);
const bears = explain(1995,"CHI","GB");
assert.deepEqual(bears.groups,["NFC Central"]);
assert.deepEqual(bears.rows.map(g=>g.date),["1995-09-11","1995-11-12"]);
assert.match(bears.text,/eight|8/i);
assert.equal(bears.category,"division");
assert.deepEqual(bears.members?.["NFC Central"],["Chicago Bears","Detroit Lions","Green Bay Packers","Minnesota Vikings","Tampa Bay Buccaneers"]);
assert.deepEqual(explain(1975,"CHI","GB").members["NFC Central"],["Chicago Bears","Detroit Lions","Green Bay Packers","Minnesota Vikings"]);
assert.ok(bears.sources.includes(rules.sources.bears1995));
assert.deepEqual(explain(1995,"CHI","CIN").groups,["NFC Central","AFC Central"]);
assert.match(explain(2001,"CLE","PIT").text,/ten |10 /i);
assert.match(explain(1995,"CHI","CIN").text,/four nondivision/);
assert.doesNotMatch(explain(1995,"CHI","CIN").text,/17th|every four|every 4|standings/);
assert.deepEqual(explain(1960,"DAL","GB").groups,["Western Conference"]);
assert.equal(explain(1987,"WAS","CHI","POST").category,"postseason");
assert.match(explain(1975,"CHI","GB").text,/twice|two|home and away/i);
for (const [year,away,home,labels] of [
  [1976,"TB","TEN",["AFC West","AFC Central"]],
  [1977,"TB","SEA",["NFC Central","AFC West"]],
  [1977,"MIN","TB",["NFC Central"]]
]) {
  const result = explain(year,away,home);
  assert.deepEqual(result.groups,labels);
  assert.equal(result.category,"expansion");
  assert.equal(result.rows.length,1);
  assert.match(result.text,/expansion/i);
}
assert.equal(explain(1960,"DAL","GB").category,"expansion");
assert.deepEqual(explain(1968,"NO","GB").groups,["Eastern Century","Western Central"]);
assert.match(explain(1968,"NO","GB").text,/Saints|New Orleans/);
assert.match(explain(1982,"CHI","MIN").text,/nine|9/);
assert.equal(explain(1982,"CHI","MIN").rows.length,1);
assert.match(explain(1987,"CHI","GB").text,/15|fifteen/i);
assert.ok(!explain(1987,"CHI","GB").sources.some(url=>url.endsWith("/1982")),"1982 strike page cannot document 1987");
assert.equal(archiveRotationModel(example(1995,"CHI","GB"),{...rules,exceptions:null}).category,"unclassified");
const early = season(1920);
assert.deepEqual(archiveRotationModel(early.context(early.games[0]),rules).groups,[]);
const title = season(1932);
const decider = archiveRotationModel(title.context(title.games.at(-1)),rules);
assert.equal(decider.category,"decider");
assert.match(decider.text,/Portsmouth Spartans/);
assert.match(decider.text,/title/);
assert.equal(archiveRotationModel(title.context(title.games.find(g=>g.away==="CHI"&&g.home==="DET")),rules).category,"unclassified");
const playoffs = season(1982);
assert.match(archiveRotationModel(playoffs.context(playoffs.games.at(-1)),rules).text,/eight|8/);
assert.equal(explain(2022,"CIN","BUF","DIV").category,"postseason");
assert.equal(explain(2022,"CIN","BUF","DIV").rows.length,1);
assert.equal(explain(2022,"PIT","BUF").category,"conference_rotation");
const current = example(2022,"PIT","BUF");
assert.equal(archiveRotationModel({...current,games:[current.game]},rules).category,"unclassified");
assert.equal(archiveRotationModel(current,null).category,"unclassified");
assert.deepEqual(archiveRotationModel(current,null).groups,["AFC North","AFC East"]);

// Match every category count against the existing independent Python season
// audit, including the 2002 transition and the unplayed 2022 BUF–CIN fixture.
for (let year=1920;year<=2022;year++) {
  const {games,context} = season(year);
  const counts = {};
  for (const g of games) {
    const result = archiveRotationModel(context(g),rules);
    assert.ok(result.rows.includes(g),g.id);
    assert.equal(result.groups.length>0,year>=1933,g.id);
    assert.ok(result.sources.length>=2,g.id);
    if (year<2002) assert.doesNotMatch(result.text,/rotation|17th|standings slot/i,g.id);
    if (g.round!=="REG") assert.equal(result.category,"postseason",g.id);
    else counts[result.category] = (counts[result.category] ?? 0)+1;
  }
  if (year>=2002) assert.deepEqual(counts,audit[year].formulaSlots,String(year));
}
console.log("Archive rotation checks passed for original divisions, expansion, strike seasons, playoffs and 2002–22 opponent slots.");
