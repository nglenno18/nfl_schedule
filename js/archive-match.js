// Both the schedule and a meeting opened inside Explore use the same complete
// season, including its own team names, divisions, venue evidence and marks.
import {normalize, roster, postseason} from "./results.js";
import {gameScoreboard, teamMark} from "./era.js";
import {venueCard, supplement, setVenueSources} from "./stadium-history.js";
import {archiveRotation} from "./archive-rotation.js";
import {loadFacts,loadWeekMetadata} from "./data.js";
import {FIRST_RANGE_YEAR,LAST_ARCHIVE_YEAR} from "./completed-seasons.js";
import {canShowHistory} from "./history-access.js";
import {journey} from "./season-context.js";
import {addVisitControl} from "./archive-visits.js";

export function archiveReader(read, periods, alignments, sites) {
  const cache=new Map();
  const rosterAt=year=>roster(year,periods,alignments);
  let archive;
  async function load(year) {
    const rows=year<1999 ? await read("history/results/"+year+".json")
      : (await (archive??=read("matchup-history.json"))).games.filter(g=>g[0]===year);
    const teams=rosterAt(year);
    const games=normalize(rows,sites);
    if(!games.length) throw Error("Missing season");
    if(year>=FIRST_RANGE_YEAR && year<=LAST_ARCHIVE_YEAR){
      const weeks=await loadWeekMetadata().catch(()=>null);
      for(const g of games){
        const row=weeks?.games[g.id];
        if(row && g.neutral===null) g.neutral=!!row[2];
      }
    }
    return {games,teams,rosterAt,names:new Map(teams.map(t=>[t.id,t.name]))};
  }
  return year=>{
    if(!cache.has(year))cache.set(year,load(year).catch(error=>{cache.delete(year);throw error;}));
    return cache.get(year);
  };
}

export function appendTeamHistory(card,game,name){
  if(!canShowHistory())return;
  const links=document.createElement("div");
  links.className="tm-card-links";
  const support=card.querySelector(".venue-support");
  if(support)links.append("History");
  for(const id of [game.away,game.home]){
    const link=document.createElement("a");
    const team=name(id);
    link.textContent=team+" history";
    if(support){
      link.setAttribute("aria-label",link.textContent);
      link.textContent=team==="Washington Football Team"?"Washington":team.split(" ").at(-1);
    }
    link.className="tm-card-link";
    link.href=journey(game.season,id);
    links.append(link);
  }
  (support??card).append(links);
}

// Shared by the compact Eras venue and standalone historical matchups.
export function addArchiveActions(venue,g,name){
  venue.classList.add("venue-toggle");
  const evidence=g.venueEvidence;
  const warning=evidence?.designationDisputed?"Home designation disputed":
    evidence?.alternateHomeSource?"Alternate home venue":"";
  if(warning){
    const note=document.createElement("small");
    note.className="venue-note";
    note.textContent=warning;
    (venue.querySelector(".venue-body:not(.game-archive-media)")??venue).append(note);
  }
  // Store venue sources alongside stadium facts, outside the game summary.
  if(g.venueSource){
    const refs=document.createElement("div");
    refs.className="venue-sources";
    const add=(href,label)=>{
      const cite=document.createElement("a");
      cite.textContent=label+" ↗";
      cite.href=href;
      cite.target="_blank";
      cite.rel="noopener noreferrer";
      refs.append(cite);
    };
    const foot=venue.querySelector(".venue-foot");
    if(g.neutral===null&&!warning)foot?.append("Neutral status unknown");
    add(g.venueSource,"Venue record"+(evidence?" · "+evidence.confidence+" confidence":""));
    for(const href of evidence?.confirmations??[])add(href,new URL(href).hostname.replace(/^www\./,""));
    if(evidence?.alternateHomeSource&&!evidence.designationDisputed&&!evidence.confirmations?.includes(evidence.alternateHomeSource)){
      add(evidence.alternateHomeSource,"Alternate home record");
    }
    const support=venue.querySelector(".venue-support");
    if(support)setVenueSources(support,"game",refs);
    else foot?.append(refs);
  }
  addVisitControl(venue,g,name);
}

export function gameStatus(g,stage){
  return "Final · "+(g.hs===g.as?"Tie · ":"")+g.season+" · "+stage;
}

export function archiveDetails({game:g,league,facts,teams,games,stage,name,adjacent,rosterAt}) {
  const year=g.season;
  const side=(id,score)=>({name:name(id),score,mark:teamMark(id,name(id),league,{year,periodOnly:true})});
  const date=new Date(g.date+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
  const score=gameScoreboard({
    away:side(g.away,g.as),home:side(g.home,g.hs),
    status:gameStatus(g,stage),
    detail:date+(g.neutral?" · Neutral site":""),divider:"–"
  });
  const venue=venueCard(g.site,facts,league,games,{year,gameId:g.id,match:true});
  addArchiveActions(venue,g,name);
  const why=archiveRotation({year,game:g,teams,games,stage,name,adjacent,league,rosterAt});
  return {score,venue,why};
}

// Load archive-only data lazily for visits and Explore. Never infer a site
// from the club's present stadium or fall back to today's division alignment.
let lookup;
async function context() {
  async function read(file) {
    const path="../data/"+file;
    const response=await fetch(import.meta.resolve?.(path)??new URL(path,import.meta.url));
    if(!response.ok)throw Error(file);
    return response.json();
  }
  const [periods,alignments,sites,extras,facts]=await Promise.all([
    read("history/periods.json"),read("history/alignments.json"),read("history/sites.json"),
    read("history/venue-facts.json").catch(()=>({})),loadFacts().catch(()=>null)
  ]);
  supplement(sites.sites,extras);
  return {facts,adjacent:archiveReader(read,periods,alignments,sites)};
}

export async function fillEarlierCard(card,league,meeting) {
  const {facts,adjacent}=await (lookup??=context().catch(error=>{lookup=null;throw error;}));
  const {games,teams,names,rosterAt}=await adjacent(meeting.season);
  const game=games.find(g=>g.away===meeting.away && g.home===meeting.home && g.date===meeting.date);
  if(!game)throw Error("Missing meeting");
  if(!card.isConnected)return;
  const stage=game.round==="REG"?"Regular season":postseason(games).find(r=>r.games.includes(game))?.label??"Postseason";
  const {score,venue,why}=archiveDetails({game,league,facts,teams,games,stage,name:id=>names.get(id)??id,adjacent,rosterAt});
  card.replaceChildren(score,venue,why);
  appendTeamHistory(card,game,id=>names.get(id)??id);
}
