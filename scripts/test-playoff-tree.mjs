// No invented participants or seed-based paths. Follow the winners of the actual games.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {normalize, postseason, roster} from "../js/results.js";
import {playoffPaths} from "../js/playoff-tree.js";
import {prepare,today} from "../js/playoffs.js";

const read = file => JSON.parse(readFileSync(new URL("../data/"+file,import.meta.url)));
const periods = read("history/periods.json"), align = read("history/alignments.json");
const modern = read("matchup-history.json").games;
const league = read("teams.json");
league.teamById=new Map(league.teams.map(t=>[t.id,t]));
let observed=0;
for (let year=1933;year<=2025;year++) {
  const teams=roster(year,periods,align);
  const group = id => teams.find(t=>t.id===id).division.split("-")[0];
  const rows=year<1999 ? read("history/results/"+year+".json") : modern.filter(g=>g[0]===year);
  const games=normalize(rows,{events:{},sites:{}}).filter(g=>g.round!=="REG");
  const rounds=postseason(games);
  const participants = new Set(games.flatMap(g=>[g.home,g.away]));
  const qualifiers=year<1967?[...participants].map(id=>({id})): [];
  const {final,wings}=playoffPaths({year,rounds,group,qualifiers});
  assert.equal(final, games.at(-1), "title game "+year);
  if(year>=1970)assert.deepEqual(wings.map(w=>w.label),["AFC","NFC"]);
  const nodes=wings.flatMap(w=>w.rounds.flatMap(r=>r.nodes));
  assert.deepEqual(new Set([final,...nodes.filter(n=>n.game).map(n=>n.game)]),new Set(games), "game coverage "+year);
  observed+=games.length;
  const expectedByes=year<1978||year===1982?0:year<1990?6:year<2020?4:2;
  assert.equal(nodes.filter(n=>n.bye).length,expectedByes,"byes "+year);
  if (year>=2010) {
    // Verify the calculated standings against played playoff games. The
    // first two seeds had a bye through 2019, then only the first did.
    const regular=year>=2023 ? read("seasons/"+year+".json").games
      : rows.filter(g=>g[2]==="REG").map(([,,,away,a,home,h])=>({away,home,result:{away:a,home:h}}));
    const P=prepare(league,{games:regular});
    const spots=year<2020?6:7;
    const seeds=new Map(["AFC","NFC"].flatMap(conf=>today(P,conf).slice(0,spots).map(r=>[r.team,r.seed])));
    assert.deepEqual(new Set(seeds.keys()),participants,"qualifiers "+year);
    // A postseason update may arrive before the next matchup is known.
    const byes=[...seeds.keys()].filter(id=>seeds.get(id)<=8-spots);
    for (let n=1;n<games.length;n++) {
      const played=games.slice(0,n);
      const partial=rounds.map(r=>({...r,games:r.games.filter(g=>played.includes(g))}));
      const pending=playoffPaths({year,rounds:partial,group,byes});
      assert.equal(pending.final,undefined);
      const shown=pending.wings.flatMap(w=>w.rounds.flatMap(r=>r.nodes));
      assert.deepEqual(new Set(shown.filter(n=>n.game).map(n=>n.game)),new Set(played));
      assert.equal(shown.filter(n=>n.bye).length,expectedByes);
      for(const {target,id} of shown) if(target)assert.ok(played.includes(target)&&[target.away,target.home].includes(id));
    }
    for(const {bye,id,game} of nodes) {
      if(bye)assert.ok(seeds.get(id)<=8-spots,"bye "+year+" "+id);
      if(game?.round==="WC")assert.equal(seeds.get(game.home)+seeds.get(game.away),9,"pairing "+year);
    }
  }
  for(const {rounds} of wings) for (const [i,{nodes}] of rounds.entries()) {
    const next=rounds[i+1]?.nodes.map(n=>n.game)??[final];
    for(const node of nodes) {
      const g=node.game;
      if (g) assert.equal(node.id, g.as>g.hs?g.away:g.home);
      assert.ok(next.includes(node.target) && [node.target.away,node.target.home].includes(node.id),"advance "+year+" "+node.id);
    }
    if(next.length===2)assert.deepEqual(nodes.map(n=>next.indexOf(n.target)),[0,0,1,1]);
  }
}
assert.equal(observed,630);
console.log("Correct championship paths for",observed,"postseason games.");
