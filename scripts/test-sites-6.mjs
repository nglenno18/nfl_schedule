// Run from repo root. These are venue-only claims, even when a source reverses teams.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {normalize} from "../js/results.js";
import {coordinates,supplement} from "../js/stadium-history.js";
const read=name=>JSON.parse(readFileSync("data/"+name+".json"));
const r=read("history/sites"),map=read("us-map");
supplement(r.sites,read("history/venue-facts"));
const league={teamById:new Map(read("teams").teams.map(t=>[t.id,t]))};
const games=new Map();
for(let season=1920;season<=1998;season++){
  for(const g of normalize(read("history/results/"+season),r))games.set(g.id,g);
}
const check=(id,name,awayScore,homeScore)=>{
  const g=games.get(id);
  assert.deepEqual([g.site?.name,g.as,g.hs],[name,awayScore,homeScore],id);
  if(name){
    assert.equal(g.site.referenceOnly,true);
    const links=[g.venueSource,...g.venueEvidence.confirmations];
    assert(new Set(links.map(url=>new URL(url).hostname)).size>=2);
    assert.equal(!!coordinates(g.site,map,league),name!=="Loyola Stadium");
  }
  return g;
};
assert.equal(check("1922-12-03-GB-racine","Athletic Park",14,0).neutral,true);
check("1923-12-09-oorang-louisville","Parkway Field",19,0);
assert(check("1926-12-12-CHI-pottsville","Wrigley Field",9,7).venueEvidence.designationDisputed);
check("1927-11-27-cle23-ARI","Soldier Field",32,7);
check("1929-11-28-ARI-CHI","Comiskey Park",40,6);
check("1931-09-18-cle31-CHI","Loyola Stadium",0,21);
assert(check("1931-11-15-cle31-DET","Redland Field",6,14).venueEvidence.alternateHomeSource);
check("1934-11-29-GB-ARI","Wrigley Field",0,6);
check("1950-10-07-LAR-PHI",undefined,20,56);
const lions=[...games.values()].filter(g=>g.home==="DET"&&g.season===1975);
assert.equal(lions.length,7);
for(const g of lions){
  assert.equal(g.site.id,"pontiac-silverdome");
  assert.equal(g.site.name,"Pontiac Stadium");
}
check("1983-10-02-SEA-CLE","Cleveland Municipal Stadium",24,9);
check("1986-11-02-CLE-IND","Hoosier Dome",24,9);
check("1990-10-21-LV-LAC","Jack Murphy Stadium",24,9);
check("1996-11-24-GB-LAR","Trans World Dome",24,9);
check("1998-11-29-JAX-CIN","Cinergy Field",34,17);
assert.deepEqual([...games.values()].filter(g=>g.season>=1970&&!g.site).map(g=>g.id),[]);
console.log("Historical game venue adjudications passed");
