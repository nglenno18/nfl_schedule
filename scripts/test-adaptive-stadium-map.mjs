import assert from 'node:assert/strict';
import {routeFrame,routeGroups} from '../js/stadium-route.js';
// A tall corridor should occupy the usable map height, not the narrower legacy
// rectangle reserved uniformly for controls that are actually in the corners.
const pins=[{point:[0,0],number:1},{point:[1,32],number:2}];
for(const w of [296,351,1120]){
 const h=320,f=routeFrame(pins,w,h);
 assert.ok(32/f.scale>=h-80, 'long corridor should fill the usable height');
 const groups=routeGroups(pins,f.cx-w*f.scale/2,f.cy-h*f.scale/2,f.scale);
 assert.equal(groups.length,2);
 assert.ok(groups.every(({x,y})=>x>=22&&x<=w-22&&y>=22&&y<=h-45));
}
// Two independent venues whose marker glyphs do not overlap remain separate.
assert.equal(routeGroups([{point:[0,0]},{point:[35,0]}],0,0,1).length,2);
console.log('Adaptive fit and collision thresholds passed');
// All current buildings except the replacement Buffalo stadium already
// have reviewed images. The prior building must never represent the new one.
const {modernVenuePhoto}=await import('../js/modern-venue-media.js');
const fs=await import('node:fs');
const teams=JSON.parse(fs.readFileSync('data/teams.json')).teams;
const facts=JSON.parse(fs.readFileSync('data/stadium-facts.json')).stadiums;
for(const team of teams){
 const name=team.stadium.name, photo=await modernVenuePhoto(name,2026,facts[name].opened);
 if(team.id==='BUF')assert.ok(photo.id==='orchard-park-2026' && photo.construction && photo.year===2025);
 else assert.ok(photo?.year<=2026 && photo.year>=facts[name].opened && photo.credit && !photo.gameId,name);
}
assert.equal((await modernVenuePhoto('Highmark Stadium',2025)).id,'orchard-park-1973');
assert.equal((await modernVenuePhoto('Tottenham Hotspur Stadium',2026)).id,'tottenham-stadium');
assert.equal(await modernVenuePhoto('Unknown stadium',2026),undefined);
assert.equal(await modernVenuePhoto('SoFi Stadium',2019),undefined);
assert.equal((await modernVenuePhoto('Highmark Stadium',2026)).id,'orchard-park-2026');
console.log('Current building/date safety, verified photos and neutral-site aliases passed');

for(let y=2023;y<=2026;y++){
 const games=JSON.parse(fs.readFileSync('data/seasons/'+y+'.json')).games;
 for(const g of games.filter(g=>g.venue?.name)){
   const photo=await modernVenuePhoto(g.venue.name,y);
   assert.ok(photo?.year<=y && photo.credit && photo.sourcePage,g.venue.name+' '+y);
 }
}
console.log('All explicitly assigned modern neutral venues have a dated reference');
// Full route should identify Wisconsin even when some sites omit the state.
const {routeGeography}=await import('../js/stadium-route.js');
const contextual=[
 {point:[615,160],site:{city:'Green Bay, WI'}},
 {point:[620,192],site:{city:'Milwaukee, WI'}},
 {point:[619,193],site:{city:'West Allis'}}
];
assert.equal(routeGeography(contextual,{left:610,top:150,scale:.2,w:330,h:330}),'Wisconsin');
assert.equal(routeGeography(contextual,{left:614,top:159,scale:.006,w:330,h:330}),'Green Bay, WI');
assert.equal(routeGeography(contextual,{left:500,top:99,scale:.01,w:330,h:330}),'Near Green Bay, WI');
console.log('Geographic context follows overview, city zoom and pan');
// A documented return to a prior building remains a movement, without
// allocating a new stadium number or inventing a trip across an evidence gap.
const {stadiumRoute}=await import('../js/stadium-route.js');
const a={id:'a',city:'A'},b={id:'b',city:'B'},c={id:'c',city:'C'};
const route=stadiumRoute([
 {a:2000,b:2000,site:a,point:[1,1]},
 {a:2001,b:2001,site:b,point:[3,3]},
 {a:2002,b:2002,site:a,point:[1,1]},
 {a:2003,b:2003,site:c,point:[4,4]}
],2,true);
assert.equal(route.total,3);
assert.deepEqual(route.legs.map(([a,b])=>[a.number,b.number]),[[1,2],[1,3]]);
assert.deepEqual(route.returnLegs.map(([a,b])=>[a.number,b.number]),[[2,1]]);
console.log('Documented return movements retain building numbering');
// Test the asynchronous photo attachment at the DOM boundary without a
// browser or third-party network. Verify no stale/missing image gets space.
const {attachModernVenuePhoto}=await import('../js/modern-venue-media.js');
class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.isConnected=true;}
 append(...nodes){for(const n of nodes){this.children.push(n);if(typeof n==='object')n.parentElement=this;}}
 prepend(n){this.children.unshift(n);n.parentElement=this;}
 after(n){const p=this.parentElement;p.children.splice(p.children.indexOf(this)+1,0,n);n.parentElement=p;}
 remove(){if(this.parentElement)this.parentElement.children.splice(this.parentElement.children.indexOf(this),1);}
}
globalThis.document={createElement:tag=>new Element(tag)};
const card=new Element('details'),summary=new Element('summary'),stats=new Element('div');
card.append(summary,stats);
await attachModernVenuePhoto(card,'Lambeau Field',2026,{summary});
assert.equal(summary.children[0].className,'modern-venue-thumb');
assert.equal(card.children[1].className,'modern-venue-photo');
assert.ok(card.children[1].children[1].textContent.includes('Reference')||card.children[1].children[1].textContent.includes('reference'));
assert.equal(card.children[2],stats);
const missing=new Element('div');
await attachModernVenuePhoto(missing,'Unknown stadium',2026);
assert.equal(missing.children.length,0);
missing.isConnected=false;
await attachModernVenuePhoto(missing,'Lambeau Field',2026);
assert.equal(missing.children.length,0);
summary.children[0].onerror();
assert.equal(summary.children.length,0);
card.children[1].children[0].onerror();
assert.equal(card.children[1],stats);
console.log('Lazy photo attachment, expansion position and failed image cleanup passed');
