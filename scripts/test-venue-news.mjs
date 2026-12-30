import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {venueHeadlines} from "../js/venue-news.js";

const read=file=>JSON.parse(readFileSync(file,"utf8"));
const news=read("data/history/venue-news.json");
const packet=read("docs/franchise-stories-01.json");
const {teams}=read("data/history/stadium-history.json");
const {sites}=read("data/history/sites.json");
const ids=(...args)=>venueHeadlines(news,...args).map(row=>row.id);
assert.deepEqual(ids("brooklyn","ebbets-field",1939),["sale","partners","telecast","safety","tigers44"]);
assert.deepEqual(ids("brooklyn","ebbets-field",1939,"1939-10-22-PHI-brooklyn"),["sale","partners","safety","tigers44"]);
assert.deepEqual(ids("dayton","triangle-park",1920),["triangle"]);
assert.deepEqual(ids("dayton","triangle-park",1926),[]);
assert.deepEqual(ids("CHI","wrigley-field",1924),[]);
assert.deepEqual(ids("CHI","wrigley-field",1969),["baugh"]);
assert.deepEqual(ids("joint43","forbes-field",1943),["steagles"]);
assert.deepEqual(ids("joint44","forbes-field",1944),["cardpitt"]);
assert.deepEqual(ids("joint45","fenway-park",1945),["joint"]);
assert.deepEqual(ids("joint45","yankee-stadium",1945),["joint"]);
assert.deepEqual(ids("boston","fenway-park",1944),[]);
assert.deepEqual(ids("WAS","ebbets-field",1940),[]);
assert.deepEqual(ids("GB","lambeau-field",1992),[]);
assert.deepEqual(venueHeadlines(null,"brooklyn","ebbets-field",1939),[]);
const seen=new Set();
for(const {team,site,start,end,id,title} of news.links){
  const key=[team,site,id].join("/");
  assert.ok(!seen.has(key)&&title,key);
  seen.add(key);
  assert.ok(teams[team].some(([a,b,name])=>sites[name].id===site&&a===start&&b===end));
  const story=news.stories[id];
  const original=packet.events.find(e=>e.id===id);
  assert.ok(original.participants.includes(team));
  const year=Number(story.date.slice(0,4));
  assert.ok(start<=year&&year<=end);
  for(const field of ["date","gameId","text","why","after","detail","sources"])assert.deepEqual(story[field],original[field]);
  assert.ok(!("note" in story)&&!("media" in story)&&story.sources.length);
  for(const ref of story.sources){
    const {url,credit}=news.sources[ref];
    assert.equal(new URL(url).protocol,"https:");
    assert.equal(url,packet.sources[ref].url);
    assert.equal(credit,packet.sources[ref].credit);
  }
}
assert.equal(seen.size,21);
assert.equal(Object.keys(news.stories).length,17);
console.log("Verified 17 sourced stories, 21 stadium links, repeated tenures and selected-game exclusions");
