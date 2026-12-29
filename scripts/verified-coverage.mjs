// Recount only what the application can actually display. No network or imports.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {normalize} from "../js/results.js";
import {coordinates,supplement} from "../js/stadium-history.js";
const read=f=>JSON.parse(readFileSync("data/"+f+".json"));
const registry=read("history/sites");
supplement(registry.sites,read("history/venue-facts"));
const map=read("us-map");
const league={teamById:new Map(read("teams").teams.map(t=>[t.id,t]))};
const recent=read("matchup-history").games;
const report={scope:"APFA/NFL schedule results, 1920–2022. Each participant appearance counts separately in byParticipant.",
  totals:{},regular:{},byDecade:{},byParticipant:{},media:{},venueSources:{},unknown:[],namedWithoutPoint:[]};
const add=(table,key)=>table[key]=(table[key]??0)+1;
for(let year=1920;year<=2022;year++){
  const rows=year<1999?read("history/results/"+year):recent.filter(r=>r[0]===year);
  for(const g of normalize(rows,registry)){
    const state=!g.site?"unknown":coordinates(g.site,map,league)?"mapped":"namedWithoutPoint";
    if(state!=="mapped")report[state].push(g.id);
    const groups=[report.totals,report.byDecade[Math.floor(year/10)*10]??={},
      report.byParticipant[g.away]??={},report.byParticipant[g.home]??={}];
    if(g.round==="REG")groups.push(report.regular);
    for(const t of groups){
      add(t,"games");add(t,state);
      if(g.venueEvidence)add(t,g.venueEvidence.confidence+"Additions");
    }
    if(g.venueEvidence){
      const urls=[g.venueSource,...g.venueEvidence.confirmations,g.venueEvidence.alternateHomeSource].filter(Boolean);
      for(const host of new Set(urls.map(url=>new URL(url).hostname.replace(/^www\./,""))))add(report.venueSources,host);
    }
  }
}
for(const r of read("history/period-media"))add(report.media,r.label.split(" · ")[0]);
assert.equal(report.totals.games,16492);
assert.equal(report.regular.games,15901);
assert.equal(report.totals.highAdditions+report.totals.mediumAdditions,Object.keys(registry.eventEvidence).length);
assert.equal(Object.keys(report.byParticipant).length,83);
const file="docs/verified-coverage.json",output=JSON.stringify(report,null,2)+"\n";
if(process.argv.includes("--write"))writeFileSync(file,output);
else assert.equal(readFileSync(file,"utf8"),output,"Regenerate the verified coverage report");
console.log("Verified coverage",report.totals,report.regular);
