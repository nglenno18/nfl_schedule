import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {supplement} from "../js/stadium-history.js";
import {venueRecord} from "../js/venue-evidence.js";
const read=name=>JSON.parse(readFileSync("data/history/"+name+".json"));
const {sites,events}=read("sites"),registry=read("facility-evidence").facilities;
supplement(sites,read("venue-facts"));
for(const [game,id,lat,lon] of [
  ["1934-10-07-ARI-reds","research-corcoranfield",39.148542,-84.478504],
  ["1938-10-26-ARI-PHI","research-eriestadium",42.11139,-80.07222]
]){
  const site=sites[events[game]];
  assert.equal(site.id,id);
  assert.deepEqual(site.coordinates,[lat,lon]);
  assert.equal(site.confidence,"medium");
  assert.equal(site.precision,"facility");
  assert.equal(site.point.length,2);
  assert.equal(site.referenceOnly,true);
  assert(registry[id].sources.length>=3);
}
for(const name of ["Lakeside Park","Canisius Field","Elk's Field","Kinsley Park","Knights of Columbus Field"]){
  assert(!sites[name].point && !sites[name].map,name);
  assert(registry[sites[name].id].sources.length>=2,name);
}
const lookup=name=>venueRecord(sites[name],null,registry);
const kc=lookup("Muehlebach Field");
assert.equal(kc.opened,"1923-07-03");
assert.equal(kc.names.find(n=>n.start<=1924&&n.end>1924).name,"Muehlebach Field");
assert.equal(kc.names.find(n=>n.start<=1971&&n.end>1971).name,"Municipal Stadium");
assert.deepEqual(kc.capacity.map(c=>[c.year,c.seats]),[[1967,47000],[1971,49002]]);
for(const [name,year,seats] of [
  ["Corcoran Field",1921,3750],["Three Rivers Stadium",1970,59000],
  ["Veterans Stadium",1973,65720],["Veterans Stadium",1976,66052],
  ["Giants Stadium",1989,76891],["Foxboro Stadium",1990,60794]
])assert.equal(lookup(name).capacity.find(c=>c.year===year)?.seats,seats,name);
console.log("Historical facility pins, held locations, aliases and dated seating passed");
