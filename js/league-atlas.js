import {routeFrame,routeGroups} from "./stadium-route.js";
import {eraMarker} from "./era-atlas.js";

// The map and the archive filters use the same season and facility IDs.
// A market, a visiting club and a neutral site cannot establish a home ground.
export function leagueAtlas({svg,canvas,zoom,year,teamId,allTeams,seasonGames,fullSeason,point,
  venues,siteId,opponentIds,leagueFilter,activate,node,button,svgNode}){
  const facilities=new Map(),clubs=new Set();
  for(const g of fullSeason)clubs.add(g.home===teamId?g.away:g.home);
  for(const game of seasonGames){
    const xy=point(game);
    if(!Number.isFinite(xy?.[0])||!Number.isFinite(xy?.[1]))continue;
    const {id,name,city}=game.site;
    if(!facilities.has(id))facilities.set(id,{id,short:city?.split(",")[0],label:[name,city].filter(Boolean).join(" · "),
      point:xy,selected:siteId===id,enabled:venues.has(id),hosts:new Set()});
    if(!game.neutral&&!game.venueEvidence?.designationDisputed)facilities.get(id).hosts.add(game.home);
  }
  const sites=[...facilities.values()].sort((a,b)=>Number(b.enabled)-Number(a.enabled));
  const teams=allTeams.filter(t=>clubs.has(t.id)).sort((a,b)=>a.name.localeCompare(b.name));
  for(const site of sites){
    site.rivals=teams.filter(team=>site.hosts.has(team.id));
    site.title=site.label;
    if(site.rivals.length)site.label+=" · "+site.rivals.map(t=>t.name).join(", ");
  }
  const choices=node("div","league-choices");
  choices.setAttribute("aria-live","polite");
  const league=button("atlas-league","League","League map",()=>activate("stadiums"));
  zoom.append(league);
  canvas.append(choices);
  choices.onkeydown=e=>{
    if(e.key==="Escape"){
      choices.replaceChildren();
      svg.focus({preventScroll:true});
    }
  };
  const pressed=(b,value)=>b.setAttribute("aria-pressed",String(value));
  let active="";
  function setMode(value){
    active=value;
    choices.replaceChildren();
    pressed(league,!!active);
  }
  setMode("");
  // One map pin per stadium. A visiting team's opponents can be picked
  // at their documented home grounds, including those shared by two clubs.
  function choose(members){
    const [site]=members;
    if(members.length===1&&site.enabled&&!site.rivals.length)return leagueFilter("stadiums",site.id);
    choices.replaceChildren();
    const shown=new Set();
    for(const item of members){
      const b=button("league-choice",item.title,item.title,()=>leagueFilter("stadiums",item.id));
      pressed(b,item.selected);
      b.disabled=!item.enabled;
      if(b.disabled)b.append(" · No matching games");
      choices.append(b);
      for(const team of item.rivals){
        if(shown.has(team.id))continue;
        shown.add(team.id);
        const pick=button("league-choice","vs "+team.name,"Toggle "+team.name,()=>leagueFilter("opponents",team.id));
        pick.dataset.team=team.id;
        pressed(pick,opponentIds.has(team.id));
        choices.append(pick);
      }
    }
    choices.querySelector("button:enabled")?.focus({preventScroll:true});
  }
  function chooseShared(members,open){
    choices.replaceChildren();
    for(const item of members){
      const label=item.number?item.number+" · "+item.site.name:item.site.name;
      choices.append(button("league-choice",label,label,()=>open(item)));
    }
    choices.firstElementChild.focus({preventScroll:true});
  }
  function frame(){
    return routeFrame(sites,svg.clientWidth,svg.clientHeight,undefined,zoom.offsetTop<0);
  }
  function draw(layer,{value,x,y},zoomGroup){
    layer.replaceChildren();
    const w=svg.clientWidth,h=svg.clientHeight;
    // The two console-era toolbars are above the map, freeing the right
    // edge of the projection for East Coast locations on narrow screens.
    const toolbarAbove=zoom.offsetTop<0;
    const overview=frame();
    const scale=overview.scale/value;
    const left=overview.cx-(w/2+x)*scale,top=overview.cy-(h/2+y)*scale;
    svg.setAttribute("viewBox",[left,top,w*scale,h*scale].join(" "));
    const plot=svgNode("g",{transform:"translate("+left+" "+top+") scale("+scale+")"});
    layer.append(plot);
    const pins=sites;
    const visible=routeGroups(pins,left,top,scale).filter(({x,y})=>
      x>=18&&x<=w-18&&y>=18&&y<=h-22&&(toolbarAbove||x<=w-72||y>=164)&&!(x<158&&y<(toolbarAbove?45:94)));
    const occupied=visible.map(({x,y})=>[x-19,x+19,y-19,y+19]);
    occupied.push([0,142,0,toolbarAbove?32:79],[0,40,h-25,h]);
    if(!toolbarAbove)occupied.push([w-55,w,0,149]);
    for(const {x,y,pin,members} of visible){
      if(pin.short&&(members.length===1||pin.selected)){
        const text=svgNode("text",{"text-anchor":"middle","font-size":11,"font-weight":750,
          fill:"#102b3f",stroke:"#fffdf3","stroke-width":3,"paint-order":"stroke"});
        text.textContent=pin.short;
        plot.append(text);
        const half=text.getComputedTextLength()/2+3;
        const at=[[x,y+28],[x,y-28],[x+half+20,y],[x-half-20,y]].find(([a,b])=>
          a-half>0&&a+half<w&&b>9&&b<h-9&&!occupied.some(([l,r,t,d])=>a+half>l&&a-half<r&&b+9>t&&b-9<d));
        if(at){
          const [a,b]=at;
          text.setAttribute("x",a);
          text.setAttribute("y",b+4);
          occupied.push([a-half,a+half,b-9,b+9]);
        }else text.remove();
      }
      const label=members.map(m=>m.label).join(" / ");
      const mark=svgNode("g",{class:"league-pin",role:"button",tabindex:0,"aria-label":label,
        "data-site":pin.id,"pointer-events":"all",transform:"translate("+x+" "+y+")"});
      pressed(mark,pin.selected);
      const title=svgNode("title",{});
      title.textContent=label;
      mark.append(title,svgNode("circle",{class:"league-target",r:17,fill:"transparent"}));
      if(pin.selected)mark.append(svgNode("circle",{r:15,stroke:"#102b3f","stroke-width":2,fill:"#ffd13f"}));
      const symbol=eraMarker(svg,pin.selected)??svgNode("circle",{class:"league-symbol",r:9,
        fill:pin.selected?"#943321":"#11615f",stroke:"white","stroke-width":2});
      if(!pin.enabled)symbol.setAttribute("opacity",".55");
      mark.append(symbol);
      if(members.length>1){
        mark.append(svgNode("circle",{cx:10,cy:-10,r:8,fill:"#12263a",stroke:"white"}));
        const count=svgNode("text",{x:10,y:-6.5,"text-anchor":"middle","font-size":10,"font-weight":750,fill:"white"});
        count.textContent=members.length;
        mark.append(count);
      }
      mark.onclick=()=>{
        if(members.length>1&&zoomGroup(members,toolbarAbove))return;
        choose(members);
      };
      mark.onkeydown=e=>{
        if(e.key!=="Enter"&&e.key!==" ")return;
        e.preventDefault();
        mark.onclick();
      };
      plot.append(mark);
    }
    return sites.length+" mapped stadiums";
  }
  return {setMode,draw,frame,chooseShared,clearChoices:()=>choices.replaceChildren(),get active(){return active;}};
}
