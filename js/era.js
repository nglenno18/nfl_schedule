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

export function teamMark(id,name,league){
  const badge=document.createElement("span");
  badge.className="era-mark";
  badge.setAttribute("aria-hidden","true");
  badge.textContent=name.split(/\s+/).map(s=>s[0]).join("").slice(0,3);
  badge.title="Team initials";
  const team=league.teamById.get(id);
  const akron=name==="Akron Pros";
  if(akron || (team && team.location+" "+team.name===name)){
    const image=new Image();
    image.alt="";
    image.onload=()=>{
      badge.replaceChildren(image);
      badge.title=akron?"Akron Pros · illustrated badge":"Current franchise logo";
    };
    image.src=akron?new URL("../akron-pros.svg",import.meta.url):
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
    if(year>=p.start && year<p.end)item.setAttribute("aria-current","date");
    item.append(teamMark(p.id,name,league),label,name);
    if(p.dispute)item.append(" (also recorded as "+p.dispute.alternative+")");
    list.append(item);
  }
  return list;
}

// Place feeders in the order of their actual next match. Reseeding and byes
// make chronological order and fixed two-to-one pairings unreliable.
export function connectRounds(details,bracket){
  const columns=Array.from(bracket.querySelectorAll("section"));
  const links=[];
  for(let i=columns.length-2;i>=0;i--){
    const next=columns[i+1];
    for(const target of next.querySelectorAll(".era-match,.era-mark")){
      if(!target.matches(".era-match") && !next.matches(".era-trophy"))continue;
      for(const match of columns[i].querySelectorAll(".era-match")){
        if(!match.dataset.winner || !target.dataset.teams?.split(",").includes(match.dataset.winner))continue;
        columns[i].append(match);
        const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
        svg.setAttribute("aria-hidden","true");
        const path=document.createElementNS(svg.namespaceURI,"path");
        svg.append(path);
        columns[i].append(svg);
        links.push({match,target,svg,path});
      }
    }
  }
  function draw(){
    if(!details.open)return;
    for(const {match,target,svg,path} of links){
      const a=match.offsetTop+match.offsetHeight/2;
      const b=target.offsetTop+target.offsetHeight/2;
      const width=target.offsetParent.offsetLeft-match.offsetParent.offsetLeft-match.offsetWidth;
      svg.style.width=width+"px";
      path.setAttribute("d","M0 "+a+"H"+width/2+"V"+b+"H"+width);
    }
  }
  const observer=new ResizeObserver(draw);
  details.ontoggle=()=>{
    observer.disconnect();
    if(details.open){
      for(const column of columns)observer.observe(column);
      draw();
    }
  };
  return ()=>observer.disconnect();
}
