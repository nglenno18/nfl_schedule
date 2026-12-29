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
  const rivals=sites.flatMap(site=>teams.filter(t=>site.hosts.has(t.id)).map(t=>({
    id:t.id,short:t.name.split(" ").at(-1),label:t.name+" · "+site.label,point:site.point,selected:opponentIds.has(t.id),enabled:true
  })));
  const tools=node("div","league-tools"),mode=node("div","league-mode");
  const choices=node("div","league-choices"),row=node("div","league-teams");
  const stadiums=button("league-stadiums","Stadiums","Stadiums",()=>activate("stadiums"));
  const opponents=button("league-opponents","Opponents","Opponents",()=>activate("opponents"));
  const league=button("atlas-league","League","League map",()=>activate("stadiums"));
  zoom.append(league);
  mode.append(stadiums);
  if(teams.length)mode.append(opponents);
  tools.append(mode,choices,row);
  canvas.after(tools);
  choices.setAttribute("aria-live","polite");
  const pressed=(b,value)=>b.setAttribute("aria-pressed",String(value));
  function clubButton({id,name},label){
    const b=button("league-club",label,name,()=>leagueFilter("opponents",id));
    b.dataset.team=id;
    b.title=name;
    pressed(b,opponentIds.has(id));
    return b;
  }
  const division=allTeams.find(t=>t.id===teamId)?.division;
  const peers=teams.filter(t=>division&&t.division===division);
  if(peers.length){
    const heading=division.replace(/-([NSEWC])$/,(_,key)=>
      " "+({N:"North",S:"South",E:"East",W:"West",C:"Central"})[key]).replace("-"," ");
    row.append(node("span","",heading));
    // Use full period nicknames for relocated and retired franchises.
    for(const team of peers){
      const code=/^[A-Z]{2,3}$/.test(team.id)&&!["ARI","LV","TEN","LAR","LAC","IND"].includes(team.id)
        &&year>=1970?team.id:team.name.split(" ").at(-1);
      row.append(clubButton(team,code));
    }
  }
  const others=teams.filter(t=>!peers.includes(t));
  if(others.length){
    const picker=node("select","league-more");
    picker.setAttribute("aria-label","Other opponents in "+year);
    picker.add(new Option(peers.length?"More":"Pick opponent",""));
    for(const team of others){
      if(opponentIds.has(team.id))row.append(clubButton(team,team.name.split(" ").at(-1)));
      else picker.add(new Option(team.name,team.id));
    }
    picker.onchange=()=>{if(picker.value)leagueFilter("opponents",picker.value);};
    if(picker.length>1)row.append(picker);
  }
  let active="";
  function setMode(value){
    active=value;
    choices.replaceChildren();
    pressed(league,!!active);
    pressed(stadiums,active==="stadiums");
    pressed(opponents,active==="opponents");
  }
  setMode("");
  function choose(members){
    if(members.length===1&&members[0].enabled)return leagueFilter(active,members[0].id);
    choices.replaceChildren();
    for(const item of members){
      const b=button("league-choice",item.label,item.label,()=>leagueFilter(active,item.id));
      if(active==="opponents")b.dataset.team=item.id;
      pressed(b,item.selected);
      b.disabled=!item.enabled;
      if(b.disabled)b.append(" · No matching games");
      choices.append(b);
    }
    choices.querySelector("button:enabled")?.focus({preventScroll:true});
  }
  function draw(layer,{value,x,y}){
    layer.replaceChildren();
    const w=svg.clientWidth,h=svg.clientHeight;
    // The two console-era toolbars are above the map, freeing the right
    // edge of the projection for East Coast locations on narrow screens.
    const toolbarAbove=zoom.offsetTop<0;
    const frame=routeFrame(sites,w,h,undefined,toolbarAbove);
    const scale=frame.scale/value;
    const left=frame.cx-(w/2+x)*scale,top=frame.cy-(h/2+y)*scale;
    svg.setAttribute("viewBox",[left,top,w*scale,h*scale].join(" "));
    const plot=svgNode("g",{transform:"translate("+left+" "+top+") scale("+scale+")"});
    layer.append(plot);
    const pins=active==="opponents"?rivals:sites;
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
      mark.onclick=()=>choose(members);
      mark.onkeydown=e=>{
        if(e.key!=="Enter"&&e.key!==" ")return;
        e.preventDefault();
        choose(members);
      };
      plot.append(mark);
    }
    return active==="opponents"?clubs.size+" opponents":sites.length+" mapped stadiums";
  }
  return {setMode,draw,get active(){return active;}};
}
