import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {changes} from "../js/era.js";
const data=JSON.parse(readFileSync("data/history/stadium-history.json"));
const periods=JSON.parse(readFileSync("data/history/periods.json"));
for(const [id,count] of [["GB",0],["CHI",3],["akron",2]])assert.equal(changes(periods.filter(p=>p.id===id)).length,count);
assert.equal(data.teams.GB.filter(([a,b])=>a<=1994&&b>=1994).length,2);
assert.equal(data.teams.CHI.find(([a,b])=>a<=2002&&b>=2002)[2],"Memorial Stadium (Champaign)");
for(const rows of Object.values(data.teams))for(const [i,[a,b,name]] of rows.entries()){
  assert.ok(name && b>=a && (!i||rows[i-1][0]<=a));
}
import {supplement} from "../js/stadium-history.js";
const {sites}=JSON.parse(readFileSync("data/history/sites.json"));
const venues=JSON.parse(readFileSync("data/history/venue-facts.json"));
const names=Object.keys(sites);
supplement(sites,venues);
assert.equal(sites["Bellevue Field"].id,"research-bellevueparkstadium");
assert.equal(sites["Bellevue Park"].id,sites["Bellevue Field"].id);
assert.equal(names.filter(n=>sites[n].map||sites[n].point).length,207);
const kc=sites["Municipal Stadium (Kansas City, Missouri)"];
assert.equal(sites["Muehlebach Field"].id,kc.id);
assert.deepEqual(sites["Muehlebach Field"].point,kc.point);
assert.ok(sites["East Hartford Velodrome"].point);
assert.equal(sites["West Side Athletic Club"].point,null);
assert.equal(sites["West Side Athletic Club"].map,null);
assert.equal(sites["Ralph Wilson Stadium"].opened,1973);
assert.deepEqual(sites["Edward Jones Dome"].point,sites["TWA Dome"].point);
assert.notDeepEqual(sites["Original City Stadium"].id,sites["City Stadium"].id);
for(const rows of Object.values(data.teams))for(const [,,name] of rows)assert.ok(sites[name],name);
for(const [id,v] of Object.entries(venues)){
  assert.ok(Object.values(sites).some(s=>s.id===id));
  assert.ok(v.point[0]>0&&v.point[0]<960&&v.point[1]>0&&v.point[1]<600);
  assert.ok(v.source.startsWith("https://en.wikipedia.org/wiki/"));
}
console.log("Franchise changes, venue coverage, aliases and home periods passed");
import {normalize} from "../js/results.js";
const sample=["  Cubs   Park ","Wrigley Field","Original City Stadium","City Stadium",null,"Unknown Field"];
const normalized=normalize(sample.map(v=>[1925,"1925-11-01","REG","GB",0,"CHI",0,v]),{sites,events:{}});
assert.equal(normalized[0].site.id,normalized[1].site.id);
assert.equal(normalized[0].site.name,"Cubs Park");
assert.notEqual(normalized[2].site.id,normalized[3].site.id);
assert.equal(normalized[4].site,null);
assert.equal(normalized[5].site.city,undefined);
