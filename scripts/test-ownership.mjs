import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const {validateOwnership,filterHoldings,ownerConnections,franchiseConnections,coverageFor,marketFor,stakeLabel,holdingLabel,stakeForRange,holdingMapYear,eventsInRange}=await import("../js/ownership-model.js").catch(()=>({}));
assert.equal(typeof validateOwnership,"function","Ownership validation must be implemented");
const read=p=>JSON.parse(readFileSync(new URL("../data/history/"+p+".json",import.meta.url)));
const data=read("ownership"),periods=read("periods"),moves=read("moves");
assert.equal(validateOwnership(data,periods,moves),true);
const all={from:1920,to:2026,minority:true};
const control=filterHoldings(data,{from:2026,to:2026});
assert.equal(new Set(control.map(h=>h.franchise)).size,32,"All modern clubs have cited primary or community evidence as of 2026");
assert(control.every(h=>h.role==="controlling"||h.role==="community"));
assert(control.some(h=>h.owner==="packers-community"&&h.role==="community"));
const brady=filterHoldings(data,{...all,owner:"brady",minStake:5});
assert.equal(brady.length,1);assert.equal(brady[0].stake,5);
assert.equal(filterHoldings(data,{...all,owner:"brady",minStake:6}).length,0);
assert.equal(filterHoldings(data,{from:1920,to:2026,owner:"brady"}).length,0);
assert.equal(filterHoldings(data,{...all,owner:"arctos",minStake:1}).length,0,"Unknown stake is not zero or a qualifying numeric percentage");
assert.equal(filterHoldings(data,{...all,owner:"arctos",stake:"unknown"}).length,4);
assert(filterHoldings(data,{...all,kind:"corporation"}).some(h=>h.owner==="staley"));
assert(filterHoldings(data,{...all,kind:"family"}).some(h=>h.owner==="khosla"));
assert.equal(filterHoldings(data,{...all,from:1920,to:1920,owner:"brady"}).length,0);
const links=ownerConnections(data,filterHoldings(data,{...all,owner:"rosenbloom"}));
assert(links.some(l=>l.kind==="successive"&&[l.a.franchise,l.b.franchise].sort().join(",")==="IND,LAR"));
const simultaneous=ownerConnections(data,filterHoldings(data,{...all,owner:"arctos"}));
assert.equal(simultaneous.filter(l=>l.kind==="simultaneous").length,6);
const khosla=ownerConnections(data,filterHoldings(data,{...all,owner:"khosla"}));
assert(khosla.some(l=>l.kind==="successive"&&[l.a.franchise,l.b.franchise].sort().join(",")==="SEA,SF"));
const swap=franchiseConnections(data,"IND").find(e=>e.id==="swap-1972");
assert(swap&&franchiseConnections(data,"LAR").some(e=>e.id===swap.id));
assert.equal(swap.date,"1972-07-13");
assert(franchiseConnections(data,"GB").some(e=>e.type==="rescue"));
assert(franchiseConnections(data,"brooklyn").some(e=>e.type==="merger"&&e.franchises.includes("boston")));
assert.equal(marketFor(periods,"IND",1972),"Baltimore");
assert.equal(marketFor(periods,"IND",1984),"Indianapolis");
assert.equal(marketFor(periods,"CLE",1997),null,"No map position inferred through hiatus");
assert.equal(stakeLabel({stake:null}),"Stake unknown");
assert.match(holdingLabel(brady[0]),/2024-10-15/);
const inventory=coverageFor(periods,data);
assert.equal(inventory.length,new Set(periods.map(p=>p.id)).size);
assert(inventory.some(x=>x.id==="tonawanda"&&x.holdings===0));
for(const mutate of [
 d=>d.holdings[0].owner="DOES_NOT_EXIST",
 d=>d.holdings[0].franchise="DOES_NOT_EXIST",
 d=>d.holdings[0].sources=[],
 d=>d.holdings[0].start="1934-02-30",
 d=>d.holdings[0].stake=101,
 d=>d.holdings[0].end="1900",
 d=>d.events[0].sources=["missing"],
 d=>d.events.find(e=>e.move).move.to="invented place",
 d=>d.events.find(e=>e.move).type="purchase",
 d=>d.holdings.push({...d.holdings[0]}),
 d=>d.sources[Object.keys(d.sources)[0]].url="javascript:alert(1)"
]){
 const bad=structuredClone(data);mutate(bad);assert.throws(()=>validateOwnership(bad,periods,moves));
}
// A shared uncertain boundary year alone is not evidence of overlapping control.
const fixture={holdings:[{id:"a",owner:"o",franchise:"IND",start:"1953",end:"1972",asOf:"1972",role:"controlling"},{id:"b",owner:"o",franchise:"LAR",start:"1972",end:"1979",asOf:"1979",role:"controlling"}],events:[]};
assert.equal(ownerConnections(fixture,fixture.holdings)[0].kind,"indeterminate");
// A single documented snapshot can prove overlap, but cannot extend past its evidence.
const snapshots=[{id:"c",owner:"o",franchise:"IND",start:null,end:null,asOf:"2026-12-21"},{id:"d",owner:"o",franchise:"LAR",start:null,end:null,asOf:"2026-12-21"}];
assert.equal(ownerConnections({events:[]},snapshots)[0].kind,"simultaneous");
assert.equal(filterHoldings(data,{...all,from:1920,to:1920,owner:"arctos"}).length,0);

