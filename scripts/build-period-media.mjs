// Regenerate the small, link-only projection from a reviewed media catalog.
// No network requests. The research directory may live outside the app.
import {readFileSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";
const read=file=>JSON.parse(readFileSync(file,"utf8"));
const folder=process.argv.slice(2).find(arg=>!arg.startsWith("--"))??"docs/research/media";
const rows=[...read(join(folder,"logos.json")),...read(join(folder,"assets.json")),
  ...read("docs/period-media-supplement.json")];
const sites=new Set(Object.values(read("data/history/sites.json").sites).map(s=>s.id));
const held=new Set(read(join(folder,"gaps.json")).map(g=>g.assetId).filter(Boolean));
const categories={
  "team-photo":"Team photo","game-photo":"Game photo",program:"Program",ticket:"Ticket",
  uniform:"Uniform",poster:"Poster","stadium-postcard":"Stadium postcard",
  "stadium-photo":"Stadium photo",wordmark:"Wordmark reference",logo:"Logo reference"
};
const output=[];
const seen=new Set();
for(const r of rows){
  if(!categories[r.category]||held.has(r.id)||r.periodStatus==="review"||
    !["medium","high"].includes(r.confidence)||!r.availability?.mime?.startsWith("image/"))continue;
  const period=r.dateOrPeriod;
  const link={id:r.id,label:categories[r.category]+" · "+r.subject,period,
    source:r.sourcePage,credit:r.credit,rights:r.rightsId};
  if(r.gameId){
    // January postseason artifacts use the year of the season.
    assert.equal(r.gameId,[r.gameDate,...r.teams].join("-"));
    Object.assign(link,{gameId:r.gameId,start:r.season,end:r.season+1});
  }else if(r.siteId){
    if(!sites.has(r.siteId)||r.tags.includes("pre-league")||r.tags.includes("modern"))continue;
    const start=Number(period.match(/\d{4}/)?.[0]);
    // The only interval evidence currently reviewed is the 1930s–1940s
    // postcard series. Do not turn unknown dates into open-ended ranges.
    if(period.includes("–")&&period!=="circa 1930–45")continue;
    Object.assign(link,{siteId:r.siteId,start,end:period==="circa 1930–45"?1946:start+1});
  }else if(r.teams.length===1){
    const teamId=r.teams[0];
    if(r.category==="team-photo"&&/^\d{4}$/.test(period)){
      Object.assign(link,{teamId,start:+period,end:+period+1});
    }else if(r.candidateUsage){
      // Report a period-specific archive reference, never a rendering
      // preference or a claim that the design appeared on a uniform.
      Object.assign(link,{teamId,start:r.candidateUsage.start,end:r.candidateUsage.end});
    }else continue;
  }else continue;
  assert(Number.isInteger(link.start)&&link.start<link.end);
  const key=[link.label,link.start,link.end,link.gameId,link.siteId,link.teamId].join("|");
  if(seen.has(key))continue;
  seen.add(key);
  output.push(link);
}
const json="[\n"+output.map(x=>JSON.stringify(x)).join(",\n")+"\n]\n";
const target="data/history/period-media.json";
if(process.argv.includes("--check"))assert.equal(readFileSync(target,"utf8"),json);
else writeFileSync(target,json);
console.log(output.length+" source-page references");
