import {periodMedia} from "./period-media.js";
import {timelineEvents,absenceReason,sourceLinks,franchiseHighlights} from "./franchise-highlights.js";
import {archivePicker} from "./archive-picker.js";
import {timelineIcon,stadiumTrack,supplement} from "./stadium-history.js";
import {changes,sharedSeasons,teamMark,lineage,connectRounds} from "./era.js";
import {canShowHistory} from "./history-access.js";
import {journey} from "./season-context.js";
import {seasonTravel} from "./season-travel.js";
import {marketAt} from "./history-model.js";
import {archiveReader,archiveDetails} from "./archive-match.js";
import {records, meetings, percentage, postseason} from "./results.js";
import {localStorage} from "./storage.js";
import {sharedView} from "./shared.js";

const visitsKey = "stadium-season:historical-visits:v1";
const early = ["akron","CHI","canton","canton","cle23","ARI","frankford","NYG","providence","GB","GB","GB","CHI"];

const el = (tag,text="",cls="") => {
  const node=document.createElement(tag);
  node.className=cls;
  node.textContent=text;
  return node;
};
function select(label,id,items) {
  const s=el("select");
  s.id=id;
  s.setAttribute("aria-label",label);
  for(const [key,name] of items) s.add(new Option(name,key));
  return s;
}
function button(text,action) {
  const b=el("button",text,"pchip");
  b.type="button";
  b.onclick=action;
  return b;
}
// Keep research notes separate from venue/site data and saved-game keys.
const recordNotes = new Map([
  ["1927-10-09-yankees-cle23", {
    label:"Venue disputed",
    text:"Both accounts place this game in Detroit. Pro Football Archives lists University of Detroit Stadium. The league linescore compilation lists Briggs Stadium, a name used later. The field remains unconfirmed.",
    links:[
      ["Pro Football Archives","https://profootballarchives.com/nflboxscores1/1927nfl014.html"],
      ["1927 linescores · p. 3","https://media.eagles.1rmg.com/wp-content/uploads/2022/02/28130832/1927.pdf#page=3"]
    ]
  }],
  ["1934-10-21-brooklyn-DET", {
    label:"Postponed game",
    text:"Weather postponed this game from Sunday, October 21 to Monday, October 22. Detroit beat Brooklyn 28–0 at University of Detroit Stadium. The original October 21 entry and the Monday result refer to the same game.",
    links:[
      ["Detroit Lions schedule","https://www.detroitlions.com/schedule/1934/"],
      ["Postponement record","https://www.gridiron-uniforms.com/GUD/controller/controller.php?action=teams-season&team_id=DET&year=1934"]
    ]
  }]
]);
function recordEvidence(note){
  const block=el("div","","record-evidence");
  block.append(el("p",note.text));
  for(const [label,url] of note.links){
    const a=el("a",label+" ↗","franchise-source");
    a.href=url;a.target="_blank";a.rel="noopener noreferrer";
    block.append(a);
  }
  return block;
}
function saved() {
  try {
    const rows=JSON.parse(localStorage.getItem(visitsKey)??"[]");
    return rows.filter(v=>typeof v.id==="string" && typeof v.site==="string" && Number.isInteger(v.year));
  } catch { return []; }
}
// Keep the visit private when navigating between historical ranges.
let pendingVisit;
export async function renderArchive(root,years,focus,signal,focusGame="",prior={},league,pages) {
  async function read(file) {
    const path="../data/"+file;
    const url=import.meta.resolve?.(path) ?? new URL(path,import.meta.url);
    const response=await fetch(url,{signal,cache:"no-cache"});
    if(!response.ok) throw Error(file);
    return response.json();
  }
  const [periods,alignments,sites,map,moves,areas,historySites,facts,venueFacts,historyLinks,sourceData,franchiseEvidence,mediaRows,ownership]=await Promise.all([
    ...["history/periods.json","history/alignments.json","history/sites.json","us-map.json"].map(read),
    read("history/moves.json").catch(()=>null),read("history/city-areas.json").catch(()=>null),
    read("history/stadium-history.json").catch(()=>({teams:{}})),read("stadium-facts.json").catch(()=>null),
    read("history/venue-facts.json").catch(()=>({})),read("history/links.json"),read("history/sources.json"),
    read("history/franchise-evidence.json").catch(()=>null),read("history/period-media.json").catch(()=>[]),
    canShowHistory()?read("history/ownership.json").catch(()=>null):null
  ]);
  Object.assign(sourceData.sources,franchiseEvidence?.sources);
  supplement(sites.sites,venueFacts);
  const identities=new Map();
  for(const p of periods.slice().sort((a,b)=>a.start-b.start)){
    if(!identities.has(p.id))identities.set(p.id,[]);
    identities.get(p.id).push(p);
  }
  const periodName=p=>[p.market,p.nickname].filter(Boolean).join(" ");
  const seasons=new Map();
  const adjacent=archiveReader(read,periods,alignments,sites);
  // Bound network concurrency even when a visitor selects the whole archive.
  const queue=[...years];
  async function worker(){
    while(queue.length && !signal.aborted){
      const year=queue.shift();
      seasons.set(year,await adjacent(year));
    }
  }
  await Promise.all(Array.from({length:Math.min(4,years.length)},worker));
  if(signal.aborted)return;
  const all=years.flatMap(y=>seasons.get(y).games);
  const range=select("Historical season","past-year",years.map(y=>[y,y]));
  const bar=el("div","","past-bar");
  const content=el("div");
  const title=el("h2");
  const steps=el("div","","past-steps");
  const prev=button("‹",()=>step(-1)), next=button("›",()=>step(1));
  prev.setAttribute("aria-label","Previous historical season");
  next.setAttribute("aria-label","Next historical season");
  steps.append(prev,range,next);
  bar.append(title,steps);
  steps.hidden=years.length===1||!!document.getElementById("page-season");
  const visits=el("details","","past-box");
  const references=el("details","","past-box");
  references.append(el("summary","Sources and coverage"));
  const links=[
    ["FiveThirtyEight · 1920–98 results","https://github.com/fivethirtyeight/nfl-elo-game/tree/fbec1afa38ece5befe24fb21be8ddba8eb160fe6"],
    ["nflverse · existing results from 1999","https://github.com/nflverse/nfldata"],
    ["Pro Football Hall of Fame · champions","https://www.profootballhof.com/nfl-champions"],
    ["1932 title and early league rules","https://www.profootballhof.com/news/playoff-results-1930s"],
    ["Wisconsin place labels · GeoNames, reprojected modern references","https://www.geonames.org/"],
    ["CC BY 4.0","https://creativecommons.org/licenses/by/4.0/"],
    ["Venue evidence and limitations",new URL("../docs/results.md",import.meta.url)]
  ];
  for(const [label,url] of links){
    const link=el("a",label);
    link.href=url; link.target="_blank"; link.rel="noopener";
    references.append(link);
  }
  references.append(el("p","APFA/NFL participants only. Counts cover documented meetings in the selected historical years through 2022. Missing sites are excluded from venue totals. Dates replace unverified week numbers. Historical visits stay in this browser."));
  root.replaceChildren(bar,content,visits,references);
  if (seasons.has(pages.year)) range.value=pages.year;
  else if (prior.year) range.value=prior.year;
  let teamId=prior.team??focus, divisionId=prior.division??"", siteId=prior.site??"", conferenceId=prior.conference??"";
  const restored=[...new Set((prior.opponent??"").split(","))].filter(id=>id!==teamId&&identities.has(id));
  let opponentId=restored.shift()??"";
  const extraOpponents=new Set(restored);
  let stopTravel,stopBracket,closeTrack,revealGame;
  const branchStack=[];
  signal.addEventListener("abort",()=>{stopTravel?.();stopBracket?.();closeTrack?.();},{once:true});
  function step(n){ range.selectedIndex+=n; changeYear(); }
  function changeYear(){
    const year=+range.value;
    if(pages.year!==year)pages.show(year);
    render();
  }
  pages.archive=year=>{
    if(+range.value!==year){range.value=year;render();}
    else if(pages.restorePicker)pages.restorePicker();
  };
  pages.leaveArchive=()=>{closeTrack?.();stopTravel?.restoreGame();};
  range.onchange=changeYear;
  let fineOpen=false;
  function visitList(){
    const rows=sharedView()?[]:saved();
    visits.hidden=!rows.length;
    visits.replaceChildren(el("summary","My historical visits · "+rows.length));
    for(const v of rows){
      const b=button(v.label,()=>{
        if(!seasons.has(v.year)){pendingVisit=v;location.hash="season="+v.year;return;}
        range.value=v.year;
        teamId=opponentId=conferenceId=divisionId=siteId="";
        render();
        const card=document.getElementById("game-"+v.id);
        if(card)revealGame(v.id,true);
      });
      b.classList.add("past-visit");
      visits.append(b);
    }
  }
  function render(mapMode){
    stopTravel?.();
    stopBracket?.();
    closeTrack?.();
    closeTrack=null;
    const year=Number(range.value);
    const {games,teams,names}=seasons.get(year);
    const periodAt=(id,y)=>{const rs=identities.get(id)??[];return rs.find(p=>p.start<=y&&y<p.end)??rs.filter(p=>p.start<=y).at(-1)??rs[0]??{};};
    const name=id=>names.get(id)??periodName(periodAt(id,year));
    const mark=id=>teamMark(id,name(id),league,{year});
    function openRange(start,end=start,opponent=""){
      if(start===end && seasons.has(start)){
        range.value=start;
        opponentId=opponent;
        extraOpponents.clear();
        changeYear();
        return;
      }
      const params=new URLSearchParams({season:start===end?start:start+"-"+end,archiveTeam:teamId});
      if(opponent)params.set("archiveOpponent",opponent);
      location.hash=params;
    }
    const last=games.at(-1);
    const final = last.round===(year<1999?"POST":"SB") && last.hs!==last.as;
    const winner=early[year-1920]??(final?(last.hs>last.as?last.home:last.away):null);
    prev.disabled=range.selectedIndex===0;
    next.disabled=range.selectedIndex===years.length-1;
    title.textContent=(year<1922?"APFA":"NFL")+" · "+year;
    const note=year===1920?"No official standings · Akron was awarded the title by league vote."
      :year===1925?"Official ruling disputed by Pottsville supporters. The Maroons defeated Chicago 21–7."
      :year===1932?"The Bears–Spartans decider counted in the regular standings."
      :year===1982?"Strike season · playoff qualification by conference."
      :year<1932?"Title awarded before championship games began."
      :year<1967?"Division or conference winners met for the NFL title."
      :year<1970?"NFL title only · interleague games excluded."
      :year>=2002?"Division opponents played home and away. Other opponents followed rotation and prior standings.":"Postseason results follow the regular schedule.";

    const filters=el("div","","past-filters");
    const conf=t=>t.division.includes("-")?t.division.split("-")[0]:t.division.endsWith("Conference")?t.division:"";
    const conferences=[...new Set(teams.map(conf).filter(Boolean))].sort();
    const conference=select("Historical conference","past-conference",[["","All conferences"],...conferences.map(c=>[c,c])]);
    conference.hidden=!conferences.length;
    conference.value=conferenceId;
    conference.onchange=()=>{conferenceId=conference.value;divisionId=teamId=opponentId=siteId="";render();};
    if(!conferences.includes(conferenceId))conferenceId="";
    const group=teams.filter(t=>!conferenceId||conf(t)===conferenceId);
    const divisions=[...new Set(group.map(t=>t.division).filter(d=>d&&!d.endsWith("Conference")))].sort();
    if(!divisions.includes(divisionId))divisionId="";
    const division=select("Historical division","past-division",[["","All divisions"],...divisions.map(d=>[d,d])]);
    division.value=divisionId;
    division.hidden=!divisions.length;
    const sorted=teams.slice().sort((a,b)=>a.name.localeCompare(b.name));
    const eligible=sorted.filter(t=>group.includes(t)&&(!divisionId||t.division===divisionId));
    const option=t=>[t.id,t.name+(t.alternative?" *":"")];
    const team=select("Historical team","past-team",[["","All teams"],...eligible.map(option)]);
    if(!identities.has(teamId)||((divisionId||conferenceId)&&!eligible.some(t=>t.id===teamId)))teamId="";
    const absent=teamId&&!names.has(teamId);
    if(absent)team.add(new Option(name(teamId)+" · inactive",teamId));
    if(!teamId||opponentId===teamId||!identities.has(opponentId))opponentId="";
    team.value=teamId;
    const opponents=new Map();
    for(const g of games){
      const id=g.home===teamId?g.away:g.away===teamId?g.home:null;
      if(id) opponents.set(id,(opponents.get(id)??0)+1);
    }
    const opponent=select("Opponent","past-opponent",[["","All opponents"]]);
    function groupOptions(label,items){
      if(!items.length)return;
      const group=el("optgroup");
      group.label=label;
      for(const [id,text] of items)group.append(new Option(text,id));
      opponent.append(group);
    }
    groupOptions("Played in "+year,sorted.filter(t=>opponents.has(t.id)).map(t=>[t.id,t.name+" · "+opponents.get(t.id)]));
    groupOptions("Other teams in "+year,sorted.filter(t=>t.id!==teamId&&!opponents.has(t.id)).map(option));
    groupOptions("Other eras",Array.from(identities).filter(([id])=>id!==teamId&&!names.has(id))
      .map(([id,rows])=>[id,[...new Set(rows.map(periodName))].join(" / ")+" · "+rows[0].start+"–"+(rows.at(-1).end-1)])
      .sort((a,b)=>a[1].localeCompare(b[1])));
    if(!opponentId)extraOpponents.clear();
    const opponentIds=new Set(opponentId?[opponentId,...extraOpponents]:[]);
    if(extraOpponents.size){
      const summary=new Option(opponentIds.size+" opponents",[...opponentIds].join(","));
      summary.disabled=true;
      opponent.add(summary);
      summary.selected=true;
    }else opponent.value=opponentId;
    opponent.disabled=!teamId;
    division.onchange=()=>{divisionId=division.value;teamId=opponentId=siteId="";render();};
    team.onchange=()=>{branchStack.length=0;teamId=team.value;opponentId=siteId="";render();};
    opponent.onchange=()=>{opponentId=opponent.value;extraOpponents.clear();siteId="";render();};
    const involved=new Set(teamId?[teamId]:eligible.map(t=>t.id));
    const filtered=opponentId?games.filter(g=>g.home===teamId&&opponentIds.has(g.away)||g.away===teamId&&opponentIds.has(g.home))
      :games.filter(g=>involved.has(g.away)||involved.has(g.home));
    const venues=new Map();
    for(const g of filtered)if(g.site){
      if(!venues.has(g.site.id))venues.set(g.site.id,{site:g.site,count:0});
      venues.get(g.site.id).count++;
    }
    if(!venues.has(siteId))siteId="";
    const venue=select("Game venue","past-site",[["",venues.size?"All venues":"No known venues"],
      ...[...venues].sort((a,b)=>b[1].count-a[1].count).map(([id,v])=>[id,v.site.name+" · "+(v.site.city??"City unknown")+" · "+v.count])]);
    venue.disabled=!venues.size;
    venue.value=siteId;
    const choose=id=>{siteId=id;render();};
    venue.onchange=()=>choose(venue.value);
    filters.append(opponent,venue);
    const secondary=el("details","","archive-refine");
    secondary.open=fineOpen;
    secondary.ontoggle=()=>{if(secondary.isConnected)fineOpen=secondary.open;};
    secondary.append(el("summary","Team, conference and division"));
    const fine=el("div","","past-filters");
    fine.append(conference,division,team);
    secondary.append(fine);
    const total=el("div");total.id="past-total";
    const overview=el("div","","team-evidence");
    const selection=el("section","","era-selection");
    if(teamId){
      const rows=identities.get(teamId);
      const track=changes(rows);
      const identityTrack=track.length?lineage(track,year,league):null;
      const historicName=(id,y)=>periodName(periodAt(id,y));
      function navigate(id){
        branchStack.push({teamId,opponentId,siteId,divisionId,conferenceId,year,extra:[...extraOpponents]});
        teamId=id;opponentId=siteId=divisionId=conferenceId="";render();
      }
      if(branchStack.length){
        const back=button("← Back to "+name(branchStack.at(-1).teamId),()=>{
          const state=branchStack.pop();
          extraOpponents.clear();
          for(const id of state.extra)extraOpponents.add(id);
          ({teamId,opponentId,siteId,divisionId,conferenceId}=state);range.value=state.year;changeYear();
        });
        back.classList.add("franchise-back");selection.append(back);
      }
      if(identityTrack)selection.append(el("strong","Franchise"),identityTrack);
      franchiseHighlights(selection,{id:teamId,rows,year,links:historyLinks,sources:sourceData.sources,league,name:historicName,navigate,track:identityTrack,ownership,evidence:franchiseEvidence});
      closeTrack=stadiumTrack(selection,{rows:historySites.teams[teamId]??[],sites:sites.sites,
        year,map,league,curated:["GB","CHI"].includes(teamId),focus:(...args)=>stopTravel.focusVenue(...args),
        restore:()=>stopTravel.restoreGame()});
      if(!absent){
        periodMedia(overview,mediaRows,{year,teamId});
        const counts=new Map();
        for(const g of games){
          if(g.home!==teamId||g.neutral||g.venueEvidence?.designationDisputed||g.round!=="REG")continue;
          const city=g.site?.city?.split(",")[0];
          if(city)counts.set(city,(counts.get(city)??0)+1);
        }
        const cities=[...counts].map(([city,n])=>city+" ("+n+")");
        const intro=el("p",year+" · "+name(teamId),"muted");
        if(cities.length)intro.append(" · Regular-season home games in "+cities.join(", "));
        overview.prepend(intro);
      }
      if(absent){
        const reason=absenceReason(teamId,year,rows,historyLinks,franchiseEvidence);
        const nearest=rows.flatMap(p=>[p.start,p.end-1]).sort((a,b)=>Math.abs(a-year)-Math.abs(b-year))[0];
        const notice=el("article","","inactive-reason");
        notice.append(el("strong",name(teamId)+" · "+year+" · "+reason.title),el("p",reason.text),
          button("Go to "+nearest,()=>openRange(nearest)));
        if(reason.related)notice.append(button("Explore "+historicName(reason.related,year),()=>navigate(reason.related)));
        sourceLinks(notice,reason,sourceData.sources);
        selection.prepend(notice);
        if(winner)selection.append(button("Explore "+year+" "+name(winner),()=>{
          teamId=winner;opponentId=siteId=divisionId=conferenceId="";render();
        }));
      }
    }
    if(extraOpponents.size){
      total.append(el("strong",filtered.length+" games · "+[...opponentIds].map(name).join(", ")));
    }else if(opponentId){
      const overlap=sharedSeasons(periods,teamId,opponentId);
      const suggestion=el("div","","era-suggestion");
      suggestion.append(el("b",overlap.length?"Shared league seasons":"No shared league seasons"));
      for(const [start,end] of overlap){
        const label=start===end?String(start):start+"–"+end;
        suggestion.append(el("span",label+" · "+(end<1922?"APFA":start<1922?"APFA / NFL":"NFL")));
        const through=Math.min(end,2022);
        if(start<=through && (start!==years[0]||through!==years.at(-1)))
          suggestion.append(button("View "+(start===through?start:start+"–"+through),()=>openRange(start,through,opponentId)));
      }
      if(!overlap.length){
        for(const id of [teamId,opponentId]){
          const spans=sharedSeasons(periods,id,id).map(([a,b])=>a===b?a:a+"–"+b);
          suggestion.append(el("span",name(id)+" · "+spans.join(", ")));
        }
      }
      total.append(suggestion);
      const series=meetings(all,teamId,opponentId);
      const wins=series.filter(g=>(g.home===teamId?g.hs-g.as:g.as-g.hs)>0).length;
      const ties=series.filter(g=>g.hs===g.as).length;
      if(!series.length)total.append(el("p","No recorded meetings in "+(years.length===1?year:years[0]+"–"+years.at(-1))+"."));
      else total.append(el("strong",series.length+" meetings · "+years[0]+"–"+years.at(-1)),
        el("p",name(teamId)+" · "+wins+" wins, "+(series.length-wins-ties)+" losses, "+ties+" ties · includes playoffs"));
    }

    content.replaceChildren(filters,secondary);
    if(!root.hidden)pages.selected?.(teamId,opponent.value,divisionId||conferenceId?eligible.map(t=>t.id):[]);
    const clear=()=>{branchStack.length=0;conferenceId=divisionId=teamId=opponentId=siteId="";render();};
    pages.restorePicker=()=>archivePicker({league,year,teams:sorted,conf,team,conference,division,opponent,venue,clear});
    if(!root.hidden)pages.restorePicker();
    if(pages.year!==year && !root.hidden)pages.show(year);
    const logo=document.querySelector(".brand a");
    if (logo) logo.href=journey(year,teamId);
    content.append(selection,total);
    const visible=(siteId?filtered.filter(g=>g.site?.id===siteId):filtered).slice().sort((a,b)=>a.date.localeCompare(b.date));
    const rows=eligible.filter(t=>involved.has(t.id));
    const markets=new Map(),teamMarkets=new Map();
    if(moves && areas) for(const t of teams){
      const city=marketAt({identities:periods,moves},t.id,year);
      if(areas.areas[city]){
        const point=areas.areas[city].point;
        teamMarkets.set(t.id,[city,point]);
        if(involved.has(t.id))markets.set(city,point);
      }
    }
    const gameOutlet=el("section","","archive-selected-game");
    gameOutlet.hidden=true;
    gameOutlet.setAttribute("aria-label","Selected game");
    let activeCard,anchor;
    function returnToList(){
      if(!activeCard)return;
      activeCard.open=false;
      activeCard.removeDetails?.();
      anchor.replaceWith(activeCard);
      activeCard=null;
    }
    revealGame=(id,scroll=false,moveMap=true)=>{
      const card=document.getElementById("game-"+id);
      if(!card)return;
      if(activeCard!==card){
        returnToList();
        anchor=document.createComment("selected game");
        card.before(anchor);
        activeCard=card;
        gameOutlet.hidden=false;
        gameOutlet.append(card);
      }
      card.addScoreboard?.();
      card.dataset.fromMap="true";
      card.open=true;
      if(moveMap)stopTravel?.focusGame(visible.find(g=>g.id===id));
      if(scroll){card.querySelector("summary").focus({preventScroll:true});card.scrollIntoView({block:"center"});}
    };
    function hideDetails(){
      const wasOpen=activeCard?.open;
      returnToList();
      gameOutlet.hidden=true;
      return wasOpen;
    }
    // Evaluate the whole range, even when the open season predates the teams.
    // Division and conference membership must come from the game season.
    const flagged=all.filter(g=>{
      if(!recordNotes.has(g.id)||(siteId&&g.site?.id!==siteId))return false;
      const pair=[g.home,g.away];
      if(teamId)return pair.includes(teamId)&&(!opponentId||pair.some(id=>opponentIds.has(id)));
      return seasons.get(g.season).teams.some(t=>pair.includes(t.id)
        &&(!conferenceId||conf(t)===conferenceId)&&(!divisionId||t.division===divisionId));
    });
    if(flagged.length){
      const panel=el("details","","past-box archive-record-notes");
      panel.append(el("summary",flagged.length===1
        ?recordNotes.get(flagged[0].id).label+" · "+flagged[0].season
        :"Date and venue discrepancies · "+flagged.length+" games"));
      for(const g of flagged){
        const note=recordNotes.get(g.id), namesAtGame=seasons.get(g.season).names;
        const item=el("article");
        const open=button("View game",()=>{
          if(g.season!==year){range.value=g.season;changeYear();}
          revealGame(g.id,true);
        });
        open.dataset.game=g.id;
        const matchup=namesAtGame.get(g.away)+" vs. "+namesAtGame.get(g.home);
        open.setAttribute("aria-label","View game · "+matchup+" · "+g.date);
        item.append(el("strong",g.date+" · "+matchup),recordEvidence(note),open);
        panel.append(item);
      }
      content.append(panel);
    }
    function leagueFilter(mode,id){
      const top=content.querySelector(".atlas-canvas").getBoundingClientRect().top;
      if(mode==="opponents"){
        if(opponentIds.has(id))opponentIds.delete(id);
        else if(opponents.has(id))opponentIds.add(id);
        const [first,...others]=opponentIds;
        opponentId=first??"";
        extraOpponents.clear();
        for(const other of others)extraOpponents.add(other);
        siteId="";
      }else siteId=id===siteId?"":id;
      render(mode);
      // Replacing the archive also changes the height of its meeting summary.
      const canvas=content.querySelector(".atlas-canvas");
      window.scrollBy({top:canvas.getBoundingClientRect().top-top,behavior:"instant"});
      const button=[...content.querySelectorAll(".league-club")].find(b=>b.dataset.team===id);
      (button??canvas.querySelector("svg")).focus({preventScroll:true});
    }
    stopTravel=seasonTravel(content,{year,allTeams:teams,opponentIds,siteId,venues,leagueFilter,teamAt:(id,y)=>periodName(periodAt(id,y)),hideDetails,games:visible,teams:rows,name,teamId,map,league,markets,teamMarkets,choose,facts,seasonGames:games,closeTrack,
      openGame:(g,scroll)=>revealGame(g.id,scroll,false),fullSeason:games.filter(g=>g.home===teamId||g.away===teamId).sort((a,b)=>a.date.localeCompare(b.date))});
    if(!siteId&&!opponentId&&visible.length)closeTrack?.overview(visible.filter(g=>g.home===teamId&&!g.neutral&&!g.venueEvidence?.designationDisputed));
    if(mapMode)stopTravel.league(mapMode);
    content.append(gameOutlet);
    const evidence=el("details","","past-box season-evidence");
    if(overview.childElementCount)evidence.append(overview);
    content.append(evidence);
    if(year<=1925) {
      const context=el("a",year+" season evidence","muted");
      context.href="https://en.wikipedia.org/wiki/"+year+"_"+(year<1922?"APFA":"NFL")+"_season";
      context.target="_blank";
      context.rel="noopener";
      context.textContent="Season source ↗";
      evidence.append(context);
    }
    for(const t of teams)if(t.alternative)content.append(el("p","* Disputed name: "+t.name+" / "+t.alternative,"muted"));
    const table=el("details","","past-box archive-ranks");
    table.append(el("summary",year===1920?"Documented records · unofficial":"Standings · W–L–T"));
    const stats=records(games);
    const rounds=year===1932?[{label:"Title decider · regular season",games:[last]}]:postseason(games);
    const path=new Map(),matchLinks=new Map();
    for(const {label,games:matches} of rounds){
      for(const game of matches)for(const id of [game.home,game.away])path.set(id,label);
    }
    const rankingGroup=t=>year===1982?t.division.slice(0,3):t.division;
    const pct=t=>percentage(stats[t.id],year);
    table.append(el("p",year===1920?"Only games between league members are included.":(year<1972?"Ties excluded from percentage.":"Ties count as half a win.")+" Equal percentages listed alphabetically."));
    for(const div of [...new Set(sorted.map(rankingGroup))].sort()){
      const group=el("section","","rank-group");
      group.append(el("h4",div||String(year)+" league records"));
      table.append(group);
      let place=0,position=0,prior;
      for(const t of sorted.filter(t=>rankingGroup(t)===div).sort((a,b)=>year===1920?0:(pct(b)??-1)-(pct(a)??-1))){
        const r=stats[t.id];
        const row=el("div","","rank-row");
        const teamLink=button(t.name,()=>{teamId=t.id;conferenceId=divisionId=opponentId=siteId="";render();});
        teamLink.prepend(teamMark(t.id,t.name,league,{year,periodOnly:true}));
        position++;
        const rate=pct(t);
        if(year>1920&&rate!=null){
          if(prior!==rate)place=position;
          prior=rate;
          teamLink.prepend(el("b",String(place),"rank-number"));
          if(place===1)row.classList.add("rank-leader");
        }
        const record=el("strong",r?[r.w,r.l,r.t].join("–"):"Unknown");
        if(year>1920&&rate!=null)record.append(el("small",rate.toFixed(3)));
        row.append(teamLink,record);
        const outcome=t.id===winner?"Champion":path.get(t.id);
        if(outcome){
          const result=button(outcome+" ↗",()=>{
            evidence.open=true;
            (matchLinks.get(t.id)??bracket).focus();
          });
          result.className="rank-outcome";
          row.append(result);
        }
        if(canShowHistory()){
          const panel=el("div","","rank-events");
          panel.hidden=true;
          panel.id="rank-events-"+t.id;
          const toggle=button("⌄",()=>{
            panel.hidden=!panel.hidden;
            toggle.setAttribute("aria-expanded",String(!panel.hidden));
            if(panel.hidden||panel.childElementCount)return;
            const events=timelineEvents(t.id,historyLinks,franchiseEvidence,ownership)
              .filter(e=>e.category||e.type==="relocation");
            const periods=changes(identities.get(t.id)??[]);
            for(const [i,p] of periods.entries()){
              if(!i)continue;
              const prev=periods[i-1];
              if(prev.market===p.market&&prev.nickname===p.nickname)continue;
              events.push({year:p.start,title:(p.dispute?"Disputed · ":"")+periodName(prev)+" → "+periodName(p)});
            }
            for(const [start,,venue] of historySites.teams[t.id]??[]){
              events.push({year:Number(start),category:"stadium",title:"Home venue · "+venue});
            }
            for(const [label,items] of nearbyChanges(events,year)){
              panel.append(el("b",label));
              if(!items.length)panel.append(el("small","No documented change"));
              for(const e of items){
                const line=el("div","","rank-change");
                const date=e.date??e.ownershipRecord?.date??String(e.year);
                line.append(el("span",date+" · "+e.title));
                if(e.category){
                  line.dataset.kind=e.category;
                  timelineIcon(line);
                }
                if(!e.category||e.category==="logo"){
                  line.prepend(teamMark(t.id,e.identity??periodName(periodAt(t.id,e.year)),league,{year:e.year,periodOnly:true}));
                }
                panel.append(line);
              }
            }
            if(!ownership)panel.append(el("small","Ownership archive unavailable"));
          });
          toggle.classList.add("rank-toggle");
          toggle.setAttribute("aria-label","Franchise changes for "+t.name);
          toggle.setAttribute("aria-controls",panel.id);
          toggle.setAttribute("aria-expanded","false");
          row.append(toggle,panel);
        }
        group.append(row);
      }
    }
    content.append(table);
    const stages=new Map();
    evidence.open=rounds.some(round=>round.games.length);
    table.open=!evidence.open;
    evidence.prepend(el("summary",year+" season evidence · "+(year>1932?"Playoff bracket":"Championship")));
    const bracket=el("div","","era-bracket");
    bracket.tabIndex=0;bracket.setAttribute("role","region");bracket.setAttribute("aria-label","Championship and playoff bracket");
    evidence.append(bracket);
    evidence.insertBefore(el("p",note,"muted"),bracket);
    const opening=new Set(rounds[0]?.games.flatMap(g=>[g.home,g.away]));
    if(rounds.length>1 && year>=1978){
      const byes=rounds[1].games.flatMap(g=>[g.home,g.away]).filter(id=>!opening.has(id));
      if(byes.length)evidence.insertBefore(el("p","First-round byes · "+byes.map(name).join(", ")),bracket);
    }
    // Early title format: observed postseason participants provide evidence of
    // qualification, not invented playoff games or reconstructed seeds.
    if(year>=1933&&year<1967&&rounds.length){
      const qualification=el("section","","era-qualification");
      qualification.append(el("h4","Regular season qualification"));
      const first=rounds[0].games;
      const finalists=rounds.at(-1).games.flatMap(g=>[g.away,g.home]);
      const ids=[...new Set([...first.flatMap(g=>[g.away,g.home]),...finalists])];
      for(const id of ids){
        const t=teams.find(t=>t.id===id);
        const r=stats[id];
        const qualifier=el("div","","era-qualifier");
        qualifier.dataset.winner=id;
        qualifier.append(el("small",t?.division||"League qualifier"),
          mark(id),el("b",name(id)),el("span",r?[r.w,r.l,r.t].join("–"):"Record unknown"),
          el("small",rounds.length>1&&first.some(g=>g.home===id||g.away===id)?"Tiebreak participant": "Qualified for title game"));
        const standings=el("details","","qualifier-standings");
        standings.append(el("summary","Division standings"));
        for(const member of sorted.filter(x=>x.division===t?.division).sort((a,b)=>(pct(b)??-1)-(pct(a)??-1))){
          const line=stats[member.id];
          standings.append(el("div",member.name+" · "+(line?[line.w,line.l,line.t].join("–"):"Unknown")));
        }
        qualifier.append(standings);
        qualification.append(qualifier);
      }
      bracket.append(qualification);
      evidence.insertBefore(el("p","Qualification cards show regular-season records; only played postseason games have scores and dates.","muted"),bracket);
    }
    for(const round of rounds){
      const column=el("section");
      column.append(el("h4",round.label));
      bracket.append(column);
      for(const game of round.games){
        stages.set(game.id,round.label);
        const jump=button("",()=>{
          if(!visible.includes(game)){
            teamId=opponentId=conferenceId=divisionId=siteId="";
            extraOpponents.clear();
            render();
          }
          revealGame(game.id,true);
        });
        jump.className="era-match";
        for(const id of [game.home,game.away])matchLinks.set(id,jump);
        const date=el("time",new Date(game.date+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}));
        date.dateTime=game.date;
        jump.append(date);
        jump.title=game.site?.name??"Venue unknown";
        jump.dataset.teams=[game.away,game.home].join(",");
        if(game.as!==game.hs)jump.dataset.winner=game.as>game.hs?game.away:game.home;
        for(const [id,score,other] of [[game.away,game.as,game.hs],[game.home,game.hs,game.as]]){
          const row=el("span","",score>other?"advanced":"");
          const club=el("span",name(id),"playoff-club");
          const code=({LAC:year<2017?"SD":"LAC",LAR:year>=1995&&year<=2015?"STL":"LA",LV:year<1982?"OAK":year<1995?"LA":year<2020?"OAK":"LV",TEN:year<1997?"HOU":"TEN",IND:year<1984?"BAL":"IND",ARI:year<1988?"STL":year<1994?"PHX":"ARI"})[id]??id;
          const compact=el("span",code,"playoff-code");
          compact.setAttribute("aria-hidden","true");
          row.append(mark(id),club,compact,el("b",score));
          jump.append(row);
        }
        column.append(jump);
      }
    }
    if(winner){
      const trophy=el("section","","era-trophy");
      const champion=mark(winner);
      champion.dataset.teams=winner;
      trophy.append(el("h4","🏆 Champion"),champion,el("strong",name(winner)));
      bracket.append(trophy);
    }

    stopBracket=connectRounds(evidence,bracket,teams,teamId);
    evidence.append(el("small","Logos identify franchises. Current marks, illustrations or initials appear when a period logo is unavailable.","muted"));
    if(venues.size){
      const panel=el("details","","past-box");
      panel.append(el("summary","Venues · "+venues.size+" documented"));

      for(const [id,{site,count}] of venues)panel.append(button(site.name+" · "+(site.city??"City unknown")+" ("+count+")",()=>choose(id)));
      content.append(panel);
    }
    const missing=filtered.filter(g=>!g.site).length;
    const gameList=el("details","","past-box archive-game-list");
    gameList.append(el("summary","Browse game list · "+visible.length+" games (calendar above)"));
    content.append(gameList);
    if(missing)content.append(el("p",missing+" game venues unknown in this selection.","muted"));
    if(!visible.length)content.append(el("p","No documented games match these filters."));
    let previous="";
    const log=sharedView()?[]:saved();
    for(const g of visible){
      const deciding=year===1932&&g===last;
      const stage=deciding?"Regular season · title decider":g.round==="REG"?"Regular season":
        stages.get(g.id);
      if(stage!==previous){gameList.append(el("h4",stage));previous=stage;}
      const card=el("details","","past-game");
      card.id="game-"+g.id;
      card.dataset.era=String(Math.floor(year/10)*10);
      card.ontoggle=()=>{
        if(card.open && card.isConnected && !card.dataset.fromMap)revealGame(g.id,true);
        delete card.dataset.fromMap;
      };
      const summary=el("summary");
      const date=new Date(g.date+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"});
      summary.append(el("time",date),el("span",name(g.away)),el("strong",g.as+" – "+g.hs),el("span",name(g.home)));
      const recordNote=recordNotes.get(g.id);
      const location=g.site?g.site.name+" · "+(g.site.city??"City unknown"):
        recordNote?recordNote.label+" · Venue unconfirmed":"Venue unknown";
      summary.append(el("small",location+(g.neutral?" · Neutral site":"")+(g.hs===g.as?" · Tie":"")));
      // Create period marks only when a game is actually selected, not for
      // every row in the collapsed archive list.
      card.addScoreboard=()=>{
        if(summary.querySelector(".game-scoreboard"))return;
        const {score,venue,why}=archiveDetails({game:g,league,facts,teams,games,stage,name,adjacent});
        summary.append(score);
        summary.after(venue,why,sources);
        card.removeDetails=()=>{
          for(const part of [score,venue,why,sources])part.remove();
          sources.open=false;
          delete card.removeDetails;
        };
      };
      const evidence=g.venueEvidence;
      const status=evidence?.designationDisputed?"Home designation disputed":
        g.neutral?"Neutral":evidence?.alternateHomeSource?"Alternate home":
        g.neutral===null?"Neutral status unknown":"Designated home: "+name(g.home);
      const sources=el("details","","match-sources");
      sources.append(el("summary","Game evidence"),el("p",g.date+" · "+stage+" · "+status));
      card.append(summary);
      if(recordNote)card.append(recordEvidence(recordNote));
      if(g.venueSource){
        const addLink=(href,label)=>{
          const cite=el("a",label+" ↗","franchise-source");
          cite.href=href;cite.target="_blank";cite.rel="noopener noreferrer";sources.append(cite);
        };
        addLink(g.venueSource,"Game venue evidence"+(evidence?" · "+evidence.confidence+" confidence":""));
        for(const href of evidence?.confirmations??[])addLink(href,"Cross-check · "+new URL(href).hostname.replace(/^www\./,""));
        if(evidence?.alternateHomeSource&&!evidence.designationDisputed&&!evidence.confirmations.includes(evidence.alternateHomeSource)){
          addLink(evidence.alternateHomeSource,"Alternate home evidence");
        }
      }
      periodMedia(card,mediaRows,{year,game:g});
      if(g.site&&!sharedView()){
        const has=v=>v.id===g.id&&v.site===g.site.id;
        const toggle=button(log.some(has)?"Remove visit":"Save visit",()=>{
          try{
            if(sharedView())return;
            const list=saved(),remove=list.some(has);
            const item={id:g.id,site:g.site.id,year,label:g.date+" · "+g.site.name+" · "+name(g.away)+" / "+name(g.home)};
            localStorage.setItem(visitsKey,JSON.stringify(remove?list.filter(v=>!has(v)):[...list,item]));
            toggle.textContent=remove?"Save visit":"Remove visit";
            visitList();
          }catch{toggle.textContent="Storage unavailable · retry";}
        });
        card.append(toggle);
      }
      if(canShowHistory()){
        const histories=el("div","","tm-card-links");
        for(const id of [g.away,g.home]){
          const a=el("a",name(id)+" history","tm-card-link");
          a.href=journey(year,id);
          histories.append(a);
        }
        card.append(histories);
      }
      card.append(button("Matchup totals",()=>{extraOpponents.clear();teamId=g.away;opponentId=g.home;conferenceId=divisionId=siteId="";render();document.getElementById("past-total").scrollIntoView();}));
      gameList.append(card);
    }
    visitList();
  }
  const target=pendingVisit;
  pendingVisit=null;
  if(target && !sharedView() && seasons.has(target.year)){
    range.value=target.year;
    teamId="";
    render();
    const card=document.getElementById("game-"+target.id);
    if(card && seasons.get(target.year).games.some(g=>g.id===target.id&&g.site?.id===target.site)){
      revealGame(target.id,true);
    }
  } else {
    render();
    if(focusGame){
      const card=document.getElementById("game-"+focusGame);
      if(card && all.some(g=>g.id===focusGame))revealGame(focusGame,true);
    }
  }
}

// Keep same-year events together when finer date precision is unavailable.
export function nearbyChanges(events,year){
  const years=events.map(e=>e.year).filter(Number.isInteger);
  const before=Math.max(...years.filter(y=>y<year));
  const after=Math.min(...years.filter(y=>y>year));
  return [["Previous",before],[String(year),year],["Next",after]]
    .map(([label,y])=>[label,events.filter(e=>e.year===y)])
    .filter(([label,items])=>label!==String(year)||items.length);
}
