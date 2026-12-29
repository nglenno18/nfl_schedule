import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {coordinates,supplement} from "../js/stadium-history.js";
import {stadiumRoute,routeGroups,routeFrame} from "../js/stadium-route.js";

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
assert.deepEqual(renamed.pins[7],{a:1965,b:2026,site:gb[8].site,point:gb[8].point,index:8,number:8,selected:true});
assert.equal(early.pins[7].index,7);
const chicago=stadiumRoute(stops("CHI"),5,true);
assert.deepEqual(legs(chicago),[[1,2],[2,3],[3,4]]);
assert.equal(chicago.pins[2].index,5);
assert.equal(chicago.pins[2].selected,true);

// Gaps break the sequence. The map cannot assign a location to Canton.
assert.deepEqual(stadiumRoute(stops("canton"),0,false),{pins:[],legs:[],number:1,total:1});
const sample=[gb[3],gb[0],{...gb[1],point:null},gb[2],gb[4]];
const missing=stadiumRoute(sample,2,true);
assert.deepEqual(missing.pins.map(p=>p.index),[1,3,0,4]);
assert.ok(missing.pins.every(p=>!p.selected));
assert.deepEqual(legs(missing),[[3,4],[4,5]]);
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

// Automatic local framing must never zoom out beyond Fit. Check every
// documented, mappable selection and the full journey on phone and desktop.
for(const id of Object.keys(teams)){
  const rows=stops(id);
  for(const [i,{point}] of rows.entries()){
    if(!point)continue;
    const {pins}=stadiumRoute(rows,i,id==="GB"||id==="CHI");
    for(const [w,h] of [[296,242],[351,242],[1120,355],[296,315],[351,315],[1120,425]]){
      const overview=routeFrame(pins,w,h);
      const local=routeFrame(pins,w,h,point);
      assert.ok(local.scale<=overview.scale,`${id} stop ${i} at ${w}`);
      for(const frame of [overview,local]){
        const {cx,cy,scale}=frame;
        const groups=routeGroups(pins,cx-w*scale/2,cy-h*scale/2,scale);
        for(const {x,y,pin} of groups){
          if(frame===local&&!pin.selected)continue;
          assert.ok(x>=22&&x<=w-22&&y>=22&&y<=h-45);
          assert.ok(y>=166||x<=w-75);
          assert.ok(y>=98||x>=162, `${id} stop ${i}: ${x},${y}`);
        }
      }
    }
  }
}
// A location outside the map still has a place in the franchise history.
const rams=stops("LAR");
const sofi=stadiumRoute(rams,rams.findIndex(s=>s.site.name==="SoFi Stadium"),false);
assert.equal(sofi.pins.find(pin=>pin.selected).number,11);
assert.equal(sofi.total,12);
const london=stadiumRoute(rams,rams.findIndex(s=>s.site.name==="Wembley Stadium"),false);
assert.equal(london.number,9);
assert.ok(!london.pins.some(p=>p.selected));
console.log("Archive-wide stadium framing and first-use numbering passed");
