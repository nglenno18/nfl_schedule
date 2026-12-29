import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {periodPhoto,periodViews} from "../js/venue-evidence.js";
import {normalize} from "../js/results.js";

assert.match(periodPhoto("wrigley-field",1940)?.caption??"",/1930–45/);
assert.match(periodPhoto("wrigley-field",1939).caption,/1939/);
assert.match(periodPhoto("wrigley-field",1950).caption,/1950/);
assert.equal(periodPhoto("wrigley-field",1960),undefined);
assert.equal(periodPhoto("briggs-stadium",1935),undefined);
assert.equal(periodPhoto("briggs-stadium",1940,1912,1937),undefined);
assert.match(periodPhoto("briggs-stadium",1940,1938,1960).caption,/Briggs/);
assert.equal(periodPhoto("lambeau-field",1948,1957,1964),undefined);
assert.equal(periodPhoto("lambeau-field",1948,1965,2026),undefined);
assert.equal(periodPhoto("original-city-stadium",1960,1925,1956).year,1948);
assert.equal(periodPhoto("original-city-stadium",1960),undefined);
assert.equal(periodPhoto("unknown",1940),undefined);
assert.equal(periodPhoto("miami-orange-bowl",1970),undefined);
assert.equal(periodPhoto("miami-orange-bowl",1971),undefined);
assert.match(periodPhoto("miami-orange-bowl",1970,null,null,"1971-01-17-IND-DAL").caption,/1971/);
assert.equal(periodPhoto("los-angeles-memorial-coliseum",1953,null,null,"1953-10-04-DET-LAR"),undefined);

const read=p=>JSON.parse(readFileSync(p+".json"));
const games=normalize([...Array.from({length:79},(_,i)=>read("data/history/results/"+(1920+i))).flat(),
  ...read("data/matchup-history").games],read("data/history/sites"));
const files=new Set();
for(const r of read("data/history/period-photos")){
  const eligible=games.filter(g=>g.site?.id===r.id&&g.season>=r.year&&g.season<=(r.endYear??r.year)&&(!r.gameId||g.id===r.gameId));
  assert(eligible.some(game=>periodViews(r.id,game.season,null,null,game.id).some(p=>p.file===r.file)),
    "No applicable archive game for "+r.file);
  assert(!files.has(r.file));files.add(r.file);
}
console.log(files.size,"new images matched to games. Date, same-site renames and event isolation passed.");
