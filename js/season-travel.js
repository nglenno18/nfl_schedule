import {coordinates,venueCard} from "./stadium-history.js";
// Dates are the common unit across the archive. Empty dates do not imply byes.
const node = (tag, cls, text = "") => Object.assign(document.createElement(tag), {className:cls,textContent:text});
const shortDate = date => new Date(date+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"});
const svgNode = (tag,attrs) => {
  const n = document.createElementNS("http://www.w3.org/2000/svg",tag);
  for (const [key,value] of Object.entries(attrs)) n.setAttribute(key,value);
  return n;
};

function calendar(root, games, teams, name, jump) {
  const cells = new Map();
  const dates = [...new Set(games.map(g=>g.date))].sort();
  if (!dates.length) return cells;
  const timeline = node("div","timeline season-calendar");
  const scroll = node("div","tl-scroll");
  const grid = node("div","tl-grid");
  grid.style.setProperty("--weeks", dates.length);
  grid.append(node("div","tl-corner","Game date"));
  for (const date of dates) {
    const [month,day] = shortDate(date).split(" ");
    const head = node("div","tl-week");
    head.append(node("span","d",month),node("span","n",day));
    grid.append(head);
  }
  for (const team of teams) {
    const row = new Map();
    for (const g of games) if (g.home===team.id || g.away===team.id) {
      if (!row.has(g.date)) row.set(g.date,[]);
      row.get(g.date).push(g);
    }

    grid.append(node("strong","tl-team",team.name));
    for (const date of dates) {
      if (!row.has(date)) { grid.append(node("span","cell empty")); continue; }
      const stack = node("div","season-stack");
      for (const g of row.get(date)) {
        const home = team.id===g.home;
        const [us,them,opponent] = home ? [g.hs,g.as,g.away] : [g.as,g.hs,g.home];
        const result = us===them ? "T" : us>them ? "W" : "L";
        const cell = node("button","cell "+(home?"home":"away")+" r-"+result);
        cell.dataset.game=g.id;
        const label = (g.neutral?"N ":home?"vs ":"@ ")+name(opponent);
        cell.title = team.name+" · "+date+" · "+label+" · "+result+" "+us+"–"+them;
        cell.setAttribute("aria-label",cell.title);
        cell.append(node("span","season-opponent",label),node("span","res",result+" "+us+"–"+them));
        cell.onclick=()=>jump(g);
        if (!cells.has(g.id)) cells.set(g.id,[]);
        cells.get(g.id).push(cell);
        stack.append(cell);
      }
      grid.append(stack);
    }
  }
  scroll.append(grid);
  timeline.append(scroll,node("small","muted","@ designated away · vs designated home · N neutral · Select a game for details"));
  root.append(timeline);
  return cells;
}

export function seasonTravel(root,{games,teams,name,teamId,map,league,markets,choose,fullSeason,facts,seasonGames,closeTrack}) {
  const panel = node("section","season-map");
  const heading = node("div","season-map-heading");
  const svg = svgNode("svg",{viewBox:"0 0 960 600",role:"img","aria-label":"Game sites in gold and approximate team markets in blue"});
  svg.append(svgNode("path",{d:map.land,fill:"#24496d"}),svgNode("path",{d:map.borders,stroke:"#7291ad",fill:"none"}));
  const point = g => g.site && coordinates(g.site,map,league);
  const mapped = games.filter(point).length;
  heading.append(node("strong","","Season map"),node("span","",mapped+" of "+games.length+" games mapped"));
  const legend = node("div","season-legend");
  for (const [city,xy] of markets) {
    const dot = svgNode("circle",{cx:xy[0],cy:xy[1],r:14,stroke:"#7edaff",fill:"#55caff44","stroke-width":3});
    const title = svgNode("title",{});
    title.textContent = city+" · approximate team market";
    dot.append(title);
    svg.append(dot);
  }
  if (markets.size) legend.append(node("span","market-key","Approximate markets · "+[...markets.keys()].join(", ")));
  const sites = new Set();
  let scale=1;
  const points = [];
  for (const g of games) {
    const xy=point(g);
    if (!xy || sites.has(g.site.id)) continue;
    sites.add(g.site.id);
    points.push(xy);
    const pin=svgNode("circle",{cx:xy[0],cy:xy[1],r:9,fill:"#ffc34b",stroke:"#10294b","stroke-width":3});
    const title=svgNode("title",{});
    title.textContent=g.site.name;
    pin.append(title);
    pin.onclick=()=>choose(g.site.id);
    svg.append(pin);
  }
  // Fit the initial route before following individual stops.
  if (teamId && points.length) {
    const frame = [...points,...markets.values()];
    const xs = frame.map(p=>p[0]), ys = frame.map(p=>p[1]);
    const left=Math.min(...xs), right=Math.max(...xs), top=Math.min(...ys), bottom=Math.max(...ys);
    const width=Math.min(960,Math.max(300,right-left+100,(bottom-top+120)*1.6));
    const height=width/1.6;
    const x=Math.max(0,Math.min(960-width,(left+right-width)/2));
    const y=Math.max(0,Math.min(600-height,(top+bottom-height)/2-12));
    svg.setAttribute("viewBox",[x,y,width,height].join(" "));
    scale = Math.max(.55,width/960);
    for (const dot of svg.querySelectorAll("circle")) {
      dot.setAttribute("r",Number(dot.getAttribute("r"))*scale);
      dot.setAttribute("stroke-width",3*scale);
    }
  }
  if (sites.size) legend.prepend(node("span","site-key","Confirmed game sites · "+sites.size));
  const info=node("div","season-info");
  info.append(legend);
  if (mapped<games.length) info.append(node("small","","Unmapped games stay on the calendar. No travel line crosses a missing stop."));
  const controls=node("div","season-controls");
  const stop=node("div","season-stop");
  stop.setAttribute("aria-live","polite");
  const layout=node("div","season-layout");
  layout.append(svg,info);
  panel.append(heading,layout);
  root.append(panel);
  let index=-1,timer;
  function pause() {
    clearInterval(timer);
    timer=null;
    play.textContent=index===games.length-1?"Replay season":index<0?"▶︎ Play season":"▶︎ Resume";
  }
  const cells=calendar(root,games,teams,name,g=>{
    pause();
    show(games.indexOf(g));
    const card=document.getElementById("game-"+g.id);
    card.open=true;
    card.querySelector("summary").focus({preventScroll:true});
    panel.scrollIntoView({block:"center"});
  });
  const play=node("button","season-play","▶︎ Play season");
  const prev=node("button","season-prev","‹");
  const next=node("button","season-next","›");
  prev.setAttribute("aria-label","Previous game");
  next.setAttribute("aria-label","Next game");
  prev.disabled=true;
  if (teamId && games.length) {
    controls.append(prev,play,next);
    info.append(controls,stop,node("small","","Lines connect consecutive game sites. Actual travel routes are unknown."));
  } else if (games.length) info.append(node("small","","Choose one team to play its season."),stop);
  const layer=svgNode("g",{"pointer-events":"none"});
  svg.append(layer);
  const overview=svg.getAttribute("viewBox").split(" ").map(Number);
  let motion;
  function follow(point){
    cancelAnimationFrame(motion);
    const width=Math.min(360,overview[2]*.8), height=width/1.6;
    const target=point?[Math.max(0,Math.min(960-width,point[0]-width/2)),
      Math.max(0,Math.min(600-height,point[1]-height/2)),width,height]:overview;
    const from=svg.getAttribute("viewBox").split(" ").map(Number);
    const start=performance.now();
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    function frame(now){
      const t=reduced?1:Math.min(1,Math.max(0,(now-start)/460));
      svg.setAttribute("viewBox",target.map((v,i)=>from[i]+(v-from[i])*t*t*(3-2*t)).join(" "));
      if(t<1)motion=requestAnimationFrame(frame);
    }
    frame(start);
  }
  function show(i) {
    for (const c of cells.get(games[index]?.id)??[]) c.classList.remove("selected");
    closeTrack?.();
    index=i;
    const g=games[i], xy=point(g);
    const selected=cells.get(g.id);
    for (const c of selected) c.classList.add("selected");
    const cell=selected[0], scroll=cell.closest(".tl-scroll");
    scroll.scrollLeft+=cell.getBoundingClientRect().left-scroll.getBoundingClientRect().left-scroll.clientWidth*.55;
    prev.disabled=i===0;
    next.disabled=i===games.length-1;
    stop.replaceChildren(node("strong","",(i+1)+" / "+games.length+" · "+shortDate(g.date)),
      node("span","",name(g.away)+" "+g.as+" – "+g.hs+" "+name(g.home)),
      venueCard(g.site,facts,league,seasonGames));
    if(g.site&&!xy)stop.append(node("small","","Location unmapped"));
    const details=node("button","pchip game-return","Game details ↓");
    details.onclick=()=>{
      pause();
      const card=document.getElementById("game-"+g.id);
      if(!card)return;
      card.dataset.fromMap="true";
      if(card.open)delete card.dataset.fromMap;
      card.open=true;
      card.querySelector("summary").focus({preventScroll:true});
      card.scrollIntoView({block:"center"});
    };
    stop.append(details);
    layer.replaceChildren();
    follow(xy);
    const before=games[i-1];
    if (xy) {
      const last=before && point(before);
      if (teamId && last && before.date!==g.date && fullSeason.indexOf(g)===fullSeason.indexOf(before)+1 &&
          (last[0]!==xy[0] || last[1]!==xy[1])) {
        const bend=Math.min(70,Math.hypot(last[0]-xy[0],last[1]-xy[1])/3);
        const d="M"+last.join(" ")+" Q"+((last[0]+xy[0])/2+bend)+" "+((last[1]+xy[1])/2-bend)+" "+xy.join(" ");
        layer.append(svgNode("path",{d,class:"season-leg",pathLength:1,stroke:"#ffce60","stroke-width":4*scale,fill:"none"}));
      }
      layer.append(svgNode("circle",{cx:xy[0],cy:xy[1],r:18*scale,fill:"none",stroke:"white","stroke-width":4*scale}));
      const right = xy[0] < svg.viewBox.baseVal.x + svg.viewBox.baseVal.width/2;
      const label = svgNode("text",{x:xy[0]+(right?25:-25)*scale,y:xy[1]+7*scale,
        "text-anchor":right?"start":"end",fill:"white",stroke:"#0b2440","stroke-width":5*scale,
        "paint-order":"stroke","font-size":23*scale,"font-weight":700});
      label.textContent = g.site.city?.split(",")[0] || "";
      layer.append(label);
    }
    if (!timer || next.disabled) pause();
  }
  next.onclick=()=>{pause();show(index+1);};
  prev.onclick=()=>{pause();show(index-1);};
  play.onclick=()=>{
    if (timer) return pause();
    timer=setInterval(()=>show(index+1),2600);
    play.textContent="Ⅱ Pause";
    if (index<0 || index===games.length-1) show(0);
  };
  function focusGame(game){
    const i=games.indexOf(game);
    if(i<0)return;
    pause();
    if(i!==index)show(i);
    else closeTrack?.();
    panel.scrollIntoView({block:"center"});
  }
  return Object.assign(()=>{pause();cancelAnimationFrame(motion);},{focusGame,pause});
}
