import {styleAtlas,eraMarker} from "./era-atlas.js";
import {leagueAtlas} from "./league-atlas.js";
import {atlasControls,zoomStep} from "./atlas-controls.js";
import {stadiumRoute,drawStadiumRoute,routeFrame,routeGeography,routeGroups,clusterFrame,closestScale} from "./stadium-route.js";
import {teamMark} from "./era.js";
import {coordinates,venueCard} from "./stadium-history.js";
import {addVenueNews} from "./venue-news.js";
import {gameStory} from "./franchise-highlights.js";
// Dates are the common unit across the archive. Empty dates do not imply byes.
const node = (tag, cls, text = "") => Object.assign(document.createElement(tag), {className:cls,textContent:text});
const shortDate = date => new Date(date+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"});
const svgNode = (tag,attrs) => {
  const n = document.createElementNS("http://www.w3.org/2000/svg",tag);
  for (const [key,value] of Object.entries(attrs)) n.setAttribute(key,value);
  return n;
};

function calendar(root, games, teams, name, jump, highlights, stories) {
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
        const disputed=g.venueEvidence?.designationDisputed;
        const role=disputed?"disputed":g.neutral?"neutral":home?"home":"away";
        const cell = node("button","cell "+role);
        cell.dataset.game=g.id;
        const label = (disputed?"? ":g.neutral?"N ":home?"vs ":"@ ")+name(opponent);
        cell.title = team.name+" · "+date+" · "+label+" · "+result+" "+us+"–"+them;
        cell.title+=" · "+(disputed?"Home designation disputed":g.neutral?"Neutral site":home?"Designated home":"Designated away");
        if(!disputed&&g.neutral===null)cell.title+=" · Neutral status unknown";
        if(highlights?.has(g)){
          cell.classList.add("filter-match");
          cell.title+=" · Matches filters";
        }
        if(stories.has(g.id)){
          cell.classList.add("has-game-story");
          cell.title+=" · Game story · "+stories.get(g.id).event.title;
        }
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
  timeline.append(scroll);
  root.append(timeline);
  return cells;
}

// Apply period print treatments without changing the underlying geography.
function seasonAtlas(svg,map,sites,markets,choose,setContext,explorer,onLeague,onReturn){
  const base=svgNode("g",{}), layer=svgNode("g",{"pointer-events":"none"});
  svg.append(svgNode("path",{d:map.land,fill:"var(--land)"}),
    svgNode("path",{d:map.borders,stroke:"var(--border)",fill:"none","vector-effect":"non-scaling-stroke"}),base,layer);
  let current,gameZoom=1,animation;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const controls=atlasControls(svg,draw,()=>{
    current.fit=true;
    current.local=false;
    if(explorer.active){
      explorer.setMode("");
      onReturn(!!current.route);
    }
  },
    {stepZoom,
      minZoom:()=>Math.min(.5,frame().scale/(2*Math.max(960/svg.clientWidth,600/svg.clientHeight))),
      maxZoom:()=>Math.max(8,frame().scale/closestScale),
      onInput(){
        // Stop synchronously. A queued settle frame could overwrite Fit,
        // pan or pinch before the next controls redraw.
        cancelAnimationFrame(animation);
        explorer.clearChoices();
        current.manual=true;
      }});
  function frame(){
    return explorer.active?explorer.frame():current.frame;
  }
  // Pan is measured in screen pixels relative to a layer's Fit frame.
  // Carry the actual projected center and scale across layers unchanged.
  function place({cx,cy,scale}){
    const from=frame();
    controls.center(from.scale/scale,(from.cx-cx)/scale,(from.cy-cy)/scale);
  }
  function zoomGroup(members,toolbarAbove=false){
    const scale=frame().scale/controls.view.value;
    const target=clusterFrame(members,svg.clientWidth,svg.clientHeight,scale,toolbarAbove);
    if(!target)return false;
    const focused=svg.contains(document.activeElement);
    explorer.clearChoices();
    current.manual=true;
    place(target);
    draw();
    if(focused){
      const ids=new Set(members.map(m=>String(m.id??m.number)));
      const pins=svg.querySelectorAll(".route-pin,[data-site]");
      const first=[...pins].find(p=>ids.has(p.dataset.site??p.dataset.number));
      (first??svg).focus({preventScroll:true});
    }
    return true;
  }
  function expand(members,open){
    if(!zoomGroup(members))explorer.chooseShared(members,open);
  }
  function league(mode,view){
    if(!explorer.active)onLeague(view?.route);
    explorer.setMode(mode);
    // League bounds include every season venue, even after a filter change.
    controls.center(view?.value??1,view?.x,view?.y);
    draw();
  }
  function stepZoom(factor){
    const {value,x,y}=controls.view;
    if(explorer.active)return controls.zoom(factor);
    // Button zoom follows the selected venue. After a drag
    // or pinch, retain the user's projection center and magnification.
    if(current.route&&current.xy&&factor>1&&value>=1&&!x&&!y){
      current.fit=false;
      current.center=current.xy;
    }
    controls.zoom(factor);
  }
  function drawRoute(w,h){
    const {route,open,xy,origin}=current;
    const overview=routeFrame(route.pins,w,h);
    function paint(frame,from,settling=false){
      if(frame){
        controls.center(overview.scale/frame.scale);
        current.center=[frame.cx,frame.cy];
      }
      const {x,y,value}=controls.view;
      const scale=overview.scale/value;
      const [cx,cy]=current.fit?[overview.cx,overview.cy]:current.center;
      current.frame={cx,cy,scale:overview.scale};
      const left=cx-(w/2+x)*scale,top=cy-(h/2+y)*scale;
      const focused=layer.contains(document.activeElement);
      layer.replaceChildren();
      svg.setAttribute("viewBox",[left,top,w*scale,h*scale].join(" "));
      // Geographic context follows pan, Fit, cluster drill-down and selection.
      // It remains visible even when a map label cannot fit around the pins.
      setContext(routeGeography(route.pins,{left,top,scale,w,h}));
      const travel=drawStadiumRoute(layer,route,{left,top,scale,w,h,open,origin:from,settling,expand});
      if(focused)layer.querySelector(".route-pin.selected")?.focus({preventScroll:true});
      return travel;
    }
    const target=current.local?routeFrame(route.pins,w,h,xy):null;
    current.local=false;
    current.origin=null;
    if(!origin||reduced.matches)return paint(target);

    // Fit only this pair. Even a very short leg needs space between tap targets.
    const start=routeFrame([origin,{point:xy}],w,h);
    const [a,b]=origin.point;
    const separation=Math.hypot(a-xy[0],b-xy[1]);
    if(separation/start.scale<100){
      start.scale=separation/100;
      start.cx=(a+xy[0])/2;
      start.cy=(b+xy[1])/2-10*start.scale;
    }
    const advance=paint(start,origin);
    advance(0);
    const began=performance.now();
    function tick(now){
      const elapsed=Math.max(0,now-began);
      if(elapsed>=1440||reduced.matches){
        paint(target);
        return;
      }
      if(elapsed<=1050){
        advance(Math.min(1,elapsed/900));
      }else{
        // Ease back to the local view about the destination. Interpolate
        // in screen space so large changes of scale never lose the star.
        const t=(elapsed-1050)/390;
        const f=t*t*(3-2*t);
        const scale=start.scale*(target.scale/start.scale)**f;
        const center=(p,u,v)=>p+scale*((1-f)*(u-p)/start.scale+f*(v-p)/target.scale);
        paint({scale,cx:center(xy[0],start.cx,target.cx),cy:center(xy[1],start.cy,target.cy)},null,true);
      }
      animation=requestAnimationFrame(tick);
    }
    animation=requestAnimationFrame(tick);
  }
  function draw(){
    cancelAnimationFrame(animation);
    if(!current||!svg.clientWidth)return;
    const {site,xy,paths,route,context,fit}=current;
    base.replaceChildren();
    // Reveal league sites beyond the first step out of Fit without
    // resetting to national bounds or interrupting an active pinch.
    if(!explorer.active&&controls.view.value<.7&&current.frame){
      const {x,y,value}=controls.view;
      const {cx,cy}=current.frame,scale=current.frame.scale/value;
      onLeague();
      explorer.setMode("stadiums");
      place({cx:cx-x*scale,cy:cy-y*scale,scale});
    }
    if(explorer.active){
      setContext(explorer.draw(layer,controls.view,zoomGroup));
      return;
    }
    if(route)return drawRoute(svg.clientWidth,svg.clientHeight);
    setContext(site?.city??"");
    layer.replaceChildren();
    const {x,y,value:zoom}=controls.view;
    const visibleMarkets=xy?markets:context;
    const fitTrip=fit&&paths.length;
    const points=fitTrip?paths.flat():current.unselected&&sites.size?
      [...sites.values()].map(s=>s.point):[...visibleMarkets.values()];
    const bounds=k=>[Math.min(...points.map(p=>p[k])),Math.max(...points.map(p=>p[k]))];
    const [west,east]=bounds(0),[north,south]=bounds(1);
    const w=svg.clientWidth,h=svg.clientHeight;
    const overview=points.length?[(east+west)/2,(north+south)/2]:[480,300];
    const extent=fitTrip&&points.length?
      Math.max(.32,200/w,
        (east-west)/Math.max(1,w-120),(south-north)/Math.max(1,h-116)):
      xy?Math.max(.32,200/w):points.length?
        Math.max(160/w,(east-west)*1.6/w,(south-north)*1.85/h):Math.max(960/w,600/h);
    // Clearing a game drops the marker and travel leg, but retains the
    // projection (including a fitted leg) until the user asks for Fit.
    const held=current.unselected&&!fit&&current.frame;
    const scale=(held?held.scale:extent)/zoom;
    // Keep the same projection center during a pinch, even as it crosses 1x.
    // Only an explicit selection or Fit changes the center.
    const [cx,cy]=held?[held.cx,held.cy]:fitTrip?overview:xy??overview;
    current.frame={cx,cy,scale:held?held.scale:extent};
    const left=cx-(w/2+x)*scale,top=cy-(h/2+y)*scale;
    svg.setAttribute("viewBox",[left,top,w*scale,h*scale].join(" "));
    const printed=svg.closest(".printed-map");
    const edge=printed?9:5;
    const occupied=printed?[]:[[0,112,22],[0,112,39]];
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
      const a=Math.max(edge,Math.min(w-length-edge,x-length/2));
      // Match the printed map's route and League reservations. Leave
      // space for text above its baseline and for the stadium label's inset.
      let minBaseline=printed&&a<142?79+16:14;
      if(a+length>w-(printed?59:54))minBaseline=printed?148+16:148;
      for(const dy of (selected?[-19,32]:[-12,21])){
        // Slide a nearby caption by at most one line, never the pin.
        let b=y+dy;
        if(printed&&dy>0&&b>=minBaseline-24)b=Math.max(b,minBaseline);
        if(b<minBaseline||b>h-5||length>w-2*edge||(a<145&&b>h-32)||occupied.some(([l,r,v])=>a<r+8&&a+length>l-8&&Math.abs(v-b)<18))continue;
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
    for(const [city,p] of visibleMarkets){
      const title=svgNode("title",{});
      title.textContent=city+" · approximate team market";
      dot(p,7,"#55caff44","var(--ink)").append(title);
    }
    function drawMarker(point,selected,parent){
      const marker=eraMarker(svg,selected);
      if(!marker)return false;
      marker.setAttribute("transform","translate("+point.join(" ")+") scale("+scale+")");
      parent.append(marker);
      return true;
    }
    const gamePins=xy||current.unselected?[...sites].map(([id,item])=>({...item,id,selected:id===site?.id})):[];
    const groups=routeGroups(gamePins,left,top,scale);
    for(const {x,y,pin,members} of groups){
      const {id,point,selected}=pin;
      if(x<0||x>w||y<0||y>h)continue;
      const target=svgNode("g",{class:"game-pin","data-site":id,role:"button",tabindex:0});
      target.style.cursor="pointer";
      const title=svgNode("title",{});
      title.textContent=members.map(m=>m.site.name).join(" / ");
      target.setAttribute("aria-label",title.textContent);
      target.append(title);
      dot(point,17,"transparent","transparent",target);
      if(!selected&&!drawMarker(point,false,target))dot(point,4,"var(--ink)","var(--land)",target);
      if(members.length>1){
        const at=[point[0]+11*scale,point[1]-10*scale];
        dot(at,8,"#12263a","white",target);
        const count=svgNode("text",{x:at[0],y:at[1]+3.5*scale,"text-anchor":"middle",
          "font-size":10*scale,"font-weight":750,fill:"white"});
        count.textContent=members.length;
        target.append(count);
      }
      target.onclick=()=>members.length>1?expand(members,m=>choose(m.id)):choose(id);
      target.onkeydown=e=>{
        if(e.key!=="Enter"&&e.key!==" ")return;
        e.preventDefault();
        target.onclick();
      };
      base.append(target);
    }
    for(const [a,b] of paths){
      const path=svgNode("path",{d:"M"+a.join(" ")+" L"+b.join(" "),stroke:"var(--pin)","stroke-width":2*scale,fill:"none"});
      path.setAttribute("class","season-leg");
      path.setAttribute("pathLength",1);
      layer.append(path);
      dot(a,3,"white","#10294b",layer);
    }
    if(xy){
      dot(xy,9,"var(--pin)","white",layer).setAttribute("class","active-site");
      drawMarker(xy,true,layer);
      label(xy,site.city?.split(",")[0].toUpperCase(),true);
      label(xy,site.name,true);
    }
    const named=new Set([site?.city?.split(",")[0],site?.name]);
    for(const {pin:{site:s,point:p}} of groups){
      const text=zoom>1?s.name:s.city?.split(",")[0];
      if(s.id!==site?.id&&!named.has(text)){label(p,text);named.add(text);}
    }
    for(const [city,p] of visibleMarkets)if(!named.has(city))label(p,city);
  }
  const observer=new ResizeObserver(()=>{
    if(current?.route&&!current.manual&&!current.fit)current.local=true;
    draw();
  });
  observer.observe(svg);
  return {
    select(site,xy,{paths=[],route,context=new Map(),open,initial}={}){
      // Initial load fits the sequence. Going back restores the
      // user's game scale, including after a game with no verified point.
      explorer.clearChoices();
      if(explorer.active)explorer.setMode("");
      else if(current?.xy&&!current.route)gameZoom=controls.view.value;
      if(route)controls.center(1);
      else controls.center(xy?gameZoom:1);
      const local=!!(route&&xy&&!initial);
      const last=current?.route?.pins.find(p=>p.selected);
      const origin=local&&last&&route.pins.find(p=>p.number===last.number&&!p.selected&&
        (p.point[0]!==xy[0]||p.point[1]!==xy[1]));
      current={site,xy,paths,route,context,open,local,origin,fit:!!route&&!local};
      draw();
    },
    deselect(){
      explorer.clearChoices();
      current={unselected:true,frame:current.frame,paths:[],context:markets};
      draw();
    },
    league,
    leagueView:()=>controls.view,
    zoom:stepZoom,
    fit:controls.fit,
    destroy(){cancelAnimationFrame(animation);observer.disconnect();controls.destroy();}
  };
}

export function seasonTravel(root,{year,stories,venueNews,singleSeason,teamAt,games:matches,teams,name,teamId,map,league,markets,teamMarkets,choose,fullSeason,
  facts,seasonGames,closeTrack,prepareGame,allTeams,opponentIds,siteId,venues,leagueFilter}) {
  // A single team always sits under the map. A range still lists only
  // matching games, while one selected season highlights matches in place.
  const inlineRow=!!teamId&&teams.length===1;
  const showFullSeason=inlineRow&&singleSeason;
  const games=showFullSeason?fullSeason:matches;
  const highlights=showFullSeason&&(siteId||opponentIds.size)?new Set(matches):null;
  const homeMatches=matches.filter(g=>g.home===teamId);
  const panel=node("section","season-map");
  const heading=node("div","season-map-heading");
  const svg=svgNode("svg",{role:"group",tabindex:0,"aria-description":"Use plus, minus or the wheel to zoom, arrows to pan and Home to fit the map.","aria-label":"Gold game sites and blue approximate markets"});
  const point=g=>g?.site&&coordinates(g.site,map,league);
  const sites=new Map();
  for(const g of matches)if(point(g))sites.set(g.site.id,{site:g.site,point:point(g)});
  const geo=node("small","atlas-context");
  let styledYear,pauseTour;
  const era=node("strong","");
  function style(y){
    styledYear=y;
    const decade=Math.floor(y/10)*10;
    panel.dataset.era=decade;
    panel.classList.toggle("printed-map",decade<1990);
    era.textContent=y+" "+(y<1922?"APFA":"NFL");
    era.title=decade+"s · illustrated map";
    era.append(node("small",""," Illustrated map"));
    const palettes=[
      ["#efdfbb","#c9bfa5","#433424","#8d2d16"],["#e9dfbd","#abc0b8","#374436","#883920"],
      ["#efe4c9","#b6c9cf","#273c4e","#903722"],["#fff3cc","#90bbd0","#1c445b","#a0302b"],
      ["#f5e5bb","#a0c5bf","#243f39","#943321"],["#f3d49a","#98a993","#403c23","#943517"],
      ["#e5e0d1","#82b6d9","#14385e","#a12233"],["#90b28c","#a5c1d3","#17344a","#ffe19b"],
      ["#d8e3d4","#b1c9dc","#14243a","#e0a458"],["#e8eedf","#b4d9ec","#173d56","#a02c26"],
      ["#ecf2eb","#b9d8ea","#123753","#a33019"]
    ];
    const colors=palettes[(decade-1920)/10]??palettes.at(-1);
    // Mix only the paper and water with white. Leave markers and text at full contrast.
    ["land","water","ink","pin"].forEach((key,i)=>{
      const tint=decade>=1970&&decade<=2000?(i===0?85:82):i===0?42:55;
      panel.style.setProperty("--"+key,i<2&&decade!==1990&&decade!==2000?"color-mix(in srgb, "+colors[i]+" "+tint+"%, white)":colors[i]);
    });
    styleAtlas(panel,svg,y);
    // Changing era borders resizes the inline row. A clamped scrollLeft
    // at its far end must not stop a stadium tour or reselect the last game.
    if(inlineRow)cancelFollow();
  }
  const mapped=matches.filter(point).length+" of "+matches.length+(highlights?" matches mapped":" games mapped");
  const coverage=node("span","",mapped);
  heading.append(coverage);
  const layout=node("div","season-layout"), canvas=node("div","atlas-canvas");
  const info=node("div","season-info"),stop=node("div","season-stop");
  stop.setAttribute("aria-live","polite");
  const controls=node("div","season-controls");
  function button(cls,text,label,action){
    const b=node("button",cls,text);
    b.type="button";
    b.setAttribute("aria-label",label);
    b.onclick=action;
    return b;
  }
  // Changes of theme and map height must not move a visible button out
  // from under the user's finger. Timeline jumps still reveal the map.
  let stepping=false;
  function step(action,anchor=controls){
    const bounds=anchor.getBoundingClientRect();
    if(bounds.bottom<=0||bounds.top>=innerHeight)return action();
    stepping=true;
    try{action();}finally{stepping=false;}
    const shift=anchor.getBoundingClientRect().top-bounds.top;
    if(shift)window.scrollBy({top:shift,behavior:"instant"});
  }
  const stepGame=to=>step(()=>show(to),gameStep);
  let index=0,explicitSelection=false;
  const prev=button("season-prev","‹","Previous game",()=>stepGame(index-1));
  const next=button("season-next","›","Next game",()=>stepGame(index+1));
  const positionText=button("game-position","","Return to selected game",()=>stepGame(index));
  const gameStep=node("div","game-step");
  gameStep.setAttribute("role","group");
  gameStep.setAttribute("aria-label","Game navigation");
  const counter=node("span","game-counter");
  positionText.append(counter);
  if(highlights)positionText.append(node("span","calendar-matches",matches.length+(matches.length===1?" match":" matches")));
  gameStep.append(prev,positionText,next);
  gameStep.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const to={Home:0,End:games.length-1,ArrowLeft:index-1,ArrowRight:index+1}[e.key];
    if(!Number.isInteger(to))return;
    e.preventDefault();
    stepGame(to);
  };
  if(games.length&&!inlineRow)controls.append(gameStep);
  const eraStep=node("div","stadium-step");
  const back=button("","‹","Previous stadium",()=>browse(eraIndex-1));
  const range=button("era-range","","Show stadium history",()=>browse(eraIndex));
  const forward=button("","›","Next stadium",()=>browse(eraIndex+1));
  let browse,eraIndex;
  eraStep.setAttribute("role","group");
  eraStep.setAttribute("aria-label","Stadium eras");
  eraStep.append(back,range,forward);
  const eraName=node("span","era-name"),eraDates=node("span","era-dates");
  range.append(eraName,eraDates);
  function setStadium(stops,i,open,curated){
    const {a,b,site}=stops[i];
    browse=to=>step(()=>open(to));
    eraIndex=i;
    back.disabled=!i;
    forward.disabled=i===stops.length-1;
    const span=a+(a===b?"":"–"+b);
    eraName.textContent=site.name;
    eraDates.textContent="Stadium era · "+(curated?"Home ":"Listed ")+span;
    range.title=site.name+" · "+eraDates.textContent;
    range.setAttribute("aria-label","Show "+range.title);
    if(!eraStep.parentNode)controls.append(eraStep);
  }
  const zoom=node("div","atlas-zoom");
  zoom.append(button("","+","Zoom in",()=>atlas.zoom(zoomStep)),button("","−","Zoom out",()=>atlas.zoom(1/zoomStep)),
    button("atlas-fit","Fit","Fit map",()=>atlas.fit()));
  const key=node("small","atlas-key");
  key.append("● Site   ",node("span","market-key","◯ Market area"));
  canvas.append(svg,era,geo,zoom,key, node("span","atlas-north","N ✥"));
  era.className="atlas-year";
  info.append(stop);
  layout.append(canvas,info);
  panel.append(layout);
  canvas.append(heading);
  canvas.after(controls);
  root.append(panel);
  const explorer=leagueAtlas({svg,canvas,zoom,year,teamId,allTeams,seasonGames,fullSeason,point,
    venues,siteId,opponentIds,leagueFilter,activate:mode=>atlas.league(mode),node,button,svgNode});
  let previousYear,previousLabel;
  const atlas=seasonAtlas(svg,map,sites,markets,choose,text=>{
    geo.textContent=text;geo.title=text;geo.hidden=!text;
  },explorer,(route=!!panel.dataset.route)=>{
    pauseTour?.();
    previousYear=styledYear;
    previousLabel=svg.getAttribute("aria-label");
    panel.dataset.league=route?"route":"game";
    svg.setAttribute("aria-label",year+" league map");
    style(year);
  },route=>{
    delete panel.dataset.league;
    style(previousYear);
    svg.setAttribute("aria-label",previousLabel);
    // Fit the route for a filter-only overview. Keep an explicitly opened
    // game in place, including any stadium information the visitor expanded.
    if(!route&&panel.dataset.game&&!explicitSelection){
      closeTrack?.overview(homeMatches);
    }
  });
  const cells=calendar(inlineRow?layout:root,games,teams,name,g=>{
    // A filter or swipe can preview a game before the first explicit activation.
    if(panel.dataset.game===g.id&&(!stories.has(g.id)||stop.querySelector(".game-story"))){
      clear();
      delete panel.dataset.game;
      closeTrack?.();
      const label=year+" season game sites";
      if(panel.dataset.league)previousLabel=label;
      else svg.setAttribute("aria-label",label);
      key.hidden=true;
      counter.textContent="Game – of "+games.length;
      positionText.setAttribute("aria-label","Return to game "+positionText.title);
      atlas.deselect();
      return;
    }
    show(games.indexOf(g));
    stop.querySelector("summary").scrollIntoView({block:"nearest"});
  },highlights,stories);
  if(inlineRow&&cells.size){
    const timeline=layout.querySelector(".season-calendar");
    timeline.append(gameStep);
    canvas.after(timeline);
  }
  // Only user scrolling should change the game. Programmatic centering can
  // clamp at either end, where the nearest visible game may be a different one.
  const scroller=cells.values().next().value?.[0].closest(".tl-scroll");
  let alignedX=0,alignedY=0,followTimer;
  const moved=()=>scroller.scrollLeft!==alignedX||scroller.scrollTop!==alignedY;
  function cancelFollow(){
    clearTimeout(followTimer);
    alignedX=scroller?.scrollLeft;
    alignedY=scroller?.scrollTop;
  }
  function follow(){
    if(!scroller.isConnected||!moved())return;
    const bounds=scroller.getBoundingClientRect();
    const left=bounds.left+scroller.querySelector(".tl-team").offsetWidth;
    const right=bounds.right;
    const target=scroller.scrollLeft<=1?left:
      scroller.scrollWidth-scroller.clientWidth-scroller.scrollLeft<=1?right:(left+right)/2;
    const top=bounds.top+scroller.querySelector(".tl-week").offsetHeight;
    const middle=(top+bounds.bottom)/2;
    let nearest,distance=Infinity,rowDistance=Infinity;
    for(const [i,game] of games.entries()){
      for(const cell of cells.get(game.id)??[]){
        const r=cell.getBoundingClientRect();
        if(r.right<=left||r.left>=right||r.bottom<=top||r.top>=bounds.bottom)continue;
        const d=Math.abs(r.left+r.width/2-target);
        const dy=Math.abs(r.top+r.height/2-middle);
        if(d<distance||(d===distance&&dy<rowDistance)){
          nearest=i;
          distance=d;
          rowDistance=dy;
        }
      }
    }
    if(nearest!=null&&(nearest!==index||!panel.dataset.game))show(nearest,"scroll");
  }
  scroller?.addEventListener("scroll",()=>{
    clearTimeout(followTimer);
    if(moved())followTimer=setTimeout(follow,100);
  });
  function clear(){
    cancelFollow();
    for(const c of cells.get(games[index]?.id)??[]){
      c.classList.remove("selected");
      c.removeAttribute("aria-current");
    }
    stop.replaceChildren();
  }
  function openDetails(){
    explicitSelection=true;
    const selected=games[index];
    let story=stop.querySelector(".game-story");
    if(!story&&stories.has(selected.id)){
      story=gameStory(stories.get(selected.id),stop.querySelector(".venue-card"));
      stop.append(story);
    }
    if(story)story.open=true;
    const more=stop.querySelector(".venue-more");
    more.open=true;
    (story??more).querySelector("summary").focus({preventScroll:true});
    stop.scrollIntoView({block:"start"});
  }
  function show(i,mode="select"){
    const g=games[i];
    if(!g)return;
    delete panel.dataset.league;
    if(mode!=="preview")explicitSelection=true;
    const expanded=panel.dataset.game&&stop.querySelector(":scope > .venue-card .venue-more[open]");
    clear();
    const disputed=g.venueEvidence?.designationDisputed;
    const versus=g.neutral||disputed?" vs ":" at ";
    const qualifier=disputed?" · Home designation disputed":g.neutral?" · Neutral site":"";
    const clubName=id=>name(id).endsWith("Football Team")?"Washington":name(id).split(" ").at(-1);
    closeTrack?.(g,clubName(g.away)+versus+clubName(g.home));
    index=i;
    panel.dataset.game=g.id;
    delete panel.dataset.route;
    coverage.textContent=mapped;
    coverage.removeAttribute("title");
    key.hidden=!!point(g);
    key.textContent="○ Approx. markets";
    svg.setAttribute("aria-label",point(g)?g.site.name+" · "+(g.site.city??""):"Season overview · selected game location unavailable");
    style(year);
    positionText.classList.remove("game-return");
    positionText.removeAttribute("aria-description");
    const position=(i+1)+" / "+games.length+" · "+shortDate(g.date);
    positionText.title=position+" · "+name(g.away)+versus+name(g.home)+qualifier;
    positionText.setAttribute("aria-label","Center game "+positionText.title+
      (highlights?" · "+matches.length+" matching games":""));
    positionText.disabled=false;
    prev.disabled=i===0;
    next.disabled=i===games.length-1;
    const selected=cells.get(g.id)??[];
    for(const c of selected){c.classList.add("selected");c.setAttribute("aria-current","true");}
    const cell=selected.find(c=>c===document.activeElement)??selected[0];
    if(cell&&mode!=="scroll"){
      const scroll=cell.closest(".tl-scroll");
      const box=scroll.getBoundingClientRect(),target=cell.getBoundingClientRect();
      scroll.scrollLeft+=target.left-box.left-(scroll.clientWidth+scroll.querySelector(".tl-team").offsetWidth-target.width)/2;
      if(target.bottom>box.bottom||target.top<box.top+44)scroll.scrollTop+=target.top-box.top-46;
      cancelFollow();
    }
    const score=node("div","season-score");
    for(const [id,n,role] of [[g.away,g.as,"Away"],[g.home,g.hs,"Home"]]){
      const mark=teamMark(id,name(id),league,{year,periodOnly:true});
      const club=node("span","score-club",clubName(id));
      club.title=qualifier?name(id)+qualifier:role+" · "+name(id);
      if(role==="Away")score.append(mark,club,node("b","",n));
      else score.append(node("span","score-separator","–"),node("b","",n),club,mark);
    }
    const line=node("div","season-date");
    line.append(node("strong","",shortDate(g.date)),score,
      button("game-return","ⓘ","Game details",openDetails));
    counter.textContent="Game "+(i+1)+" of "+games.length;
    const xy=point(g),before=games[i-1],last=point(before);
    const hosts=g.neutral||disputed?null:name(g.home);
    const venue=venueCard(g.site,facts,league,seasonGames,{year,teamId,gameId:g.id,hosts,unmapped:!xy});
    addVenueNews(venue,venueNews,teamId,g.site?.id,year,stories.has(g.id)?g.id:null);
    const status=prepareGame(venue,g);
    line.setAttribute("role","group");
    line.setAttribute("aria-label",position+" · "+status+" · "+name(g.away)+" "+g.as+versus+name(g.home)+" "+g.hs+(disputed?qualifier:""));
    const story=mode==="select"&&stories.get(g.id);
    stop.append(line,story?gameStory(story,venue):venue);
    if(expanded&&!stories.has(g.id))venue.querySelector(".venue-more").open=true;
    const consecutive=teamId&&last&&xy&&before.date!==g.date&&fullSeason.indexOf(g)===fullSeason.indexOf(before)+1;
    const context=new Map([g.away,g.home].map(id=>teamMarkets.get(id)).filter(Boolean));
    key.hidden=!!xy||!context.size;
    atlas.select(g.site,xy,{paths:consecutive&&String(last)!==String(xy)?[[last,xy]]:[],context});
  }
  function focusVenue(stops,i,open,curated,pause,initial){
    pauseTour=pause;
    const focused=eraStep.contains(document.activeElement);
    clear();
    delete panel.dataset.league;
    delete panel.dataset.game;
    panel.dataset.route="true";
    const {a,b,site,point}=stops[i];
    style(year>=a&&year<=b?year:a);
    key.hidden=true;
    svg.setAttribute("aria-label",site.name+(point?" · home venue":" · location unmapped"));
    setStadium(stops,i,open,curated);
    const hosts=teamAt(teamId,year>=a&&year<=b?year:a);
    const card=venueCard(site,facts,league,seasonGames,{year,teamId,a,b,curated,hosts});
    addVenueNews(card,venueNews,teamId,site.id,a);
    // Let the visitor inspect a source, photograph or statistic without
    // having the tour replace the card mid-interaction.
    card.addEventListener("click",pause);
    card.addEventListener("focusin",pause);
    stop.append(card);
    if(focused&&(!eraStep.contains(document.activeElement)||document.activeElement.disabled))range.focus({preventScroll:true});
    if(!point)stop.append(node("small","","Location unmapped"));
    if(games[index]){
      positionText.classList.add("game-return");
      positionText.setAttribute("aria-label","Return to selected game");
      positionText.setAttribute("aria-description",positionText.title);
    }
    const route=stadiumRoute(stops,i,curated);
    const {number,total}=route;
    const shared=point&&route.pins.some(pin=>!pin.selected&&String(pin.point)===String(point));
    coverage.textContent=number?"Stadium "+number+" of "+total:"Location unmapped";
    if(number&&!point)coverage.textContent+=" · Unmapped";
    else if(shared)coverage.textContent+=" · Shared point";
    else if(site.precision&&site.precision!=="facility")coverage.textContent+=" · Approx.";
    coverage.title="Teal arrows follow first use; purple dashes indicate documented returns. Home dates may overlap; these are not necessarily relocations or game-by-game travel. Unmapped stadiums stay on the timeline.";
    atlas.select(site,point,{route,open,initial});
    if(!initial&&!stepping)panel.scrollIntoView({block:"nearest"});
  }
  function focusGame(game){
    show(games.indexOf(game));
    openDetails();
  }
  style(year);
  // Populate stadium arrows independently of opening the stadium overview.
  closeTrack?.navigation(homeMatches,setStadium);
  if(matches.length)show(games.indexOf(matches[0]),"preview");
  else {
    if(games.length){
      index=-1;
      prev.disabled=positionText.disabled=true;
      counter.textContent="Game – of "+games.length;
    }
    atlas.select();
    stop.append(node("small","","No games match these filters. Select a stadium to view its location."));
  }
  function restoreGame(mode="select"){
    if(!games.length||!(panel.dataset.route||panel.dataset.game))return;
    // Leaving the archive can restore an open story, never activate a new one.
    show(index,stop.querySelector(".game-story[open]")?"select":mode);
  }
  return Object.assign(()=>{cancelFollow();atlas.destroy();},{focusGame,focusVenue,restoreGame,
    league:atlas.league,leagueView:()=>({...atlas.leagueView(),route:panel.dataset.league==="route"})});
}
