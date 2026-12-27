import {normalize, records, meetings, roster, percentage, postseason} from "./results.js";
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
function saved() {
  try {
    const rows=JSON.parse(localStorage.getItem(visitsKey)??"[]");
    return rows.filter(v=>typeof v.id==="string" && typeof v.site==="string" && Number.isInteger(v.year));
  } catch { return []; }
}
function mapPanel(map,venues,choose) {
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 960 600");
  svg.setAttribute("aria-label","Mapped stadiums. Select a venue below for games.");
  function draw(tag,attrs) {
    const child=document.createElementNS(svg.namespaceURI,tag);
    for(const [k,v] of Object.entries(attrs))child.setAttribute(k,v);
    svg.append(child);
    return child;
  }
  draw("path",{d:map.land,fill:"#284e74"});
  draw("path",{d:map.borders,stroke:"#819bb5",fill:"none"});
  let count=0;
  for(const [id,{site}] of venues){
    const point=site.point || map.stadiums[site.map];
    if(!point) continue;
    const pin=draw("circle",{cx:point[0],cy:point[1],r:10,fill:"#ffc34b",stroke:"#11284b","stroke-width":3});
    const title=document.createElementNS(svg.namespaceURI,"title");
    title.textContent=site.name;
    pin.append(title);
    pin.onclick=()=>choose(id);
    count++;
  }
  return count ? svg : null;
}

