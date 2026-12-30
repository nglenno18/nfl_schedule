// Game links must not change the score, venue or team identities in an archive row.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {normalize} from "../js/results.js";
import {gameStories} from "../js/franchise-highlights.js";

const read=path=>JSON.parse(readFileSync(path,"utf8"));
const data=read("data/history/game-stories.json");
const research=read("docs/franchise-stories-01.json");
const franchise=read("data/history/franchise-evidence.json");
const sites=read("data/history/sites.json");
const recent=read("data/matchup-history.json").games;
const debuts=franchise.events.filter(e=>e.gameId);
const direct=research.events.filter(e=>e.gameId);
assert.equal(debuts.length,21);
assert.equal(direct.length,7);
assert.deepEqual(data.events.map(e=>e.gameId),direct.map(e=>e.gameId));
const keys=new Set();
const index=gameStories(franchise,data);
assert.equal(gameStories(franchise,null).size,debuts.length);
assert.equal(gameStories(null,data).size,direct.length);
for(const event of [...debuts,...data.events]){
  const year=Number(event.date.slice(0,4));
  const rows=year<1999?read("data/history/results/"+year+".json"):recent.filter(g=>g[0]===year);
  const game=normalize(rows,sites).find(g=>g.id===event.gameId);
  assert.ok(game,event.gameId);
  assert.equal(game.date,event.date);
  assert.ok(game.site?.id);
  assert.ok(!keys.has(game.id),"One story container per game");
  keys.add(game.id);
  assert.equal(index.get(game.id).event,event);
  const original=direct.find(e=>e.gameId===event.gameId)??event;
  assert.ok(original.participants.every(team=>team===game.away||team===game.home));
  for(const key of ["title","text","why","after","detail","sources"])assert.deepEqual(event[key],original[key]);
  for(const key of event.sources){
    const source=index.get(game.id).sources[key];
    assert.ok(source.credit);
    assert.equal(new URL(source.url).protocol,"https:");
  }
}
assert.equal(index.size,keys.size);
assert.ok(!index.has("2000-09-17-PHI-GB"));
assert.ok(!index.has("1940-11-17-CHI-WAS"),"Related games do not inherit the championship story");
console.log("Verified",keys.size,"same-day game stories against the archive and citations");
