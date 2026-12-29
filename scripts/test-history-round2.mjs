import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {normalize} from "../js/results.js";
import {supplement} from "../js/stadium-history.js";
const read=f=>JSON.parse(readFileSync("data/history/"+f+".json"));
const sites=read("sites");
supplement(sites.sites,read("venue-facts"));
const games=normalize(read("results/1940"),sites);
assert.equal(games.length,56);
assert.equal(games.filter(g=>g.site&&g.venueSource).length,56);
assert.equal(games.find(g=>g.id==="1940-09-22-CHI-GB").site.name,"Original City Stadium");
assert.equal(games.find(g=>g.id==="1940-11-24-GB-DET").site.name,"University of Detroit Stadium");
assert.notEqual(sites.sites["Original City Stadium"].id,sites.sites["City Stadium"].id);
assert.equal(games.filter(g=>g.site?.point||g.site?.map).length,56);
const season1926=normalize(read("results/1926"),sites);
assert.equal(season1926.length,116);
assert.equal(season1926.filter(g=>g.site&&g.venueSource).length,105);
assert.equal(season1926.filter(g=>!g.site).length,11);
assert.equal(season1926.find(g=>g.id==="1926-10-17-CHI-ARI").site,null);
console.log("Round 2 venue evidence passed");
import {absenceReason} from "../js/franchise-highlights.js";
const periods=read("periods"), links=read("links");
const reason=(id,year)=>absenceReason(id,year,periods.filter(p=>p.id===id),links);
assert.match(reason("GB",1920).text,/Joined the league in 1921/);
assert.match(reason("LAR",1943).text,/World War II/);
assert.equal(reason("PIT",1943).related,"joint43");
assert.equal(reason("ARI",1944).related,"joint44");
assert.equal(reason("CLE",1997).related,"BAL");
assert.equal(reason("canton",1924).related,"cle23");
assert.equal(reason("frankford",1932).title,"Franchise folded");
assert.match(reason("akron",1940).text,/reason.*not established/);
assert.equal(normalize(read("results/1941"),sites).filter(g=>g.round==="POST"&&g.site?.name==="Wrigley Field"&&g.venueSource).length,2);
console.log("Round 2 inactivity and 1941 postseason evidence passed");
// Round 3 game-specific research. Same-named sites in different cities stay separate.
for(const [id,venue] of Object.entries({
  "1952-11-27-CHI-texans":"Rubber Bowl",
  "1957-12-08-CHI-ARI":"Comiskey Park",
  "1959-12-06-PIT-CHI":"Wrigley Field",
  "1960-11-20-DET-CHI":"Wrigley Field",
  "1962-12-16-MIN-IND":"Memorial Stadium",
  "1969-10-05-IND-ATL":"Grant Field",
  "1969-10-05-GB-MIN":"Memorial Stadium (Minneapolis)"
})){
  const g=normalize(read("results/"+id.slice(0,4)),sites).find(g=>g.id===id);
  assert.equal(g.site?.name,venue);
  assert.ok(g.venueSource&&g.site.point);
}
assert.notEqual(sites.sites["Memorial Stadium"].id,sites.sites["Memorial Stadium (Minneapolis)"].id);