// Keep the visit private when navigating between historical ranges.
let pendingVisit;
export async function renderArchive(root,years,focus,signal,focusGame="") {
  async function read(file) {
    const response=await fetch(new URL("../data/"+file,import.meta.url),{signal});
    if(!response.ok) throw Error(file);
    return response.json();
  }
  const [periods,alignments,sites,map]=await Promise.all(
    ["history/periods.json","history/alignments.json","history/sites.json","us-map.json"].map(read));
  const seasons=new Map();
  let archive;
  // Bound network concurrency even when a visitor selects the whole archive.
  const queue=[...years];
  async function worker(){
    while(queue.length && !signal.aborted){
      const year=queue.shift();
      const rows=year<1999 ? await read("history/results/"+year+".json")
        : (await (archive??=read("matchup-history.json"))).games.filter(g=>g[0]===year);
      const teams=roster(year,periods,alignments);
      const games=normalize(rows,sites);
      if(!games.length) throw Error("Missing season");
      seasons.set(year,{games,teams,names:new Map(teams.map(t=>[t.id,t.name]))});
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
  const visits=el("details","","past-box");
  const references=el("details","","past-box");
  references.append(el("summary","Sources and coverage"));
  const links=[
    ["FiveThirtyEight · 1920–98 results","https://github.com/fivethirtyeight/nfl-elo-game/tree/fbec1afa38ece5befe24fb21be8ddba8eb160fe6"],
    ["nflverse · existing results from 1999","https://github.com/nflverse/nfldata"],
    ["Pro Football Hall of Fame · champions","https://www.profootballhof.com/nfl-champions"],
    ["1932 title and early league rules","https://www.profootballhof.com/news/playoff-results-1930s"],
    ["Venue evidence and limitations",new URL("../docs/results.md",import.meta.url)]
  ];
  for(const [label,url] of links){
    const link=el("a",label);
    link.href=url; link.target="_blank"; link.rel="noopener";
    references.append(link);
  }
  references.append(el("p","APFA/NFL participants only. Counts cover documented meetings in the selected historical years through 2022. Missing sites are excluded from venue totals. Dates replace unverified week numbers. Historical visits stay in this browser."));
  root.replaceChildren(bar,content,visits,references);
  let teamId=focus, opponentId="", divisionId="", siteId="";
  function step(n){ range.selectedIndex+=n; changeYear(); }
  function changeYear(){divisionId=siteId=""; render();}
  range.onchange=changeYear;
  function visitList(){
    const rows=sharedView()?[]:saved();
    visits.hidden=!rows.length;
    visits.replaceChildren(el("summary","My historical visits · "+rows.length));
    for(const v of rows){
      const b=button(v.label,()=>{
        if(!seasons.has(v.year)){pendingVisit=v;location.hash="season="+v.year;return;}
        range.value=v.year;
        teamId=opponentId=divisionId=siteId="";
        render();
        const card=document.getElementById("game-"+v.id);
        if(card){card.open=true;card.scrollIntoView({block:"center"});}
      });
      b.classList.add("past-visit");
      visits.append(b);
    }
  }
  function render(){
    const year=Number(range.value);
    const {games,teams,names}=seasons.get(year);
    const name=id=>names.get(id);
    const last=games.at(-1);
    const final = last.round===(year<1999?"POST":"SB") && last.hs!==last.as;
    const winner=early[year-1920]??(final?(last.hs>last.as?last.home:last.away):null);
    prev.disabled=range.selectedIndex===0;
    next.disabled=range.selectedIndex===years.length-1;
    title.textContent=(year<1922?"APFA":"NFL")+" · "+year;
    const banner=el("div","","past-banner");
    banner.append(el("small",year>=1970?"SUPER BOWL CHAMPION":"LEAGUE CHAMPION"),el("strong",name(winner)??"Unconfirmed"));
    const note=year===1920?"No official standings · Akron was awarded the title by league vote."
      :year===1925?"Official ruling disputed by Pottsville supporters. The Maroons defeated Chicago 21–7."
      :year===1932?"The Bears–Spartans decider counted in the regular standings."
      :year===1982?"Strike season · playoff qualification by conference."
      :year<1932?"Title awarded before championship games began."
      :year<1967?"Division or conference winners met for the NFL title."
      :year<1970?"NFL title only · interleague games excluded."
      :year>=2002?"Division opponents played home and away. Other opponents followed rotation and prior standings.":"Postseason results follow the regular schedule.";
    banner.append(el("span",note));
    const filters=el("div","","past-filters");
    const divisions=[...new Set(teams.map(t=>t.division).filter(Boolean))].sort();
    const division=select("Historical division","past-division",[["","All divisions"],...divisions.map(d=>[d,d])]);
    division.value=divisionId;
    division.hidden=!divisions.length;
    const sorted=teams.slice().sort((a,b)=>a.name.localeCompare(b.name));
    const eligible=sorted.filter(t=>!divisionId||t.division===divisionId);
    const option=t=>[t.id,t.name+(t.alternative?" *":"")];
    const team=select("Historical team","past-team",[["","All teams"],...eligible.map(option)]);
    if(!eligible.some(t=>t.id===teamId)) teamId="";
    if(!teamId||!names.has(opponentId))opponentId="";
    team.value=teamId;
    const opponent=select("Opponent","past-opponent",[["","All opponents"],...sorted.filter(t=>t.id!==teamId).map(option)]);
    opponent.value=opponentId;
    opponent.disabled=!teamId;
    division.onchange=()=>{divisionId=division.value;teamId=opponentId=siteId="";render();};
    team.onchange=()=>{teamId=team.value;opponentId=siteId="";render();};
    opponent.onchange=()=>{opponentId=opponent.value;siteId="";render();};
    const involved=new Set(teamId?[teamId]:eligible.map(t=>t.id));
    const filtered=opponentId?meetings(games,teamId,opponentId):games.filter(g=>involved.has(g.away)||involved.has(g.home));
    const venues=new Map();
    for(const g of filtered)if(g.site){
      if(!venues.has(g.site.id))venues.set(g.site.id,{site:g.site,count:0});
      venues.get(g.site.id).count++;
    }
    const venue=select("Game venue","past-site",[["","All venues"],...[...venues].map(([id,v])=>[id,v.site.name+" · "+v.count])]);
    venue.disabled=!venues.size;
    venue.value=siteId;
    const choose=id=>{siteId=id;render();};
    venue.onchange=()=>choose(venue.value);
    filters.append(division,team,opponent,venue);
    const total=el("div");total.id="past-total";
    if(opponentId){
      const series=meetings(all,teamId,opponentId);
      const wins=series.filter(g=>(g.home===teamId?g.hs-g.as:g.as-g.hs)>0).length;
      const ties=series.filter(g=>g.hs===g.as).length;
      total.append(el("strong",series.length+" meetings · "+years[0]+"–"+years.at(-1)),
        el("p",name(teamId)+" · "+wins+" wins, "+(series.length-wins-ties)+" losses, "+ties+" ties · includes playoffs"));
    }
    content.replaceChildren(banner,filters,total);
    if(year<=1925) {
      const context=el("a",year+" season evidence","muted");
      context.href="https://en.wikipedia.org/wiki/"+year+"_"+(year<1922?"APFA":"NFL")+"_season";
      context.target="_blank";
      context.rel="noopener";
      content.append(context);
    }
    for(const t of teams)if(t.alternative)content.append(el("p","* Disputed name: "+t.name+" / "+t.alternative,"muted"));
    const table=el("details","","past-box");
    table.append(el("summary",year===1920?"Documented records · unofficial":"Standings · W–L–T"));
    const stats=records(games);
    const rankingGroup=t=>year===1982?t.division.slice(0,3):t.division;
    const pct=t=>percentage(stats[t.id],year);
    table.append(el("p",year===1920?"Only games between league members are included.":(year<1972?"Ties excluded from percentage.":"Ties count as half a win.")+" Equal percentages listed alphabetically."));
    for(const div of [...new Set(sorted.map(rankingGroup))].sort()){
      if(div)table.append(el("h4",div));
      for(const t of sorted.filter(t=>rankingGroup(t)===div).sort((a,b)=>year===1920?0:(pct(b)??-1)-(pct(a)??-1))){
        const r=stats[t.id];
        const row=el("div","","past-bar");
        row.append(button(t.name,()=>{teamId=t.id;divisionId=opponentId=siteId="";render();}),
          el("strong",r?[r.w,r.l,r.t].join("–")+(year>1920&&pct(t)!=null?" · "+pct(t).toFixed(3):""):"Unknown"));
        table.append(row);
      }
    }
    content.append(table);
    const stages=new Map();
    const bracket=el("details","","past-box");
    bracket.append(el("summary","Playoff bracket · by round"));
    for(const round of postseason(games)){
      bracket.append(el("h4",round.label));
      for(const game of round.games){
        stages.set(game.id,round.label);
        const jump=button(name(game.away)+" "+game.as+" – "+game.hs+" "+name(game.home),()=>{
          teamId=opponentId=divisionId=siteId="";
          render();
          const card=document.getElementById("game-"+game.id);
          card.open=true;
          card.scrollIntoView({block:"center"});
        });
        bracket.append(jump);
      }
    }
    if(stages.size)content.append(bracket);
    const mapped=mapPanel(map,venues,choose);
    if(venues.size){
      const panel=el("details","","past-box");
      panel.append(el("summary","Venues · "+venues.size+" documented"));
      if(mapped) panel.append(mapped,el("small","Only confirmed map locations shown."));
      for(const [id,{site,count}] of venues)panel.append(button(site.name+" · "+site.city+" ("+count+")",()=>choose(id)));
      content.append(panel);
    }
    const missing=filtered.filter(g=>!g.site).length;
    const visible=filtered.filter(g=>!siteId||g.site?.id===siteId);
    content.append(el("h3",visible.length+" games"+(siteId?" · "+venue.selectedOptions[0].text.split(" · ")[0]:"")));
    if(missing)content.append(el("p",missing+" game venues unknown in this selection.","muted"));
    if(!visible.length)content.append(el("p","No documented games match these filters."));
    let previous="";
    const log=sharedView()?[]:saved();
    for(const g of visible){
      const deciding=year===1932&&g===last;
      const stage=deciding?"Regular season · title decider":g.round==="REG"?"Regular season":
        stages.get(g.id);
      if(stage!==previous){content.append(el("h4",stage));previous=stage;}
      const card=el("details","","past-game");
      card.id="game-"+g.id;
      const summary=el("summary");
      const date=new Date(g.date+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"});
      summary.append(el("time",date),el("span",name(g.away)),el("strong",g.as+" – "+g.hs),el("span",name(g.home)));
      const location=g.site?g.site.name+" · "+g.site.city:"Venue unknown";
      summary.append(el("small",location+(g.neutral?" · Neutral site":"")+(g.hs===g.as?" · Tie":"")));
      card.append(summary,el("p",g.date+" · "+stage+" · "+(g.neutral?"Neutral":g.neutral===null?"Neutral status unknown":"Designated home: "+name(g.home))));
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
      const why=el("div","","past-box");
      why.hidden=true;
      const sameDivision=teams.find(t=>t.id===g.home)?.division;
      const sharedDivision=sameDivision && sameDivision===teams.find(t=>t.id===g.away)?.division;
      why.append(el("p",stage!=="Regular season"?
        stage+" · documented postseason or championship context.":
        year>=2002&&sharedDivision?"Division opponents under the NFL scheduling formula.":
        "The specific scheduling reason is not established in this historical record. See season alignment and cited results."),
        el("small","Historical evidence only; modern rotations are not projected backward."));
      const whyButton=button("Why They Play",()=>{
        why.hidden=!why.hidden;whyButton.setAttribute("aria-expanded",String(!why.hidden));
      });
      whyButton.setAttribute("aria-expanded","false");
      if(year===1932&&deciding){const a=el("a","Source: the 1932 deciding game");a.href="https://www.profootballhof.com/football-history/the-first-playoff-game";why.append(a);}
      else if(year>=2002&&sharedDivision&&stage==="Regular season"){const a=el("a","Source: NFL scheduling formula");a.href="https://operations.nfl.com/calendar-events/nfl-schedule/making-the-schedule";why.append(a);}
      card.append(whyButton,why);
      const histories=el("div","","tm-card-links");
      for(const id of [g.away,g.home]){
        const a=el("a",name(id)+" history","tm-card-link");
        a.href="#"+new URLSearchParams({view:"history",year:String(year),mode:"franchise",entity:id});
        histories.append(a);
      }
      card.append(histories);
      card.append(button("Matchup totals",()=>{teamId=g.away;opponentId=g.home;divisionId=siteId="";render();document.getElementById("past-total").scrollIntoView();}));
      content.append(card);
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
      card.open=true;
      card.scrollIntoView({block:"center"});
    }
  } else {
    render();
    if(focusGame){
      const card=document.getElementById("game-"+focusGame);
      if(card && all.some(g=>g.id===focusGame)){card.open=true;card.scrollIntoView({block:"center"});}
    }
  }
}
