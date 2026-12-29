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

// ID, team name, start, exclusive end, kind and Commons path. See docs/historical-marks-6.json.
// Null kind identifies legacy team references with only affiliation dates (docs/stadium-history.md).
const marks=[
  ["ARI","Chicago Cardinals",1920,1935,"Primary logo","4/4d/Chicago_Cardinals_logo.png"],
  ["ATL","Atlanta Falcons",1998,2003,"Wordmark","7/74/Atlanta_Falcons_1990s_wordmark.png"],
  ["BUF","Buffalo Bills",1970,1974,"Primary logo","thumb/7/77/Buffalo_Bills_classic_logo.svg/250px-Buffalo_Bills_classic_logo.svg.png"],
  ["CAR","Carolina Panthers",1996,2012,"Wordmark","a/a8/Carolina_Panthers_wordmark_%281996_-_2011%29.png"],
  ["CHI","Chicago Bears",1962,1973,"Helmet mark","9/99/Chicago_Bears_white_logo.png"],
  ["CHI","Chicago Bears",1974,2027,"Wordmark","2/2f/Chicago_Bears_blue_wordmark.png"],
  ["CIN","Cincinnati Bengals",1970,1971,"Wordmark","c/c8/Cincinnati_Bengals_wordmark_%281968-1970%29.png"],
  ["CIN","Cincinnati Bengals",1997,2004,"Wordmark","8/8b/Cincinnati_Bengals_orange_wordmark_%281997-2003%29.png"],
  ["DEN","Denver Broncos",1970,1997,"Wordmark","1/1f/Denver_Broncos_wordmark_%281968_-_1996%29.png"],
  ["DET","Detroit Lions",1970,2009,"Wordmark","2/28/Detroit_Lions_old_wordmark.png"],
  ["GB","Green Bay Packers",1959,1970,"Wordmark","3/35/Green_Bay_Packers_green_wordmark.png"],
  ["GB","Green Bay Packers",1970,1980,"Primary logo","d/db/Green_Bay_Packers_old_logo.png"],
  ["IND","Baltimore Colts",1979,1984,"Primary logo","1/17/Indianapolis_Colts_old_logo.png"],
  ["IND","Indianapolis Colts",1984,1997,"Primary logo","1/17/Indianapolis_Colts_old_logo.png"],
  ["JAX","Jacksonville Jaguars",1995,1999,"Wordmark","f/f5/Jacksonville_Jaguars_first_wordmark.png"],
  ["MIA","Miami Dolphins",1980,1997,"Wordmark","b/b4/Miami_Dolphins_wordmark_%281980_-_1996%29.png"],
  ["MIA","Miami Dolphins",1997,2013,"Wordmark","c/c9/Miami_Dolphins_first_1997_wordmark.png"],
  ["MIN","Minnesota Vikings",1961,1982,"Wordmark","d/d7/Minnesota_Vikings_wordmark_%281961_-_1981%29.png"],
  ["MIN","Minnesota Vikings",1982,2004,"Wordmark","7/71/Minnesota_Vikings_wordmark_%281982_-_2003%29.png"],
  ["NE","New England Patriots",1971,1993,"Wordmark","4/4b/New_England_Patriots_wordmark_%281960_-_1992%29.png"],
  ["NE","New England Patriots",1993,2000,"Wordmark","c/c9/New_England_Patriots_wordmark_%281993_-_1999%29.png"],
  ["NO","New Orleans Saints",1967,2000,"Primary logo","9/94/New_Orleans_Saints_%281967_-_1999%29.png"],
  ["NYG","New York Giants",1961,1975,"Primary logo","7/71/Giants_1961-1974.png"],
  ["NYG","New York Giants",1976,2000,"Primary logo","5/5a/Giants_1976-1999.png"],
  ["NYJ","New York Jets",1978,1998,"Primary logo","1/11/New_York_Jets_Logo_1978-1997.png"],
  ["TEN","Houston Oilers",1980,1997,"Wordmark","b/b0/Houston_oilers_wordmark_1980-1996.gif"],
  ["joint44","Card-Pitt",1944,1945,"Primary logo","8/88/Card-Pitt_logo.gif"],
  ["canton","Canton Bulldogs",1922,1923,"Championship graphic","3/37/Bulldogs.png"],
  ["dayton","Dayton Triangles",1920,1930,null,"6/65/Dayton_Triangles_(AFPA)_logo.png"],
  ["frankford","Frankford Yellow Jackets",1924,1932,null,"6/66/FrankfordYellowjackets27a.gif"],
  ["DET","Portsmouth Spartans",1930,1934,null,"2/29/Portsmouth-Spartans-Logo-1929-1933.png"],
  ["rock","Rock Island Independents",1920,1926,null,"f/f0/RockIslandIndependants18.png"]
];