// Separate observations alone do not prove divestment.
const separate=[{id:"e",owner:"o",franchise:"IND",start:null,end:null,asOf:"2000-06-01"},{id:"f",owner:"o",franchise:"LAR",start:null,end:null,asOf:"2005-06-01"}];
assert.equal(ownerConnections({events:[]},separate)[0].kind,"indeterminate");
const rooney=ownerConnections(data,filterHoldings(data,{...all,owner:"rooney-art"}));
assert(rooney.some(l=>l.event==="rooney-sale"&&[l.a.start,l.b.start].includes("1933")));
assert(rooney.some(l=>l.event==="swap-1941"&&[l.a.start,l.b.start].includes("1941")));
const tisch=filterHoldings(data,{...all,owner:"tisch-family"})[0];
assert.equal(stakeForRange(tisch,2026,2026),null);
assert.equal(filterHoldings(data,{from:2026,to:2026,owner:"tisch-family",stake:"unknown"}).length,1);
assert.equal(filterHoldings(data,{from:2026,to:2026,owner:"tisch-family",stake:"known"}).length,0);
const badStake=structuredClone(data);
badStake.holdings.find(h=>h.owner==="brady").stakeAsOf="1920";
assert.throws(()=>validateOwnership(badStake,periods,moves));
assert.equal(marketFor(periods,"TEN",2026),"Nashville");
assert.equal(holdingMapYear({franchise:"PIT",start:"1941",end:"1943",asOf:"1942"},1920,1943,periods),1942);
const modell=filterHoldings(data,{...all,owner:"modell"});
assert.equal(modell.length,2);
assert(ownerConnections(data,modell).some(e=>e.kind==="successive"&&e.event==="modell-transfer"));
assert(franchiseConnections(data,"CLE").some(e=>e.id==="modell-transfer")&&franchiseConnections(data,"BAL").some(e=>e.id==="modell-transfer"));
assert.equal(filterHoldings(data,{from:1997,to:1997,owner:"modell"}).some(h=>h.franchise==="CLE"),false);
assert(franchiseConnections(data,"ARI").some(e=>e.date==="1972-09-02"));
assert(franchiseConnections(data,"HOU").some(e=>e.date==="2024-03-26"));
assert(eventsInRange(data.events,1932,1932).some(e=>e.id==="bidwill-purchase"));
assert(eventsInRange(data.events,1933,1933).some(e=>e.id==="bidwill-purchase"));
assert.equal(holdingMapYear(data.holdings.find(h=>h.owner==="staley"),1920,2026,periods),1920);
console.log("Ownership model, real evidence cases and invalid-data checks passed");
