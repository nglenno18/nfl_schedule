// Recount only what the application can actually display. No network or external data feeds.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {marks} from "./historical-marks.mjs";
import {periodViews} from "../js/venue-evidence.js";
import {normalize} from "../js/results.js";
import {coordinates,supplement} from "../js/stadium-history.js";
const read=f=>JSON.parse(readFileSync("data/"+f+".json"));
const registry=read("history/sites");
supplement(registry.sites,read("history/venue-facts"));
const map=read("us-map");
const league={teamById:new Map(read("teams").teams.map(t=>[t.id,t]))};
const recent=read("matchup-history").games;
const gameDesigns=new Set(),gameSeasons=new Set();
const dated=(team,year)=>marks.find(m=>m.id===team&&m.start<=year&&year<m.end);
const matchedFiles=new Set(),programFiles=new Set(),illustrations=new Set(),matchedSites=new Set();
const scheduled=new Map(),generalViews=new Set();
const report={scope:"APFA/NFL schedule results, 1920–2022. Each participant appearance counts separately in byParticipant.",
  imageScope:"Count each card once per category. photoEligible includes venue context, event imagery and postcards. programEligible counts exact game covers. illustrationEligible counts drawings. illustratedCards is the union of all three. Mark counts use dated catalog entries only and exclude current fallbacks and undated references. Eligibility does not measure network availability.",
  venueScope:"Count each named facility ID once across the game window. General views include dated stadium photos and postcards eligible without an event ID. The gap list excludes unnamed locations and includes venues with only event-specific imagery, programs or illustrations.",
  markScope:"The dated design catalog and datedTeamSeasons run through 2026. The game window counts only marks for actual participants through 2022.",
  totals:{},regular:{},bySeason:{},byDecade:{},byParticipant:{},media:{},venueSources:{},unknown:[],namedWithoutPoint:[]};
const add=(table,key)=>table[key]=(table[key]??0)+1;
for(let year=1920;year<=2022;year++){
  const rows=year<1999?read("history/results/"+year):recent.filter(r=>r[0]===year);
  for(const g of normalize(rows,registry)){
    const state=!g.site?"unknown":coordinates(g.site,map,league)?"mapped":"namedWithoutPoint";
    if(state!=="mapped")report[state].push(g.id);
    const views=periodViews(g.site?.id,year,null,null,g.id);
    const photos=views.filter(v=>!v.kind);
    if(g.site?.id){
      const {id,name}=g.site;
      if(!scheduled.has(id))scheduled.set(id,{id,names:[],first:year,last:year,games:0});
      const facility=scheduled.get(id);
      if(!facility.names.includes(name))facility.names.push(name);
      facility.last=year;
      facility.games++;
      if(photos.some(p=>!p.gameId))generalViews.add(id);
    }
    const drawings=views.filter(v=>v.kind==="illustration");
    for(const drawing of drawings)illustrations.add(drawing.file);
    const programs=views.filter(v=>v.kind==="program");
    for(const cover of programs)programFiles.add(cover.file);
    for(const photo of photos){
      matchedFiles.add(photo.file);
      if(photo.alternate)matchedFiles.add(photo.alternate);
      matchedSites.add(g.site.id);
    }
    const groups=[report.totals,report.bySeason[year]??={},report.byDecade[Math.floor(year/10)*10]??={},
      report.byParticipant[g.away]??={},report.byParticipant[g.home]??={}];
    if(g.round==="REG")groups.push(report.regular);
    for(const t of groups){
      add(t,"games");add(t,state);
      if(views.length)add(t,"illustratedCards");
      if(photos.length)add(t,"photoEligible");
      if(drawings.length)add(t,"illustrationEligible");
      if(programs.length)add(t,"programEligible");
      if(photos.some(p=>p.gameId))add(t,"eventPhotos");
      if(g.venueEvidence)add(t,g.venueEvidence.confidence+"Additions");
    }
    for(const team of [g.away,g.home]){
      const mark=dated(team,year);
      if(!mark)continue;
      gameDesigns.add(mark.directUrl);
      gameSeasons.add(team+"-"+year);
      add(report.byParticipant[team],"datedMarkAppearances");
      for(const table of [report.totals,report.bySeason[year],report.byDecade[Math.floor(year/10)*10]])
        add(table,"datedMarkAppearances");
      if(g.round==="REG")add(report.regular,"datedMarkAppearances");
    }
    if(g.venueEvidence){
      const urls=[g.venueSource,...g.venueEvidence.confirmations,g.venueEvidence.alternateHomeSource].filter(Boolean);
      for(const host of new Set(urls.map(url=>new URL(url).hostname.replace(/^www\./,""))))add(report.venueSources,host);
    }
  }
}
report.venueImageGaps=[...scheduled.values()].filter(v=>!generalViews.has(v.id)).sort((a,b)=>b.games-a.games);
report.display={scheduledVenues:scheduled.size,venuesWithGeneralView:generalViews.size,
  venuesWithoutGeneralView:report.venueImageGaps.length,eligibleVenueFiles:matchedFiles.size,eligibleProgramFiles:programFiles.size,eligibleIllustrations:illustrations.size,
  facilityIds:matchedSites.size,gameWindow:{datedDesigns:gameDesigns.size,datedTeamSeasons:gameSeasons.size},
  datedDesigns:{},datedTeamSeasons:0};
const designs=new Set();
for(const mark of marks){
  report.display.datedTeamSeasons+=mark.end-mark.start;
  if(!designs.has(mark.directUrl))add(report.display.datedDesigns,mark.kind);
  designs.add(mark.directUrl);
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
