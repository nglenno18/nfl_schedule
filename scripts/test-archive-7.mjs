import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {periodPhoto,periodViews} from "../js/venue-evidence.js";

const views=(id,season,game)=>periodViews(id,season,null,null,game);
const title=views("lambeau-field",1965,"1966-01-02-CLE-GB");
assert.equal(title[0]?.kind,"program");
assert.match(title[0].caption,/1966/);
assert.equal(periodPhoto("lambeau-field",1965),undefined);
assert.equal(periodPhoto("lambeau-field",1966,null,null,"1966-01-02-CLE-GB"),undefined);
assert.equal(views("lambeau-field",1965,"1965-11-21-MIN-GB").length,0);
assert.equal(views("wrigley-field",1944,"1944-11-05-GB-CHI").length,2);
assert.match(views("wrigley-field",1944,"1944-11-05-GB-CHI")[1].caption,/1930–45/);
assert.equal(views("wrigley-field",1944)[0].gameId,undefined);
assert.equal(views("wrigley-field",1944,"1944-11-05-GB-CHI")[0].kind,"program");
assert.equal(views("original-city-stadium",1955,"1955-09-25-DET-GB")[0].kind,"program");
assert.equal(views("lambeau-field",1955,"1955-09-25-DET-GB").length,0);
assert.match(views("lambeau-field",1995,"1995-11-12-CHI-GB")[0].credit,/David Wilson/);
assert.equal(views("lambeau-field",1995).length,0);
assert.match(views("research-frankfordstadium",1926)[0].caption,/192/);
assert.equal(views("research-frankfordstadium",1930).length,0);
const rows=JSON.parse(readFileSync("data/history/period-photos.json"));
for(const row of rows.filter(r=>r.kind==="program")){
  assert(row.gameId);
  assert.match(row.caption,/Program/i);
  assert(views(row.id,row.year,row.gameId).some(p=>p.file===row.file));
  assert(!views(row.id,row.year).some(p=>p.file===row.file));
  assert(!periodViews(row.id,2026,1920,2000).some(p=>p.file===row.file));
}
assert.equal(views("wrigley-field",1922)[0].kind,"illustration");
assert.equal(periodPhoto("caesars-superdome",2024,2011,2020),undefined);
const holds=JSON.parse(readFileSync("docs/period-photo-holds-7.json"));
for(const row of holds){
  assert(row.status==="hold"&&row.reason);
  assert(!rows.some(r=>r.file===row.file),"Held image is in the display register");
}
console.log("Game-only programs, January championships, date boundaries and second views passed.");
