import {teamMark} from "./era.js";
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

// Apply period print treatments without changing the underlying geography.
function seasonAtlas(svg,map,sites,markets,choose){
  const base=svgNode("g",{}), layer=svgNode("g",{"pointer-events":"none"});
  svg.append(svgNode("path",{d:map.land,fill:"var(--land)"}),
    svgNode("path",{d:map.borders,stroke:"var(--border)",fill:"none","vector-effect":"non-scaling-stroke"}),base,layer);
  let current,zoom=1;
  function draw(){
    if(!current||!svg.clientWidth)return;
    const {site,xy,paths,history,context}=current;
    const visibleMarkets=xy?markets:context;
    const points=[...visibleMarkets.values()];
    const bounds=k=>[Math.min(...points.map(p=>p[k])),Math.max(...points.map(p=>p[k]))];
    const [west,east]=bounds(0),[north,south]=bounds(1);
    const w=svg.clientWidth,h=svg.clientHeight;
    const scale=(xy?Math.max(.32,200/w):points.length?
      Math.max(160/w,(east-west)*1.6/w,(south-north)*1.85/h):Math.max(960/w,600/h))/zoom;
    const [cx,cy]=xy??(points.length?[(east+west)/2,(north+south)/2]:[480,300]);
    const left=cx-w*scale/2,top=cy-h*scale/2;
    svg.setAttribute("viewBox",[left,top,w*scale,h*scale].join(" "));
    base.replaceChildren();
    layer.replaceChildren();
    // Exclude the zoom buttons and legend as well as previously placed text.
    const occupied=[[0,112,22],[0,112,39]];
    function dot(p,r,fill,stroke,parent=base){
      const c=svgNode("circle",{cx:p[0],cy:p[1],r:r*scale,fill,stroke,"stroke-width":2*scale});
      parent.append(c);
      return c;
    }
    function label(p,text,selected=false){
      if(!text)return;
      const x=(p[0]-left)/scale,y=(p[1]-top)/scale;
      if(x<0||x>w||y<0||y>h)return;
      const t=svgNode("text",{fill:selected?"var(--pin)":"var(--ink)",stroke:"var(--land)","stroke-width":3*scale,
        "paint-order":"stroke","font-size":(selected?16:12)*scale,"font-weight":650});
      t.textContent=text;
      layer.append(t);
      const length=t.getComputedTextLength()/scale;
      for(const dy of (selected?[-19,32]:[-12,21])){
        const a=Math.max(5,Math.min(w-length-5,x-length/2)),b=y+dy;
        if((!selected&&a+length>w-125&&b>h-80)||b<14||b>h-5||length>w-10||(!selected&&a+length>w-54&&b<108)||(a<145&&b>h-32)||occupied.some(([l,r,v])=>a<r+8&&a+length>l-8&&Math.abs(v-b)<18))continue;
        occupied.push([a,a+length,b]);
        if(selected&&dy>0){
          layer.insertBefore(svgNode("rect",{x:left+(a-5)*scale,y:top+(b-16)*scale,
            width:(length+10)*scale,height:22*scale,rx:3*scale,fill:"var(--ink)"}),t);
          t.setAttribute("fill","var(--land)");
          t.setAttribute("stroke","none");
        }
        t.setAttribute("x",left+a*scale);
        t.setAttribute("y",top+b*scale);
        return;
      }
      t.remove();
    }
    if(!history){
      for(const [city,p] of visibleMarkets){
        const title=svgNode("title",{});
        title.textContent=city+" · approximate team market";
        dot(p,7,"#55caff44","var(--ink)").append(title);
      }
      for(const [id,{site,point}] of xy?sites:[]){
        const pin=dot(point,4,"var(--ink)","var(--land)");
        const title=svgNode("title",{});
        title.textContent=site.name;
        pin.append(title);
        pin.style.cursor="pointer";
        pin.onclick=()=>choose(id);
      }
    }
    for(const [a,b] of paths){
      const path=svgNode("path",{d:"M"+a.join(" ")+" L"+b.join(" "),stroke:"var(--pin)","stroke-width":2*scale,fill:"none"});
      if(history){
        path.setAttribute("stroke-dasharray",3*scale+" "+5*scale);
        if(b===xy&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
          path.append(svgNode("animate",{attributeName:"d",from:"M"+a.join(" ")+" L"+a.join(" "),
            to:path.getAttribute("d"),dur:"0.6s",begin:"indefinite",fill:"freeze"}));
        }
      }
      else {path.setAttribute("class","season-leg");path.setAttribute("pathLength",1);}
      layer.append(path);
      path.firstChild?.beginElement?.();
      dot(a,3,"white","#10294b",layer);
    }
    if(xy){
      dot(xy,9,"var(--pin)","white",layer).setAttribute("class","active-site");
      label(xy,site.city?.split(",")[0].toUpperCase(),true);
      label(xy,site.name,true);
    }
    if(!history){
      for(const {site:s,point:p} of xy?sites.values():[]){
        if(s.id!==site?.id)label(p,zoom>1?s.name:s.city?.split(",")[0]);
      }
      for(const [city,p] of visibleMarkets)if(city!==site?.city?.split(",")[0])label(p,city);
    }
  }
  const observer=new ResizeObserver(draw);
  observer.observe(svg);
  return {
    select(site,xy,paths=[],history=false,context=new Map()){
      current={site,xy,paths,history,context};
      zoom=1;
      draw();
    },
    zoom(factor){zoom=Math.max(.5,Math.min(4,zoom*factor));draw();},
    destroy(){observer.disconnect();}
  };
}

