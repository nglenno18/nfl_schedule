import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {coordinates,supplement} from "../js/stadium-history.js";
import {stadiumRoute,routeGroups} from "../js/stadium-route.js";

const data=name=>JSON.parse(readFileSync("data/"+name+".json"));
const {sites}=data("history/sites");
supplement(sites,data("history/venue-facts"));
const {teams}=data("history/stadium-history");
const map=data("us-map");
const league={teamById:new Map(data("teams").teams.map(team=>[team.id,team]))};
const stops=id=>teams[id].map(([a,b,name])=>{
  const site={...sites[name],name};
  return {a,b,site,point:coordinates(site,map,league)};
});
const legs=route=>route.legs.map(([a,b])=>[a.number,b.number]);

// First use, including concurrent homes and distinct fields at the same map point.
const gb=stops("GB");
const early=stadiumRoute(gb,0,true);
assert.deepEqual(early.pins.map(p=>p.site.name),[
  "Hagemeister Park","Bellevue Park","Original City Stadium","Borchert Field",
  "State Fair Park","Marquette Stadium","Milwaukee County Stadium","City Stadium"
]);
assert.deepEqual(legs(early),[[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8]]);
assert.deepEqual(early.pins.filter(p=>p.selected).map(p=>p.number),[1]);
const renamed=stadiumRoute(gb,8,true);
assert.equal(renamed.pins.length,8);
assert.deepEqual(renamed.pins[7],{site:gb[8].site,point:gb[8].point,index:8,number:8,selected:true});
assert.equal(early.pins[7].index,7);
const chicago=stadiumRoute(stops("CHI"),5,true);
assert.deepEqual(legs(chicago),[[1,2],[2,3],[3,4]]);
assert.equal(chicago.pins[2].index,5);
assert.equal(chicago.pins[2].selected,true);

// Gaps break the sequence. The map cannot assign a location to Canton.
assert.deepEqual(stadiumRoute(stops("canton"),0,false),{pins:[],legs:[]});
const sample=[gb[3],gb[0],{...gb[1],point:null},gb[2],gb[4]];
const missing=stadiumRoute(sample,2,true);
assert.deepEqual(missing.pins.map(p=>p.index),[1,3,0,4]);
assert.ok(missing.pins.every(p=>!p.selected));
assert.deepEqual(legs(missing),[[2,3],[3,4]]);
assert.deepEqual(legs(stadiumRoute([gb[0],gb[2],gb[3]],1,false)),[[2,3]]);
assert.deepEqual(legs(stadiumRoute([gb[0],{...gb[1],point:[null,0]},gb[2]],1,false)),[]);
console.log("Stadium first use, overlapping tenures, shared points, renames and gaps passed");

const overview=routeGroups(renamed.pins,0,0,.25);
assert.equal(overview.length,2);
const star=overview.find(g=>g.pin.selected);
assert.equal(star.x,gb[8].point[0]/.25);
assert.equal(star.y,gb[8].point[1]/.25);
assert.equal(overview.flatMap(g=>g.members).length,8);
const zoomed=routeGroups(renamed.pins,0,0,.004);
assert.ok(zoomed.length>overview.length);
assert.ok(zoomed.some(g=>g.members.length>1)); // Identical coordinates remain grouped.
