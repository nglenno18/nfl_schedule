import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { archiveGames, matchupModel, priorMeetings, reason } from "../js/matchup.js";
const read = file => JSON.parse(readFileSync(new URL("../data/" + file, import.meta.url)));
const league = read("teams.json");
league.divisionById = new Map(league.divisions.map(d => [d.id,d]));
league.teamById = new Map(league.teams.map(t => [t.id,t]));
const seasons = read("seasons/index.json").seasons.map(e => read("seasons/"+e.file));
const model = (away,home) => matchupModel(league,{away,home},seasons);
for (const [a,b,step] of [["CHI","SEA",3],["CHI","KC",4],["CHI","GB",1]]) {
  const { guaranteed, conditional } = model(a,b);
  assert.equal(guaranteed.length, seasons.flatMap(s=>s.games).filter(g =>
    [a,b].includes(g.home) && [a,b].includes(g.away) && (g.matchup==="division" || g.matchup.endsWith("_rotation"))).length);
  const years = [...new Set(guaranteed.map(g=>g.season))];
  assert.ok(years.length >= 3);
  years.slice(1).forEach((y,i)=>assert.equal(y-years[i],step));
  for (const g of guaranteed) {
    const source = seasons.find(s=>s.season===g.season).games.find(x=>x.id===g.id);
    assert.deepEqual([g.away,g.home],[source.away,source.home]);
    assert.deepEqual([g.away,g.home].sort(),[a,b].sort());
  }
  if (step===1) assert.equal(guaranteed.length,2*seasons.length);
  else assert.ok(conditional.some(c=>c.projected));
}
const current = seasons.find(s=>s.season===2025);
for (const g of current.games.filter(g=>/standings|17th/.test(g.matchup))) {
  const m = model(g.away,g.home);
  assert.ok(m.conditional.some(c=>c.year===2025 && c.host.teams.includes(g.home)));
  assert.ok(!m.guaranteed.some(x=>x.season===2025));
}
assert.equal(model("KC","LAC").guaranteed.find(g=>g.date==="2025-09-05").venue.name,"Arena Corinthians");
const selected = {season:2027,home:"CHI",away:"GB"};
const history = priorMeetings(selected,seasons,[]);
const year = history.filter(g=>g.season===2025);
assert.equal(year.length,3);
assert.match(reason(year[0]),/Postseason/);
assert.ok(priorMeetings(year[1],seasons,[]).every(g=>g.season<2025 || g.date<year[1].date));
const tie = {season:2010, date:"2010-10-10",away:"GB",home:"CHI",result:{away:0,home:0}};
assert.deepEqual(priorMeetings(selected,[],[tie,tie,{...tie,date:"2011-01-01",result:{}},{...tie,type:"PRE",date:"2010-08-01"}]),[tie]);
assert.match(reason({type:"PRE"}),/Preseason/);
const week18 = {season:2026,week:18,away:"PIT",home:"BAL"};
assert.ok(priorMeetings(week18,seasons,[]).some(g=>g.season===2026 && g.week<18));
const archive = archiveGames(read("matchup-history.json"));
const relocated = priorMeetings({season:2025,home:"LAR",away:"MIN"},seasons,archive)
  .filter(g=>g.round && g.season===2024);
assert.equal(relocated.length,1);
assert.equal(relocated[0].date,"2025-01-13");
assert.equal(relocated[0].venue.name,"State Farm Stadium");
for (const season of seasons) {
  for (const p of season.playoffs ?? []) {
    const match = archive.find(g=>g.season===season.season && g.round===p.round && g.home===p.home && g.away===p.away);
    assert.deepEqual(match?.result,p.result);
  }
}
console.log("Matchup data checks passed");

// Search context narrows the rotation without changing a conditional slot.
const slot = division => ({division,finish:"same"});
const projected = {season:2027,seasonStatus:"projected",type:"REG"};
const colts = {...projected,home:"CLE",away:slot("AFC-S"),matchup:"conference_standings",
  rotationPicks:["IND"],rankNotes:[{opponent:"IND",kind:"possible",estimate:"55%"}]};
const indy = matchupModel(league,colts,seasons);
assert.deepEqual(indy.selected.map(r=>[r.away,r.home,r.odds]),[["IND","CLE","55%"]]);
assert.equal(indy.guaranteed.find(g=>g.season===2029).home,"IND");
assert.equal(indy.guaranteed.find(g=>g.season===2026).home,"CLE");
assert.equal(colts.away.finish,"same");
const bears = {...projected,away:"CHI",home:slot("AFC-N"),matchup:"interconference_17th",rotationPicks:["CLE"]};
const chicago = matchupModel(league,bears,seasons);
assert.equal(chicago.selected[0].home,"CLE");
assert.equal(chicago.guaranteed.find(g=>g.season===2033).home,"CHI");
assert.equal(matchupModel(league,{...bears,rotationPicks:["CLE","BAL"]},seasons).selected.length,2);
assert.equal(matchupModel(league,{...bears,rotationPicks:undefined},seasons).selected.length,4);
assert.equal(matchupModel(league,{...colts,season:2028,rankNotes:undefined},seasons).selected[0].odds,undefined);
