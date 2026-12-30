// Run at repo root. A reference photo is never a coverage claim.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parkSource} from "../js/packers-ballparks.js";
import * as archive from "../js/venue-evidence.js";
import {normalize} from "../js/results.js";
import {reviewedPhotos} from "../js/period-photos.js";

const read=path=>JSON.parse(readFileSync("data/"+path+".json"));
const sites=read("history/sites");
const games=year=>normalize(year<1999 ? read("history/results/"+year) :
  read("matchup-history").games.filter(g=>g[0]===year),sites);
const view=(...args)=>archive.displayViews(...args).find(p=>p.kind!=="program");
const chicago="soldier-field";
assert.equal(view(chicago,1981)?.year,1988,"Missing 1981 Soldier Field reference");
for(const year of [1981,1990,1991,1992,1993,1994,1995,1996,1997,1998,1999]){
  const home=games(year).filter(g=>g.site?.id===chicago);
  assert(home.length>=8);
  for(const game of home){
    const photo=view(chicago,year,null,null,game.id);
    assert.equal(photo.year,year<=1991?1988:1994);
    assert.equal(!!photo.reference,year<1994);
    assert.equal(archive.periodViews(chicago,year,null,null,game.id).length,year<1994?0:1);
    assert.match(photo.caption,year<=1991?/Oct 1988/:/World Cup.*1994/);
  }
}
assert.equal(view(chicago,2002),undefined);
assert.equal(view(chicago,2015).year,2014);
assert.equal(view(chicago,2003).year,2003);
assert.equal(view(chicago,2003,1971,2001).year,1988,"Use the selected timeline stop");
assert.equal(view(chicago,undefined),undefined);
assert.equal(view("orchard-park-2026",2026),undefined);
assert.equal(view("pontiac-silverdome",1981),undefined);
assert.equal(view("tiger-stadium-(lsu)",2005),undefined);
assert.equal(view("lambeau-field",1981),undefined);
assert.match(parkSource("lambeau-field",1981)[2],/1974/);
assert.equal(view("lambeau-field",1995,null,null,"1995-11-12-CHI-GB").gameId,"1995-11-12-CHI-GB");
assert.equal(view("lambeau-field",1995).year,1998,"A game photo must stay with that game");
assert.match(view("tampa-stadium",1981).caption,/1976–79/);
assert.equal(view("tampa-stadium",1979).reference,undefined);
assert.equal(view("original-city-stadium",1944).year,1948);
assert.equal(view("wrigley-field",1921).kind,undefined,"Skip illustrations as substitutes");
const program=archive.displayViews("lambeau-field",1965,null,null,"1966-01-02-CLE-GB");
assert.equal(program[0].kind,"program");
assert.equal(program.length,1,"Do not pair a 1965 program with the 1998 exterior");
assert.match(parkSource("lambeau-field",1965)[2],/1965/);
assert(!reviewedPhotos.some(p=>p.reference));
const bears=games(1981).filter(g=>g.home==="CHI"||g.away==="CHI");
assert.equal(bears.filter(g=>view(g.site.id,g.season,null,null,g.id)).length,14);
assert.equal(bears.filter(g=>view(g.site.id,g.season,null,null,g.id)||parkSource(g.site.id,g.season)).length,15);
for(const year of [2001,2002]){
  assert.equal(view("lambeau-field",year),undefined,"Do not show the completed facade during construction");
  assert.match(parkSource("lambeau-field",year)[2],/Reconstruction/);
}
assert.equal(bears.filter(g=>archive.periodViews(g.site.id,g.season,null,null,g.id).length).length,1);
console.log("Reference selection passed for 1981 and all 1990s Soldier Field seasons, distinct stadiums, exact games and coverage");
