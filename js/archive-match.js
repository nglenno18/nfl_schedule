// Both the schedule and a meeting opened inside Explore use the same complete
// season, including its own team names, divisions, venue evidence and marks.
import {normalize, roster, postseason} from "./results.js";
import {gameScoreboard, teamMark} from "./era.js";
import {venueCard, supplement} from "./stadium-history.js";
import {archiveRotation} from "./archive-rotation.js";
import {loadFacts} from "./data.js";

export function archiveReader(read, periods, alignments, sites) {
  const cache=new Map();
  let archive;
  async function load(year) {
    const rows=year<1999 ? await read("history/results/"+year+".json")
      : (await (archive??=read("matchup-history.json"))).games.filter(g=>g[0]===year);
    const teams=roster(year,periods,alignments);
    const games=normalize(rows,sites);
    if(!games.length) throw Error("Missing season");
    return {games,teams,names:new Map(teams.map(t=>[t.id,t.name]))};
  }
  return year=>{
    if(!cache.has(year))cache.set(year,load(year).catch(error=>{cache.delete(year);throw error;}));
    return cache.get(year);
  };
}

export function archiveDetails({game:g,league,facts,teams,games,stage,name,adjacent}) {
  const year=g.season;
  const side=(id,score)=>({name:name(id),score,mark:teamMark(id,name(id),league,{year,periodOnly:true})});
  const date=new Date(g.date+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
  const score=gameScoreboard({
    away:side(g.away,g.as),home:side(g.home,g.hs),
    status:"Final · "+(g.hs===g.as?"Tie · ":"")+year+" · "+stage,
    detail:date+(g.neutral?" · Neutral site":""),divider:"–"
  });
  const venue=venueCard(g.site,facts,league,games,{year,gameId:g.id,match:true});
  venue.classList.add("venue-toggle");
  const why=archiveRotation({year,game:g,teams,games,stage,name,adjacent});
  const rotation=why.querySelector(".match-rotation");
  rotation.hidden=true;
  const toggle=document.createElement("button");
  toggle.type="button";
  toggle.className="why-h";
  toggle.textContent="Why They Play";
  toggle.setAttribute("aria-label",toggle.textContent);
  toggle.setAttribute("aria-expanded","false");
  toggle.onclick=()=>{
    rotation.hidden=!rotation.hidden;
    toggle.setAttribute("aria-expanded",String(!rotation.hidden));
  };
  why.prepend(toggle);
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
  const {games,teams,names}=await adjacent(meeting.season);
  const game=games.find(g=>g.away===meeting.away && g.home===meeting.home && g.date===meeting.date);
  if(!game)throw Error("Missing meeting");
  if(!card.isConnected)return;
  const stage=game.round==="REG"?"Regular season":postseason(games).find(r=>r.games.includes(game))?.label??"Postseason";
  const {score,venue,why}=archiveDetails({game,league,facts,teams,games,stage,name:id=>names.get(id)??id,adjacent});
  card.replaceChildren(score,venue,why);
}
