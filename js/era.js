import {datedMarks} from "./period-marks.js";

// Period ends are exclusive. Join adjacent identities but preserve seasons of inactivity.
export function sharedSeasons(periods,a,b) {
  const ranges=[];
  const active=periods.filter(p=>p.id===a);
  for(const p of periods.filter(p=>p.id===b)){
    for(const q of active){
      const start=Math.max(p.start,q.start), end=Math.min(p.end,q.end)-1;
      if(start<=end) ranges.push([start,end]);
    }
  }
  const merged=[];
  for(const pair of ranges.sort((x,y)=>x[0]-y[0])){
    const prev=merged.at(-1);
    if(prev && pair[0]<=prev[1]+1) prev[1]=Math.max(prev[1],pair[1]);
    else merged.push(pair);
  }
  return merged;
}

// ID, team name, start, exclusive end, kind and Commons path.
// Undated legacy references use team affiliation years only.
const marks=[
  ...datedMarks,
  ["frankford","Frankford Yellow Jackets",1924,1932,null,"6/66/FrankfordYellowjackets27a.gif"],
  ["DET","Portsmouth Spartans",1930,1934,null,"2/29/Portsmouth-Spartans-Logo-1929-1933.png"],
  ["rock","Rock Island Independents",1920,1926,null,"f/f0/RockIslandIndependants18.png"]
];

// The archive dates document use, which can start after a design debuted.
export function markEvents(id){
  const events=[];
  for(const [club,identity,year,end,kind,file] of marks){
    // A printed illustration documents its use without establishing a logo change.
    if(club!==id||!kind||kind==="Championship graphic"||kind==="Program graphic")continue;
    const previous=events.at(-1);
    if(previous?.file===file&&previous.end===year){
      previous.end=end;
      previous.names.push(identity);
      continue;
    }
    const original=file.replace(/^thumb\//,"").split("/")[2];
    events.push({year,end,identity,names:[identity],file,kind,title:kind,category:"logo",
      urls:["https://commons.wikimedia.org/wiki/File:"+original]});
  }
  return events.map(e=>({...e,text:e.names.join(" and ")+" · "+e.kind+" documented for "+
    (e.end===e.year+1?e.year:e.year+"–"+(e.end-1))+"."}));
}

export function teamMark(id,name,league,{year,periodOnly=false}={}){
  const badge=document.createElement("span");
  badge.className="era-mark";
  badge.setAttribute("aria-hidden","true");
  badge.textContent=name.split(/\s+/).map(s=>s[0]).join("").slice(0,3);
  badge.title="Team initials";
  const team=league.teamById.get(id);
  if(name.endsWith(" Staleys")){
    badge.classList.add("staley-mark");
    badge.textContent="S";
    badge.title="Staleys · illustrated monogram";
  }
  const akron=name==="Akron Pros";
  const archive=Number.isInteger(year)&&marks.find(([club,identity,start,end])=>
    club===id&&identity===name&&start<=year&&year<end);
  if(archive || akron || (team&&!periodOnly&&!name.endsWith(" Staleys"))){
    const image=new Image();
    image.loading="lazy";
    image.className="pending-media";
    image.alt="";
    image.referrerPolicy="no-referrer";
    image.onload=()=>{
      image.classList.remove("pending-media");
      badge.replaceChildren(image);
      badge.title=archive?name+" · "+(archive[4]?archive[4]+" · "+year:"Team reference · use dates unknown")+" · Wikimedia Commons"
        :akron?"Akron Pros · illustrated badge":"Current franchise logo (not a verified period mark)";
    };
    image.onerror=()=>image.remove();
    badge.append(image);
    image.src=archive?"https://upload.wikimedia.org/wikipedia/commons/"+archive[5]:akron?new URL("../akron-pros.svg",import.meta.url):
      "https://a.espncdn.com/i/teamlogos/nfl/500/"+id.toLowerCase()+".png";
  }
  return badge;
}

export function lineage(rows,year,league){
  const list=document.createElement("ol");
  list.className="era-track";
  list.setAttribute("aria-label","Franchise names and league seasons");
  for(const p of rows){
    const item=document.createElement("li");
    const name=[p.market,p.nickname].filter(Boolean).join(" ");
    const label=document.createElement("b");
    label.textContent=p.start+(p.end>p.start+1?"–"+(p.end-1):"");
    const active=year>=p.start && year<p.end;
    if(active)item.setAttribute("aria-current","date");
    const dot=document.createElement("button");
    dot.type="button";dot.className="franchise-dot";dot.period=p;
    dot.setAttribute("aria-expanded","false");
    dot.append(teamMark(p.id,name,league,{year:active?year:p.start}),label,name);
    item.append(dot);
    if(p.dispute)item.append(" (also recorded as "+p.dispute.alternative+(p.disputeUntil?" through "+p.disputeUntil:"")+")");
    list.append(item);
  }
  return list;
}

export function changes(rows){
  const track=[];
  for(const p of rows){
    const last=track.at(-1);
    if(last && last.market===p.market && last.nickname===p.nickname && last.end===p.start){
      last.end=p.end;
      if(last.dispute && !p.dispute)last.disputeUntil=p.start-1;
    }else track.push({...p});
  }
  return new Set(track.map(p=>[p.market,p.nickname].join(" "))).size>1?track:[];
}

// Shared compact matchup header. Unknown scores remain absent, never zero.
export function gameScoreboard({away,home,status,detail,divider="VS"}){
  const make=(tag,cls,text="")=>Object.assign(document.createElement(tag),{className:cls,textContent:text});
  const root=make("div","game-scoreboard"), teams=make("div","score-teams");
  function side(team){
    const node=make("div","score-team");
    if(team.colors){
      node.style.setProperty("--t1",team.colors[0]);
      node.style.setProperty("--t2",team.colors[1]??team.colors[0]);
    }
    if(team.mark)node.append(team.mark);
    node.append(make("span","score-club-name",team.name));
    if(Number.isFinite(team.score))node.append(make("span","score-value",String(team.score)));
    return node;
  }
  teams.append(side(away),make("span","score-divider",divider),side(home));
  root.append(make("div","score-status",status),teams);
  if(detail)root.append(make("div","score-detail",detail));
  return root;
}