export function seasonTravel(root,{year,games,teams,name,teamId,map,league,markets,teamMarkets,choose,fullSeason,facts,seasonGames,closeTrack,openGame,hideDetails}) {
  const panel=node("section","season-map");
  const heading=node("div","season-map-heading");
  const svg=svgNode("svg",{role:"img","aria-label":"Gold game sites and blue approximate markets"});
  const point=g=>g?.site&&coordinates(g.site,map,league);
  const sites=new Map();
  for(const g of games)if(point(g))sites.set(g.site.id,{site:g.site,point:point(g)});
  const atlas=seasonAtlas(svg,map,sites,markets,choose);
  const era=node("strong","");
  function style(y){
    const decade=Math.floor(y/10)*10;
    panel.dataset.era=decade;
    era.textContent="★ "+y+" "+(y<1922?"APFA":"NFL")+" ★";
    era.title=decade+"s · illustrated map";
    era.append(node("small",""," Illustrated map"));
    const palettes=[
      ["#efdfbb","#c9bfa5","#433424","#8d2d16"],["#e9dfbd","#abc0b8","#374436","#883920"],
      ["#efe4c9","#b6c9cf","#273c4e","#903722"],["#fff3cc","#90bbd0","#1c445b","#a0302b"],
      ["#f5e5bb","#a0c5bf","#243f39","#943321"],["#f4dba8","#87afa9","#403c23","#943517"],
      ["#f2e4c9","#96bcd4","#14385e","#a12233"],["#f0e9d5","#89b6cb","#1a3951","#a13619"],
      ["#e7eddd","#accfdc","#144263","#972b17"],["#e8eedf","#b4d9ec","#173d56","#a02c26"],
      ["#ecf2eb","#b9d8ea","#123753","#a33019"]
    ];
    const colors=palettes[(decade-1920)/10]??palettes.at(-1);
    ["land","water","ink","pin"].forEach((key,i)=>panel.style.setProperty("--"+key,colors[i]));
  }
  const coverage=node("span","",games.filter(point).length+" of "+games.length+" games mapped");
  heading.append(coverage);
  const layout=node("div","season-layout"), canvas=node("div","atlas-canvas");
  const info=node("div","season-info"),stop=node("div","season-stop");
  stop.setAttribute("aria-live","polite");
  const controls=node("div","season-controls");
  const slider=node("input","season-slider");
  Object.assign(slider,{type:"range",min:1,max:games.length,value:1,disabled:games.length<2});
  slider.setAttribute("aria-label","Game position");
  function button(cls,text,label,action){
    const b=node("button",cls,text);
    b.type="button";
    b.setAttribute("aria-label",label);
    b.onclick=action;
    return b;
  }
  let index=0;
  const prev=button("season-prev","‹","Previous game",()=>show(index-1));
  const next=button("season-next","›","Next game",()=>show(index+1));
  slider.oninput=()=>show(+slider.value-1);
  slider.onchange=()=>{if(!panel.dataset.game)show(+slider.value-1);};
  const positionText=node("span","game-position");
  controls.append(prev,slider,positionText,next);
  const zoom=node("div","atlas-zoom");
  zoom.append(button("","+","Zoom in",()=>atlas.zoom(2)),button("","−","Zoom out",()=>atlas.zoom(.5)));
  const key=node("small","atlas-key");
  key.append("● Site   ",node("span","market-key","◯ Market area"));
  canvas.append(svg,era,zoom,key, node("span","atlas-north","N ✥"));
  era.className="atlas-year";
  info.append(stop);
  layout.append(canvas,info);
  panel.append(layout);
  canvas.append(heading);
  if(games.length)panel.append(controls);
  root.append(panel);
  const cells=calendar(root,games,teams,name,g=>{
    show(games.indexOf(g));
    openGame(g,false);
    panel.scrollIntoView({block:"nearest"});
  });
  function clear(keepDetails=false){
    for(const c of cells.get(games[index]?.id)??[]){
      c.classList.remove("selected");
      c.removeAttribute("aria-current");
    }
    stop.replaceChildren();
    return !keepDetails&&hideDetails();
  }
  function show(i,fromCard=false){
    const g=games[i];
    if(!g)return;
    const expanded=clear(fromCard);
    closeTrack?.();
    index=i;
    panel.dataset.game=g.id;
    key.hidden=!!point(g);
    key.textContent="○ Approximate team markets";
    svg.setAttribute("aria-label",point(g)?g.site.name+" · "+(g.site.city??""):"Season overview · selected game location unavailable");
    style(year);
    slider.value=i+1;
    const position=(i+1)+" / "+games.length+" · "+shortDate(g.date);
    slider.setAttribute("aria-valuetext",position+" · "+name(g.away)+" at "+name(g.home));
    prev.disabled=i===0;
    next.disabled=i===games.length-1;
    const selected=cells.get(g.id)??[];
    for(const c of selected){c.classList.add("selected");c.setAttribute("aria-current","true");}
    const cell=selected.find(c=>c===document.activeElement)??selected[0];
    if(cell){
      const scroll=cell.closest(".tl-scroll");
      const box=scroll.getBoundingClientRect(),target=cell.getBoundingClientRect();
      scroll.scrollLeft+=target.left-box.left-(scroll.clientWidth+scroll.querySelector(".tl-team").offsetWidth-target.width)/2;
      if(target.bottom>box.bottom||target.top<box.top+44)scroll.scrollTop+=target.top-box.top-46;
    }
    const score=node("div","season-score");
    for(const [id,n,role] of [[g.away,g.as,"Away"],[g.home,g.hs,"Home"]]){
      const mark=teamMark(id,name(id),league,{year,periodOnly:true});
      const club=node("span","score-club",name(id).endsWith("Football Team")?"Washington":name(id).split(" ").at(-1));
      club.title=role+" · "+name(id);
      if(role==="Away")score.append(mark,club,node("b","",n));
      else score.append(node("span","score-separator","–"),node("b","",n),club,mark);
    }
    const line=node("div","season-date");
    line.append(node("strong","",shortDate(g.date)),score,
      button("game-return","ⓘ","Game details",()=>openGame(g,true)));
    positionText.textContent=(i+1)+" / "+games.length;
    line.setAttribute("aria-label",position+" · "+name(g.away)+" "+g.as+" at "+name(g.home)+" "+g.hs+(g.neutral?" · Neutral":""));
    stop.append(line,venueCard(g.site,facts,league,seasonGames));
    const xy=point(g),before=games[i-1],last=point(before);
    if(g.site&&!xy)stop.querySelector(".venue-body strong").append(" · unmapped");
    const consecutive=teamId&&last&&xy&&before.date!==g.date&&fullSeason.indexOf(g)===fullSeason.indexOf(before)+1;
    const context=new Map([g.away,g.home].map(id=>teamMarkets.get(id)).filter(Boolean));
    key.hidden=!!xy||!context.size;
    atlas.select(g.site,xy,consecutive&&String(last)!==String(xy)?[[last,xy]]:[],false,context);
    if(expanded)openGame(g,false);
  }
  function focusVenue(stops,i,open,curated){
    const focused=stop.contains(document.activeElement)?document.activeElement.getAttribute("aria-label"):null;
    clear();
    delete panel.dataset.game;
    const {a,b,site,point}=stops[i];
    style(year>=a&&year<=b?year:a);
    key.hidden=true;
    svg.setAttribute("aria-label",site.name+(point?" · home venue":" · location unmapped"));
    const line=node("div","season-date");
    const back=button("","‹","Previous stadium",()=>open(i-1));
    const forward=button("","›","Next stadium",()=>open(i+1));
    back.disabled=!i;
    forward.disabled=i===stops.length-1;
    line.append(back,node("strong","",(curated?"Home period ":"Home games ")+a+(a===b?"":"–"+b)),forward);
    stop.append(line,venueCard(site,facts,league));
    if(focused){
      const target=focused==="Next stadium"&&!forward.disabled||back.disabled?forward:back;
      target.focus({preventScroll:true});
    }
    if(!point)stop.append(node("small","","Location unmapped"));
    if(games.length)stop.append(button("game-return","Return to game "+(index+1),"Return to selected game",()=>{
      show(index);
      (slider.disabled?stop.querySelector(".game-return"):slider).focus({preventScroll:true});
    }));
    const paths=[];
    for(let j=1;j<=i&&point;j++){
      const p=stops[j-1],q=stops[j];
      if(p.point&&q.point&&(curated||q.a<=p.b+1)&&String(p.point)!==String(q.point))paths.push([p.point,q.point]);
    }
    atlas.select(site,point,paths,true);
    panel.scrollIntoView({block:"nearest"});
  }
  function focusGame(game){
    show(games.indexOf(game),true);
  }
  style(year);
  if(games.length)show(0);
  else {
    atlas.select();
    stop.append(node("small","","No games match these filters. Select a stadium to view its location."));
  }
  return Object.assign(atlas.destroy,{focusGame,focusVenue,restoreGame(){if(!panel.dataset.game&&games.length)show(index);}});
}
