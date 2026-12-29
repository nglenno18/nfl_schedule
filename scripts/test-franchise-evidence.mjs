import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {absenceReason} from "../js/franchise-highlights.js";
const read=key=>JSON.parse(readFileSync("data/history/"+key+".json"));
const periods=read("periods"),links=read("links"),evidence=read("franchise-evidence");
const ids=new Set(periods.map(p=>p.id));
const reason=(id,year)=>absenceReason(id,year,periods.filter(p=>p.id===id),links,evidence);
assert.match(reason("LAR",1943).text,/World War II/);
assert.match(reason("louisville",1925).text,/unknown|unconfirmed/);
assert.match(reason("minn",1927).text,/Marines/);
assert.match(reason("colts50",1951).text,/1951/);
assert.equal(reason("PIT",1944).related,"joint44");
assert.equal(reason("brooklyn",1945).related,"joint45");
assert.equal(reason("CLE",1998).related,"BAL");
assert.match(reason("rock",1926).text,/1926/);
assert.doesNotMatch(reason("rock",1926).text,/1927/);
assert.match(reason("rock",1927).text,/1927/);
assert.match(reason("akron",1928).text,/unknown/);
assert.equal(reason("GB",1920).title,"Not yet in the league");
assert.match(reason("NE",1959).text,/AFL/);
const {events,absences,departures,sources}=evidence;
assert(events.some(e=>e.date==="1959-11-22"&&e.participants.includes("NE")&&e.text.includes("November 23")));
assert(!events.some(e=>e.date==="1944-04-21"||e.date==="1944-04-22"));
assert(!events.some(e=>e.type==="franchise"&&["cle23","kc24","CIN"].includes(e.participants[0])));
assert.equal(events.filter(e=>e.type==="first-league-game").length,21);
for(const [id,date,phrase] of [
  ["GB","1923","Green Bay Football Corporation"],["GB","1935","Packers, Inc."],
  ["LAR","1946-01-11","Reeves"],["LAR","1946-03-21","Washington"],["LAR","1948","Gehrke"],
  ["KC","1963-02-08","conditional"],["IND","1984-03-28","March 29"]
]){
  const row=events.find(e=>e.date===date&&e.participants.includes(id)&&e.text.includes(phrase));
  assert(row?.sources.length>=2,id+" "+date);
}
const keys=new Set();
for(const item of [...events,...absences,...departures]){
  assert(item.text&&item.sources.length);
  for(const key of item.sources){
    keys.add(key);
    assert(key.startsWith("franchise:"));
    assert.equal(new URL(sources[key].url).protocol,"https:");
    assert(sources[key].credit&&sources[key].use);
  }
  for(const id of item.participants??[item.id])assert(ids.has(id),id);
  if(item.related)assert(ids.has(item.related));
}
assert.equal(Object.keys(sources).length,keys.size);
for(const e of events){
  assert(e.title&&e.confidence==="high");
  assert(/^\d{4}(-\d{2}(-\d{2})?)?$/.test(e.date));
  if(e.gameId){
    const year=Number(e.date.slice(0,4));
    const rows=year<1999?read("results/"+year):JSON.parse(readFileSync("data/matchup-history.json")).games;
    assert(rows.some(g=>[g[1],g[3],g[5]].join("-")===e.gameId&&
      [g[3],g[5]].includes(e.participants[0])&&e.text.includes(g[4]+"–"+g[6])));
  }
}
for(const g of absences){
  assert(g.start<g.end);
  for(let y=g.start;y<g.end;y++){
    assert(!periods.some(p=>p.id===g.id&&p.start<=y&&y<p.end));
    assert.equal(reason(g.id,y).text,g.text);
  }
}
for(const d of departures){
  assert(d.start>=Math.max(...periods.filter(p=>p.id===d.id).map(p=>p.end)));
  assert.equal(reason(d.id,d.start).text,d.text);
}
console.log(events.length,"timeline events,",absences.length,"intervals,",departures.length,"departures,",keys.size,"sources");
import {franchiseEvents} from "../js/franchise-highlights.js";
for(const id of ids){
  const highlights=franchiseEvents(id,links,evidence);
  assert(highlights.length,id);
  for(const h of highlights)assert(!h.related?.includes(id));
}
assert.equal(franchiseEvents("CLE",links,evidence).filter(e=>e.year===1996).length,1);
assert(franchiseEvents("joint43",links,evidence).some(e=>e.related.includes("PIT")&&e.related.includes("PHI")));
assert(franchiseEvents("akron",links,evidence).some(e=>e.date==="1921-04-30"));
assert(franchiseEvents("colts50",links,evidence).some(e=>e.year===1951));
assert(franchiseEvents("rock",links,evidence).some(e=>e.year===1926));
assert(franchiseEvents("PIT",links,null).some(e=>e.related.includes("joint44")));
// Withdrawal and acquisition dates can precede the first missing season.
const timeline=id=>franchiseEvents(id,links,evidence);
assert.equal(timeline("reds").filter(e=>e.year===1935).length,0);
assert.equal(timeline("reds").filter(e=>e.date==="1934-11-06"&&e.related.includes("gunners")).length,1);
assert.match(reason("reds",1935).text,/November 6, 1934/);
assert(timeline("gunners").some(e=>e.year===1935&&e.title==="Franchise forfeited"));
for(const [id,year] of [["tigers",1920],["heralds",1920],["texans",1952]]){
  assert(timeline(id).some(e=>e.year===year&&e.title===reason(id,year+1).title));
}
for(const d of departures){
  assert(d.eventDate&&Number(d.eventDate.slice(0,4))<=d.start);
  assert.equal(timeline(d.id).filter(e=>e.date===d.eventDate&&
    (d.eventType?e.type===d.eventType:e.title===d.title)).length,1,d.id);
}
assert(timeline("bulldogs").some(e=>e.date==="1952-01-19"));
assert(timeline("bulldogs").some(e=>e.date==="1952-01-24"));
for(const id of ["ARI","PIT","joint44"]){
  const events44=timeline(id).filter(e=>e.year===1944);
  assert.deepEqual(events44.map(e=>e.type),["combination","separation"],id);
  assert.equal(events44[0].date,"1944");
  assert.equal(events44[0].related.length,2);
}
assert.equal(franchiseEvents("joint44",links,null).length,1);
