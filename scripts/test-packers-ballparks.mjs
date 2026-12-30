import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {normalize} from "../js/results.js";
import {supplement} from "../js/stadium-history.js";
import {venueRecord,periodViews,displayViews} from "../js/venue-evidence.js";
import {modernVenuePhoto} from "../js/modern-venue-media.js";

const read=path=>JSON.parse(readFileSync("data/"+path+".json"));
const registry=read("history/sites");
supplement(registry.sites,read("history/venue-facts"));
const home=read("history/stadium-history").teams.GB;
assert.deepEqual(home.slice(0,2),[[1921,1922,"Hagemeister Park"],[1923,1924,"Bellevue Park"]]);
const [hag,bellevue]=home.map(([,,name])=>registry.sites[name]);
const facts=read("history/facility-evidence").facilities;
const first=venueRecord(hag,undefined,facts),next=venueRecord(bellevue,undefined,facts);
assert.match(first.note,/lumber.*Bellevue Park/i);
assert.match(next.note,/Hagemeister Park/);
assert.ok(first.sources.some(link=>link.includes("when-did-packers-start-wearing-face-guards")));
assert.equal(next.parkYears[0].year,1923);
assert.deepEqual(first.parkYears.map(p=>p.year),[1919,1920,1921]);
assert.equal(first.parkYears[0].photo,undefined);
assert.match(first.parkYears[1].photo,/7a0e9dff/);
assert.match(first.parkYears[2].photo,/82bdc5ed/);
assert.match(first.parkYears[2].label,/1921–22/);
const games=[1921,1922,1923,1924].flatMap(year=>normalize(read("history/results/"+year),registry));
const at=site=>games.filter(g=>g.site?.id===site.id);
assert.equal(at(hag).length,9);
assert.equal(at(bellevue).length,12);
for(const game of at(hag)){
  const year=game.season;
  assert.equal(first.parkYears.find(p=>p.year<=year&&p.last>=year).year,1921);
  assert.equal(displayViews(hag.id,year,null,null,game.id).some(p=>p.year===1920),false);
}
assert.equal(venueRecord(registry.sites["Original City Stadium"],undefined,facts).parkYears,undefined);
const archived=[["state-fair-park",1937],["milwaukee-county-stadium",1988],["lambeau-field",2010],["lambeau-field",2020]];
for(const [id,year] of archived){
  const [photo]=periodViews(id,year);
  assert.equal(photo?.year,year,id+" "+year);
  assert.ok(!photo.kind&&!photo.gameId&&photo.archiveOnly&&photo.exactSeason);
  for(const other of [year-1,year+1])assert(!periodViews(id,other).some(p=>p.file===photo.file));
}
for(const year of [1936,1938])assert.equal(displayViews("state-fair-park",year).length,0);
for(const year of [2024,2025,2026]){
  const venue=await modernVenuePhoto("Lambeau Field",year);
  assert.equal(venue.year,year);
  assert.ok(venue.license&&!venue.gameId);
  const schedule=read("seasons/"+year).games;
  const homeGames=schedule.filter(g=>g.venue?g.venue.name==="Lambeau Field":g.home==="GB");
  assert.deepEqual(venue.eligibleGames,homeGames.map(g=>g.id));
  for(const game of homeGames)assert.equal((await modernVenuePhoto("Lambeau Field",year,0,game.id,true))?.file,venue.file);
  assert.equal(await modernVenuePhoto("Lambeau Field",year,0,"unverified",true),undefined);
}
console.log("Packers park dates, distinct photos, reuse, 9 + 12 games, archive and modern matches passed");

// Source links should work even where no image may be embedded or an
// expansion would make the default nearest photograph misleading.
const {parkSource,modernParkSource}=await import("../js/packers-ballparks.js");
const lambeau=read("seasons/2023").games.filter(g=>g.home==="GB");
assert.equal(lambeau.length,8);
for(const g of lambeau)assert.equal(modernParkSource("Lambeau Field",2023,g.id),parkSource("lambeau-field",2023));
assert.equal(modernParkSource("Lambeau Field",2023,"unverified"),undefined);
assert.equal(modernParkSource("Soldier Field",2023,lambeau[0].id),undefined);
assert.equal(modernParkSource("Lambeau Field",2024,lambeau[0].id),undefined);
const sourceRows=new Set();
for(const [a,b,name] of home){
  const id=registry.sites[name].id;
  for(let year=a;year<=Math.min(b,2023);year++){
    const source=parkSource(id,year);
    if(source){
      sourceRows.add(source);
      const [start,end,caption,url,credit]=source;
      assert(start<=year&&year<=end&&credit&&caption&&new URL(url).protocol==="https:");
    }else assert(venueRecord({id}).parkYears||periodViews(id,year).length,name+" "+year);
  }
}
assert.equal(parkSource("research-borchertfield",1925),undefined);
assert.equal(parkSource("original-city-stadium",1957),undefined);
assert.equal(parkSource("lambeau-field",1956),undefined);
assert.equal(parkSource("state-fair-park",1933),undefined);
assert.equal(parkSource("Marquette_Stadium",1951),undefined);
assert.match(parkSource("state-fair-park",1939)[2],/1939/);
assert.match(parkSource("milwaukee-county-stadium",1992)[2],/1992/);
assert.match(parkSource("milwaukee-county-stadium",1994)[2],/1994/);
assert.equal(displayViews("milwaukee-county-stadium",1975).length,0);
assert.equal(displayViews("lambeau-field",1957).length,0);
assert.equal(displayViews("milwaukee-county-stadium",1992)[0].year,1988);
console.log(sourceRows.size,"distinct dated photo references checked");
