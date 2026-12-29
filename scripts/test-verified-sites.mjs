// Test the same data and joins used by the schedule, archive map and playback.
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {normalize} from "../js/results.js";
import {supplement,coordinates} from "../js/stadium-history.js";
const read=f=>JSON.parse(readFileSync("data/"+f+".json"));
const registry=read("history/sites"), map=read("us-map");
const league={teamById:new Map(read("teams").teams.map(t=>[t.id,t]))};
supplement(registry.sites,read("history/venue-facts"));
const games=new Map();
for(let y=1920;y<1999;y++){
  for(const g of normalize(read("history/results/"+y),registry))games.set(g.id,g);
}
const game=id=>games.get(id);
assert.equal(game("1921-12-11-cle20-senators").site?.id,"griffith-stadium");
assert.equal(game("1921-11-20-columbus-roch").site?.name,"Bay Street Park");
assert.equal(game("1921-11-27-GB-CHI").site?.name,"Cubs Park");
assert.equal(game("1941-09-07-PIT-LAR").site?.id,"rubber-bowl");
assert.equal(game("1941-09-07-PIT-LAR").neutral,null);
assert(game("1941-09-07-PIT-LAR").venueEvidence.alternateHomeSource);
assert.equal(game("1944-09-17-brooklyn-GB").site.city.split(",")[0],"West Allis");
assert.equal(game("1947-09-28-CHI-GB").site.name,"City Stadium");
assert.equal(game("1947-09-28-CHI-GB").site.id,"original-city-stadium");
assert.equal(game("1958-10-26-PHI-GB").site.id,"lambeau-field");
assert.equal(game("1965-11-14-LAR-GB").site.id,"milwaukee-county-stadium");
assert.equal(game("1964-10-12-IND-ARI").site.city.split(",")[0],"Baltimore");
assert.equal(game("1964-10-12-IND-ARI").home,"ARI");
assert.equal(game("1939-12-03-PHI-LAR").neutral,true);
const postponed=game("1934-10-21-brooklyn-DET");
assert.equal(postponed.date,"1934-10-22");
assert.equal(postponed.scheduledDate,"1934-10-21");
assert.equal(postponed.site.name,"University of Detroit Stadium");
assert.equal(postponed.as,0);
assert.equal(postponed.hs,28);
assert(!game("1934-10-22-brooklyn-DET"));
for(const id of ["1927-10-09-yankees-cle23","1950-10-07-LAR-PHI"]){
  assert.equal(game(id).site,null);
  assert.equal(game(id).venueSource,null);
}
assert.equal(game("1920-12-05-CHI-ARI").site.name,"Cubs Park");
// Preserve the period names, including venues with no reliable map point.
assert.equal(game("1924-10-26-rock-kc24").site?.name,"Muehlebach Field");
assert.equal(game("1926-09-26-NYG-hartford").site?.name,"East Hartford Velodrome");
const rochester=game("1924-10-05-akron-roch");
assert.equal(rochester.site?.name,"Edgerton Park");
assert(!coordinates(rochester.site,map,league));
const stanford=game("1989-10-22-NE-SF");
assert.equal(stanford.site?.name,"Stanford Stadium");
assert(stanford.venueEvidence.alternateHomeSource);
assert.equal(game("1995-09-10-ATL-SF").site?.name,"3Com Park");
assert.equal(game("1997-08-31-NO-LAR").site?.name,"Trans World Dome");
for(const g of games.values())if(g.round!=="REG")assert(g.site,g.id);
const verified=Object.entries(registry.eventEvidence);
for(const [id,e] of verified){
  const g=game(id);
  assert(g?.site?.city && !g.site.id.startsWith("unlisted:"),id);
  assert(["high","medium"].includes(e.confidence),id);
  assert.equal(g.venueEvidence,e,id);
  assert.equal(g.site.referenceOnly,true,id);
  const links=[g.venueSource,...e.confirmations].map(h=>new URL(h));
  assert(links.every(l=>l.protocol==="https:"),id);
  assert(new Set(links.map(l=>l.hostname.replace(/^www\./,""))).size>=2,id);
  assert.equal(g.neutral,e.neutral??null,id);
  if(e.alternateHomeSource)assert(e.alternateHomeSource.startsWith("https://"),id);
  if(g.season>=1940&&g.season<=1969)assert(coordinates(g.site,map,league),id);
}
const priority=Array.from(games.values()).filter(g=>g.season>=1940&&g.season<=1969);
assert.equal(priority.length,2320);
assert.deepEqual(priority.filter(g=>!g.site).map(g=>g.id),["1950-10-07-LAR-PHI"]);
console.log(verified.length,"game-level venue annotations verified");
const playback=read("history/playback-index");
for(const {year,games:count,mapped,unknownVenue} of read("history/game-coverage")){
  const p=playback.years[year];
  assert.equal(p.total,count);
  assert.equal(p.unknown,unknownVenue);
  assert.equal(p.venues.reduce((n,v)=>n+(v.point?v.count:0),0),mapped,"map coverage "+year);
}
