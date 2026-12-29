// Regenerate from the checked-in schedule. These are observations, never a
// basis for assigning stadiums to games without a venue in the source.
import {readFileSync,writeFileSync} from "node:fs";
import {normalize} from "../js/results.js";
const read=f=>JSON.parse(readFileSync("data/"+f+".json"));
const sites=read("history/sites"), events=read("matchup-history").games;
for(let y=1920;y<1999;y++)events.push(...read("history/results/"+y));
const teams={}, latest=new Map();
for(const g of normalize(events,sites).sort((a,b)=>a.season-b.season)){
  if(!g.site || g.neutral || g.venueEvidence?.designationDisputed || g.round==="SB")continue;
  const name=sites.events[g.id]??g.site.name;
  const key=g.home+"|"+name;
  const prev=latest.get(key);
  if(prev && prev[1]>=g.season-1)prev[1]=g.season;
  else{
    const row=[g.season,g.season,name];
    (teams[g.home]??=[]).push(row);
    latest.set(key,row);
  }
}
// Team histories supplement sporadic early game-site observations.
// See docs/stadium-history.md for overlapping tenures and source links.
teams.GB=[
 [1921,1922,"Hagemeister Park"],[1923,1924,"Bellevue Park"],[1925,1956,"Original City Stadium"],
 [1933,1933,"Borchert Field"],[1934,1951,"State Fair Park"],[1952,1952,"Marquette Stadium"],
 [1953,1994,"Milwaukee County Stadium"],[1957,1964,"City Stadium"],[1965,2026,"Lambeau Field"]
];
teams.CHI=[[1920,1920,"Staley Field"],[1921,1926,"Cubs Park"],[1927,1970,"Wrigley Field"],
 [1971,2001,"Soldier Field"],[2002,2002,"Memorial Stadium (Champaign)"],[2003,2026,"Soldier Field"]];
writeFileSync("data/history/stadium-history.json",JSON.stringify({teams})+"\n");