// The archive dates document use, which can start after a design debuted.
export function markEvents(id){
  const events=[];
  for(const [club,identity,year,end,kind,file] of marks){
    if(club!==id||!kind||kind==="Championship graphic")continue;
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

// Partition by the season's actual groups. Older title games can have one
// qualification path with a tiebreak and another with no playoff game at all.
export function connectRounds(details,bracket,teams,selectedTeam){
  const sections=[...bracket.querySelectorAll("section:not(.era-trophy)")];
  if(!sections.length)return ()=>{};
  const final=sections.pop(),trophy=bracket.querySelector(".era-trophy");
  const group=id=>teams.find(t=>t.id===id)?.division.split("-")[0];
  const finalists=final.querySelector(".era-match").dataset.teams.split(",");
  const groups=finalists.map(group).sort((a,b)=>a==="NFC"?-1:b==="NFC"?1:a.localeCompare(b));
  const wings=[],links=[];
  const make=(tag,cls,text="")=>Object.assign(document.createElement(tag),{className:cls,textContent:text});
  const tabs=make("div","conference-tabs");
  const tree=make("div","playoff-tree");
  const title=make("div","title-game");
  title.append(final);
  if(trophy)title.append(trophy);
  if(!sections.length){bracket.replaceChildren(title);return ()=>{};}
  bracket.classList.add("split-bracket");
  bracket.replaceChildren(tabs,tree);
  tabs.setAttribute("role","group");
  tabs.setAttribute("aria-label","Championship paths");
  function link(source,target){
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("aria-hidden","true");
    const path=document.createElementNS(svg.namespaceURI,"path");
    svg.append(path);
    source.closest("section").append(svg);
    links.push({source,target,svg,path});
  }
  for(const [i,label] of groups.entries()){
    const tab=make("button","",label);
    tab.type="button";
    tab.onclick=()=>select(i);
    tab.onkeydown=e=>{
      if(["ArrowLeft","ArrowRight"].includes(e.key)){
        e.preventDefault();
        select(1-i);
        tabs.children[1-i].focus();
      }
    };
    tabs.append(tab);
    const wing=make("div","playoff-wing");
    wing.setAttribute("role","group");
    wing.setAttribute("aria-label",label);
    wing.append(make("strong","wing-name",label));
    const columns=make("div","playoff-rounds");
    wing.append(columns);
    wings.push(wing);
    tree.append(wing);
    if(!i)tree.append(title);
    // Sort backwards from each actual winner's next matchup, including byes.
    const targets=[final.querySelector(".era-match")];
    for(const section of sections.slice().reverse()){
      const matches=[...section.querySelectorAll(".era-match,.era-qualifier")]
        .filter(m=>group(m.dataset.winner)===label);
      if(!matches.length)continue;
      const col=section.cloneNode(false);
      const round=section.querySelector("h4").textContent;
      const short={"Conference championships":label+" title","Regular season qualification":"Qualification",
        "Division / conference tiebreak":"Tiebreak"}[round]??round;
      col.append(make("h4","",short));
      columns.prepend(col);
      const next=m=>targets.findIndex(t=>t.dataset.teams?.split(",").includes(m.dataset.winner));
      matches.sort((a,b)=>next(a)-next(b));
      for(const m of matches){
        col.append(m);
        if(next(m)>=0)link(m,targets[next(m)]);
      }
      targets.unshift(...matches);
    }
  }
  if(trophy)link(final.querySelector(".era-match"),trophy.querySelector(".era-mark"));
  function draw(){
    if(!details.open)return;
    for(const {source,target,svg,path} of links){
      if(!source.offsetWidth)continue;
      const a=source.getBoundingClientRect(),b=target.getBoundingClientRect();
      const destination=target.closest(".title-game")??target;
      const parent=source.closest("section").getBoundingClientRect();
      const vertical=b.top>=a.bottom && target.closest(".title-game");
      const reverse=b.right<=a.left;
      const x=vertical?a.left+a.width/2:reverse?a.left:a.right;
      const y=vertical?a.bottom:a.top+a.height/2;
      const edge=destination.getBoundingClientRect();
      const endX=vertical?edge.left+edge.width/2:reverse?edge.right:edge.left;
      const endY=vertical?edge.top:edge.top+edge.height/2;
      const dx=endX-x,dy=endY-y;
      Object.assign(svg.style,{left:(x-parent.left)+"px",top:(y-parent.top)+"px",width:"1px",height:"1px",overflow:"visible"});
      path.setAttribute("d",vertical?"M0 0V"+(dy-10)+"H"+dx+"V"+dy:"M0 0H"+dx/2+"V"+dy+"H"+dx);
    }
  }
  function select(i){
    wings.forEach((w,j)=>{
      w.classList.toggle("wing-active",j===i);
      tabs.children[j].setAttribute("aria-pressed",String(i===j));
    });
    draw();
  }
  let start;
  tree.addEventListener("touchstart",e=>{start=e.touches[0];},{passive:true});
  tree.addEventListener("touchend",e=>{
    if(!start)return;
    const end=e.changedTouches[0],dx=end.clientX-start.clientX;
    if(Math.abs(dx)>Math.max(42,Math.abs(end.clientY-start.clientY)))select(dx<0?1:0);
    start=null;
  });
  select(Math.max(0,groups.indexOf(group(selectedTeam))));
  const observer=new ResizeObserver(draw);
  for(const node of [tree,...tree.querySelectorAll("section,.era-match,.era-qualifier")])observer.observe(node);
  details.ontoggle=draw;
  return ()=>observer.disconnect();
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
