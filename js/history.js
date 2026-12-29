// Phase 3: a lazy, read-only historical explorer with its own navigation and transport.
import {buildCatalog,activeAt,marketAt,selectEvents,parseHistory,historyHash,MODES,CATEGORIES,SPEEDS} from "./history-model.js";
import {localStorage} from "./storage.js";
import {allStadiums,stadiumOf} from "./stadiums.js";

const KEY="stadium-season:history-resume:v1";
const MODE_NAMES={quick:"Quick Tour",full:"Full History",franchise:"Franchise Journey",city:"City History",custom:"Custom"};
const CATEGORY_NAMES={league:"League milestones",membership:"Membership",identity:"Name changes",move:"City moves",alignment:"Alignment",operations:"Organizational links",combination:"Combined teams",venue:"Documented venues"};
const el=(tag,text="",cls="")=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
const button=(label,action,cls="tm-button")=>{const b=el("button",label,cls);b.type="button";b.onclick=action;return b;};
const select=(id,label,options)=>{const s=el("select");s.id=id;s.setAttribute("aria-label",label);for(const [v,n] of options)s.add(new Option(n,v));return s;};
const svg=(tag,attrs={})=>{const n=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
const cityName=city=>city?.split(", ")[0]??"";
const safeLink=(name,url)=>{if(!url?.startsWith("https://"))return el("span",name);const a=el("a",name);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a;};
const dataURL=f=>import.meta.resolve?.("../data/"+f) ?? new URL("../data/"+f,import.meta.url);
async function read(f,signal){const r=await fetch(dataURL(f),{signal,cache:"no-cache"});if(!r.ok)throw Error("Could not load "+f);return r.json();}
let memoryResume=null;
function resumeRead(){try{return JSON.parse(localStorage.getItem(KEY))??memoryResume;}catch{return memoryResume;}}
function resumeWrite(value){memoryResume=value;try{if(value)localStorage.setItem(KEY,JSON.stringify(value));else localStorage.removeItem(KEY);}catch{/* memory fallback */}}
const fullBounds=(map)=>[0,0,map.width,map.height];
const validBounds=(b,map)=>Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[2]>=map.width/5&&b[2]<=map.width&&b[3]>=map.height/5&&b[3]<=map.height&&b[0]>=0&&b[1]>=0&&b[0]+b[2]<=map.width+.01&&b[1]+b[3]<=map.height+.01;
const areaPoint=(areas,name)=>areas[name]?.point;

export async function mountHistory(root,{league,seasonIndex,currentYear,signal,onSchedule}){
  const manifest=await read("history/manifest.json",signal);
  const [periods,moves,links,alignments,sources,map,cityAreas,index]=await Promise.all([
    ...["periods","moves","links","alignments","sources"].map(k=>read("history/"+k+".json",signal)),
    read("us-map.json",signal),read("history/city-areas.json",signal),read("history/playback-index.json",signal)
  ]);
  if(index.schema!==1||index.release!==manifest.release)throw Error("History data versions do not match. Retry after refreshing.");
  const c=buildCatalog(manifest,periods,moves,links,alignments,sources);
  c.sources={...c.sources,
    "phase2-early":{credit:"FiveThirtyEight · normalized game evidence",url:"https://github.com/fivethirtyeight/nfl-elo-game/tree/fbec1afa38ece5befe24fb21be8ddba8eb160fe6"},
    "phase2-modern":{credit:"nflverse · existing matchup archive",url:"https://github.com/nflverse/nfldata"}};
  const areas=cityAreas.areas;
  c.cities=[...new Set([...c.cities,...Object.values(index.years).flatMap(y=>y.venues.map(v=>cityName(v.city))),...league.teams.map(t=>cityName(t.stadium.city))])].sort();
  // Add observed game-site milestones, never inferred openings or tenancy periods.
  const venueHistory=new Map();
  for(const [year,y] of Object.entries(index.years))for(const v of y.venues){
    const list=venueHistory.get(v.id)??[];list.push({...v,year:Number(year)});venueHistory.set(v.id,list);
  }
  const currentSites=[...allStadiums(league).values()];
  for(const list of venueHistory.values()){
    const v=list[0];
    c.events.push({key:"venue-"+v.id+"-"+v.year,year:v.year,type:"venue",title:v.name,description:"Earliest documented use in this archive, not the venue's opening date.",ids:v.teams,markets:[cityName(v.city)],sources:[v.year<1999?"phase2-early":"phase2-modern"],major:false,status:"verified",venue:v});
  }
  c.events.sort((a,b)=>a.year-b.year||a.key.localeCompare(b.key));
  if(signal.aborted)throw new DOMException("Aborted","AbortError");
  let s, bounds=fullBounds(map), selection="", directory="", playing=false, deadline=0, tick=0, generation=0, seasonRequest, renderedYear=null, yearData=null, yearLoadError="", pendingRestore=null, previousResume=resumeRead(), cachedResume=previousResume, resumeCleared=false;
  const cache=new Map();
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const shell=el("div","","tm-shell");
  const title=el("div","","tm-heading");
  const titleText=el("div");titleText.append(el("h2","NFL History & Time Machine"));
  const back=button("Schedule",()=>onSchedule({back:true}),"tm-button");
  title.append(titleText,back);
  const primary=el("div","","tm-primary");
  const playLeague=button("Play NFL History",()=>startLeague(),"tm-button tm-gold");
  const franchise=button("Explore a Franchise",()=>openDirectory("franchise"));
  const city=button("Explore a City",()=>openDirectory("city"));
  const resume=button("Resume",()=>restoreResume());
  const clear=button("Clear saved exploration",()=>{previousResume=cachedResume=null;resumeCleared=true;resumeWrite(null);updateResume();},"tm-link");
  const ownershipButton=button("Explore Ownership",()=>openOwnership());
  primary.append(playLeague,franchise,city,resume,ownershipButton,clear);
  const mode=select("tm-mode","Playback mode",MODES.map(k=>[k,MODE_NAMES[k]]));
  const speed=select("tm-speed","Seconds per event stop",SPEEDS.map(v=>[v,v+" sec / stop"]));
  const auto=el("input");auto.type="checkbox";auto.id="tm-auto";
  const autoLabel=el("label","Automatic");autoLabel.prepend(auto);
  const eventCards=el("input");eventCards.type="checkbox";eventCards.checked=true;
  const eventLabel=el("label","Event cards");eventLabel.prepend(eventCards);
  const options=el("div","","tm-options");options.append(mode,speed,autoLabel,eventLabel);
  const range=el("div","","tm-range");
  const from=select("tm-from","Start year",manifest.years.map(y=>[y.year,y.year]));
  const to=select("tm-to","End year",manifest.years.map(y=>[y.year,y.year]));
  const categories=el("div","","tm-categories");
  const categoryInputs=CATEGORIES.map(key=>{const input=el("input");input.type="checkbox";input.value=key;const l=el("label",CATEGORY_NAMES[key]);l.prepend(input);categories.append(l);return input;});
  range.append(el("span","From"),from,el("span","To"),to,categories);
  const controls=el("div","","tm-controls");
  const year=el("input");year.type="range";year.id="tm-year";year.min=c.first;year.max=c.last;year.step=1;year.setAttribute("aria-label","Historical season");
  const yearNumber=el("input");yearNumber.type="number";yearNumber.min=c.first;yearNumber.max=c.last;yearNumber.setAttribute("aria-label","Jump to year");
  const transport=el("div","","tm-transport");
  const rewind=button("↤",()=>jumpStart());rewind.setAttribute("aria-label","Rewind");
  const prev=button("‹",()=>step(-1));prev.setAttribute("aria-label","Previous event");
  const play=button("Play",()=>togglePlay(),"tm-button tm-gold");
  const next=button("›",()=>step(1));next.setAttribute("aria-label","Next event");
  const replay=button("Replay",()=>{pause();focusEvent(true);if(s.auto)begin();});
  const countdown=el("span","","tm-countdown");countdown.setAttribute("role","status");
  transport.append(rewind,prev,play,next,replay,countdown);
  const rail=el("div","","tm-rail");rail.append(el("span",String(c.first)),year,el("span",String(c.last)),yearNumber);
  controls.append(rail,transport,options,range);
  const workspace=el("div","","tm-workspace");
  const mapColumn=el("div","","tm-map-column");
  const mapHeader=el("div","","tm-map-header");
  const mapTitle=el("h3");const mapActions=el("div","","tm-map-actions");
  const zoomIn=button("+",()=>zoom(.65));zoomIn.setAttribute("aria-label","Zoom in");
  const zoomOut=button("−",()=>zoom(1/.65));zoomOut.setAttribute("aria-label","Zoom out");
  const reset=button("Reset map",()=>{pause();bounds=fullBounds(map);updateBounds();persist();});
  mapActions.append(zoomIn,zoomOut,reset);mapHeader.append(mapTitle,mapActions);
  const mapHost=el("div","","tm-map");mapHost.id="tm-map";
  const legend=el("div","","tm-legend");legend.append(el("span","◯ Market area (approximate)"),el("span","● Documented venue / current home"),el("span","━ Official city move"),el("span","┄ Operations transfer"));
  const mapStatus=el("p","","tm-map-status");mapStatus.setAttribute("role","status");
  const mapList=el("details","","tm-map-list");mapList.append(el("summary","Map locations (text list)"));
  mapColumn.append(mapHeader,mapHost,legend,mapStatus,mapList);
  const sheet=el("details","","tm-sheet");sheet.open=true;
  const sheetTitle=el("summary","History details");
  const panel=el("div","","tm-panel");
  const eventPanel=el("section","","tm-event-panel");
  const selectedPanel=el("section","","tm-selected");
  const upcoming=el("section","","tm-upcoming");
  const directoryPanel=el("section","","tm-directory");
  const dirTitle=el("h3","Explore the archive");
  const search=el("input");search.type="search";search.id="tm-search";search.placeholder="Search former and current names…";search.setAttribute("aria-label","Find a franchise or city");
  const results=el("div","","tm-results");
  directoryPanel.append(dirTitle,search,results);
  const featured=el("section","","tm-featured");
  const onThisDay=el("section","","tm-day");
  panel.append(eventPanel,selectedPanel,upcoming,directoryPanel,featured,onThisDay);
  sheet.append(sheetTitle,panel);workspace.append(mapColumn,sheet);
  const ownershipHost=el("div","","own-host");ownershipHost.hidden=true;
  shell.append(title,primary,controls,workspace,ownershipHost);
  root.replaceChildren(shell);

  let ownershipRequest=null;
  function closeOwnership(){
    ownershipRequest?.abort();ownershipRequest=null;
    ownershipHost.hidden=true;ownershipHost.replaceChildren();
    controls.hidden=workspace.hidden=false;
    ownershipButton.setAttribute("aria-pressed","false");
  }
  async function openOwnership(id=""){
    pause();
    ownershipRequest?.abort();
    const request=new AbortController();ownershipRequest=request;
    ownershipHost.hidden=false;controls.hidden=workspace.hidden=true;
    ownershipButton.setAttribute("aria-pressed","true");
    ownershipHost.replaceChildren(el("p","Loading ownership evidence…"));
    try{
      const {mountOwnership}=await import("./ownership.js");
      if(request.signal.aborted||signal.aborted)return;
      await mountOwnership(ownershipHost,{catalog:{...c,moves,links},map,areas,year:s.year,franchise:id,
        signal:request.signal,onBack:()=>{closeOwnership();ownershipButton.focus();},
        onFranchise:(franchise,year)=>{closeOwnership();choose("franchise",franchise,year);}});
      if(request.signal.aborted||signal.aborted)return;
      ownershipHost.querySelector("h3")?.scrollIntoView({block:"nearest"});
    }catch(err){
      if(request.signal.aborted||signal.aborted)return;
      ownershipHost.replaceChildren(el("p","Ownership data unavailable. Existing History is still available."),button("Retry ownership data",()=>openOwnership(id)),button("Back to History",()=>{closeOwnership();ownershipButton.focus();}));
    }
  }
  function updateResume(){resume.hidden=!previousResume?.hash;clear.hidden=!previousResume?.hash&&!cachedResume?.hash;}
  function snapshot(){return {bounds:[...bounds],selection,cards:eventCards.checked,sheetOpen:sheet.open,sheetScroll:sheet.scrollTop,pageScroll:window.scrollY};}
  function checkpoint(){return {hash:historyHash(s),nav:snapshot()};}
  function persist(writeHash=true,replace=true){
    const hash=historyHash(s);
    if(writeHash){
      const nav={tm:snapshot()};
      if(replace||location.hash===hash)history.replaceState(nav,"",hash);
      else history.pushState(nav,"",hash);
    }
    resumeCleared=false;cachedResume={hash,...snapshot()};
    resumeWrite(cachedResume);
    clear.hidden=false;
  }
  function restoreResume(){
    closeOwnership();
    if(!previousResume?.hash)return;
    const old=previousResume;
    show(old.hash,old,true);
    resume.hidden=true;
  }
  function pause(){playing=false;clearInterval(tick);tick=0;play.textContent="Play";countdown.textContent=s?.auto?"Paused":"Manual"; }
  function eventList(){return selectEvents(c,s);}
  function stops(){return [...new Set(eventList().map(e=>e.year))];}
  function sameYear(){return eventList().filter(e=>e.year===s.year);}
  function activeEvent(){return sameYear().find(e=>e.key===s.event)??sameYear()[0];}
  function nextStop(dir){const years=stops();return dir>0?years.find(y=>y>s.year):years.slice().reverse().find(y=>y<s.year);}
  function focusEvent(resetBounds=false){
    const ev=activeEvent();
    if(ev?.type==="move"){
      const pts=ev.markets.map(m=>areaPoint(areas,m)).filter(Boolean);
      if(pts.length===2&&(resetBounds||!reduced.matches)){
        const [a,b]=pts;const w=Math.min(map.width,Math.max(map.width*.37,Math.abs(a[0]-b[0])+160, (Math.abs(a[1]-b[1])+130)*map.width/map.height));
        setBounds((a[0]+b[0])/2,(a[1]+b[1])/2,w);
      }
    }
  }
  function change(patch,{replace=false,keepPlaying=false,follow=false}={}){
    if(!keepPlaying)pause();
    pendingRestore=null;
    const prevYear=s.year;
    s={...s,...patch};
    if(s.year!==prevYear&&!Object.hasOwn(patch,"event"))s.event="";
    if(!sameYear().some(e=>e.key===s.event))s.event="";
    if(follow)focusEvent(true);
    persist(true,replace);
    render();
  }
  function jumpStart(){const y=s.mode==="quick"||s.mode==="full"?c.first:s.mode==="custom"?s.from:stops()[0]??s.year;change({year:y,event:""},{follow:true});}
  function startLeague(){
    closeOwnership();
    directory="";search.value="";bounds=fullBounds(map);selection="";
    change({year:c.first,mode:"quick",entity:"",from:c.first,to:c.last,categories:[...CATEGORIES],event:""},{follow:true});
    if(s.auto)begin();
  }
  function step(dir){
    const dest=nextStop(dir);
    if(dest!=null)change({year:dest,event:""},{follow:true});
  }
  function tickDelay(){
    // Quick and Full tour pass through seasons between milestone stops; targeted modes jump among relevant stops.
    return eventCards.checked&&sameYear().length?s.speed*1000:700;
  }
  function begin(){
    if(!s.auto){pause();return;}
    if(s.mode==="custom"&&(s.year<s.from||s.year>s.to))change({year:s.from,event:""},{follow:true});
    if(!nextStop(1)&&(!["quick","full"].includes(s.mode)||s.year>=c.last)){pause();countdown.textContent="Journey complete";return;}
    playing=true;play.textContent="Pause";deadline=performance.now()+tickDelay();
    clearInterval(tick);
    const run=()=>{
      if(!playing)return;
      const left=Math.max(0,deadline-performance.now());
      countdown.textContent=left>0?"Next in "+Math.ceil(left/1000)+"s":"Advancing…";
      if(left>0)return;
      let dest=(["quick","full"].includes(s.mode)?(s.year<c.last?s.year+1:null):nextStop(1));
      if(dest==null){pause();countdown.textContent="Journey complete";return;}
      change({year:dest,event:""},{replace:true,keepPlaying:true,follow:true});
      deadline=performance.now()+tickDelay();
    };
    tick=setInterval(run,150);run();
  }
  function togglePlay(){if(playing)pause();else begin();}
  function openDirectory(kind){
    closeOwnership();
    pause();directory=kind;search.value="";renderDirectory();sheet.open=true;search.focus();directoryPanel.scrollIntoView({block:"nearest"});
  }
  function choose(kind,entity,start){
    selection="";bounds=fullBounds(map);directory=kind;search.value="";
    const candidate={...s,mode:kind,entity,from:c.first,to:c.last,categories:[...CATEGORIES]};
    const first=selectEvents(c,candidate)[0]?.year??s.year;
    change({...candidate,year:start??first,event:""},{follow:true});
    sheet.open=true;year.focus({preventScroll:true});
  }
  function selectYear(value){const n=Number(value);if(Number.isInteger(n)&&n>=c.first&&n<=c.last){if(n!==s.year)change({year:n,event:""},{replace:false});}else yearNumber.value=s.year;}
  let scrubbing=false;
  year.oninput=()=>{
    pause();
    if(!scrubbing){history.pushState({tm:snapshot()},"",historyHash(s));scrubbing=true;}
    change({year:Number(year.value),event:""},{replace:true});
  };
  year.onchange=()=>{if(scrubbing){scrubbing=false;return;}selectYear(year.value);};
  year.onblur=()=>{scrubbing=false;};
  yearNumber.onchange=()=>selectYear(yearNumber.value);
  mode.onchange=()=>{
    const m=mode.value;
    if(m==="franchise"||m==="city"){if(s.mode!==m)openDirectory(m);mode.value=s.mode;return;}
    directory="";change({mode:m,entity:"",event:"",from:c.first,to:c.last,categories:[...CATEGORIES]});
  };
  speed.onchange=()=>change({speed:Number(speed.value)});
  auto.onchange=()=>change({auto:auto.checked});
  eventCards.onchange=()=>{if(playing)deadline=performance.now()+tickDelay();renderPanels();persist();};
  const custom=()=>change({from:Number(from.value),to:Math.max(Number(from.value),Number(to.value)),categories:categoryInputs.filter(i=>i.checked).map(i=>i.value),event:""});
  from.onchange=to.onchange=custom;for(const input of categoryInputs)input.onchange=custom;
  search.oninput=renderDirectory;search.onfocus=pause;
  sheet.addEventListener("toggle",()=>{if(!sheet.open)pause();});
  document.addEventListener("visibilitychange",visibility,{signal});
  function visibility(){if(document.hidden)pause();}
  function setBounds(cx,cy,w){w=Math.min(map.width,Math.max(map.width/5,w));const h=w*map.height/map.width;bounds=[Math.max(0,Math.min(map.width-w,cx-w/2)),Math.max(0,Math.min(map.height-h,cy-h/2)),w,h];}
  function updateBounds(){mapHost.querySelector("svg")?.setAttribute("viewBox",bounds.join(" "));}
  function zoom(f){pause();setBounds(bounds[0]+bounds[2]/2,bounds[1]+bounds[3]/2,bounds[2]*f);updateBounds();persist();}
  function focusPoint(point){if(point){setBounds(point[0],point[1],Math.min(bounds[2],map.width*.55));updateBounds();}}
  function names(id,y=s.year){return activeAt(c,y).find(t=>t.id===id)?.name??c.identities.find(t=>t.id===id)?.name??id;}
  function currentYearData(games){
    const active=allStadiums(league);
    const groups=[...active.values()].map(v=>({id:"current-"+v.key,name:v.name,city:v.city,point:map.stadiums[v.name],teams:v.hosts,count:0,home:v.hosts,neutral:0,current:true,games:[]}));
    for(const g of games){
      const name=stadiumOf(league,{...g,seasonStatus:"announced"});
      let v=groups.find(v=>v.name===name);
      if(g.venue&&!v){
        v=groups.find(v=>v.name===g.venue.name);
        if(!v){v={id:"explicit-"+g.venue.name,name:g.venue.name,city:g.venue.city??"City not recorded",teams:[],count:0,games:[],neutral:0};groups.push(v);}
      }
      if(v){v.count++;v.games.push(g);if(!v.current)v.teams=[...new Set([...v.teams,g.home,g.away].filter(t=>typeof t==="string"))];}
    }
    return {total:games.length,unknown:games.length-groups.reduce((n,v)=>n+v.count,0),venues:groups};
  }
  function historicalModernData(games){
    // Older modern files can identify explicit venues; never project today's
    // home facility backward from a scheduled home designation.
    const groups=[];
    for(const g of games.filter(g=>g.venue?.name)){
      let v=groups.find(v=>v.name===g.venue.name);
      if(!v){v={id:"explicit-"+g.venue.name,name:g.venue.name,city:g.venue.city??"City not recorded",point:map.stadiums[g.venue.name],teams:[],count:0,games:[]};groups.push(v);}
      v.count++;v.games.push(g);v.teams=[...new Set([...v.teams,g.home,g.away].filter(t=>typeof t==="string"))];
    }
    return {total:games.length,unknown:games.length-groups.reduce((n,v)=>n+v.count,0),venues:groups};
  }
  async function loadYear(){
    const wanted=s.year;
    seasonRequest?.abort();const request=seasonRequest=new AbortController();
    const token=++generation;
    yearLoadError="";yearData=index.years[wanted]??cache.get(wanted)??null;
    renderedYear=wanted;
    renderMap();renderPanels();
    if(yearData)return;
    const entry=seasonIndex.find(e=>e.season===wanted);
    if(!entry){yearLoadError="No season file in this release.";renderMap();return;}
    try{
      const data=await read("seasons/"+entry.file,request.signal);
      if(signal.aborted||request.signal.aborted||token!==generation||s.year!==wanted)return;
      yearData=wanted===currentYear?currentYearData(data.games):historicalModernData(data.games);
      cache.set(wanted,yearData);if(cache.size>3)cache.delete(cache.keys().next().value);
      renderMap();renderPanels();finishRestore();
    }catch(err){
      if(request.signal.aborted||signal.aborted||token!==generation)return;
      pause();yearLoadError="Season venues unavailable.";renderMap();
    }
  }
  function locations(){
    const active=activeAt(c,s.year), grouped=new Map();
    for(const t of active){
      const market=marketAt(c,t.id,s.year);
      if(!market)continue;
      const key="city:"+market,row=grouped.get(key)??{key,name:market,kind:"city",point:areaPoint(areas,market),teams:[]};
      row.teams.push(t.id);grouped.set(key,row);
    }
    if(s.mode==="city"&&s.entity&&!grouped.has("city:"+s.entity))grouped.set("city:"+s.entity,{key:"city:"+s.entity,name:s.entity,kind:"city",point:areaPoint(areas,s.entity),teams:[]});
    const venues=(yearData?.venues??[]).map(v=>({...v,key:"venue:"+v.id,kind:"venue"}));
    for(const v of venues){
      const name=cityName(v.city),key="city:"+name;
      if(!v.point&&areaPoint(areas,name)&&!grouped.has(key))grouped.set(key,{key,name,kind:"city",point:areaPoint(areas,name),teams:[],documentedCity:true});
    }
    // Current map centers on actual current home venues, rather than overlaying
    // redundant approximate market dots. The city list remains available.
    return [...grouped.values(),...venues];
  }
  function chooseLocation(row){
    pause();selection=row.key;focusPoint(row.point);persist();renderMap();renderPanels();sheet.open=true;
    selectedPanel.tabIndex=-1;selectedPanel.focus({preventScroll:true});selectedPanel.scrollIntoView({block:"nearest"});
  }
  function renderMap(){
    const rows=locations();
    const rootSVG=svg("svg",{viewBox:bounds.join(" "),role:"group","aria-label":"Interactive historical map for "+s.year});
    rootSVG.append(svg("path",{d:map.land,class:"tm-land"}),svg("path",{d:map.borders,class:"tm-borders"}));
    const routes=svg("g");
    const ev=activeEvent();
    const drawRoute=(e,selected=false)=>{
      if(!["move","operations"].includes(e.type))return;
      if(e.type==="operations"&&!e.key.includes("-operations"))return;
      const pts=e.markets.map(m=>areaPoint(areas,m)).filter(Boolean);
      if(pts.length!==2)return;
      const [a,b]=pts;
      const line=svg("path",{d:`M${a.join(" ")} L${b.join(" ")}`,class:e.type==="move"?"tm-move":"tm-operation"});
      if(selected)line.classList.add("tm-route-active");
      routes.append(line);
      for(const p of pts)routes.append(svg("circle",{cx:p[0],cy:p[1],r:11,class:"tm-route-end"}));
      if(selected){
        const label=svg("text",{x:a[0],y:a[1]+26,"text-anchor":"middle",class:"tm-route-label"});
        label.textContent=e.markets[0];routes.append(label);
      }
    };
    // Journey shows documented moves up to the selected season; no future implied continuity.
    if(s.mode==="franchise")for(const e of c.events.filter(e=>e.type==="move"&&e.ids.includes(s.entity)&&e.year<=s.year&&e.key!==ev?.key))drawRoute(e);
    if(ev)drawRoute(ev,true);
    rootSVG.append(routes);
    const list=el("div","","tm-location-list");
    for(const row of rows){
      const picked=row.key===selection||s.mode==="franchise"&&row.teams.includes(s.entity)||s.mode==="city"&&(row.name===s.entity||cityName(row.city)===s.entity);
      const item=button(row.name+(row.kind==="venue"?" · "+row.count+" games":" · "+row.teams.length+" teams")+(row.point?"":" · map location unavailable"),()=>chooseLocation(row),"tm-location");
      item.setAttribute("aria-pressed",String(row.key===selection));list.append(item);
      if(!row.point||s.year===currentYear&&row.kind==="city"&&!picked&&!row.documentedCity)continue;
      const g=svg("g",{transform:`translate(${row.point.join(" ")})`,class:`tm-marker ${row.kind}${picked?" tm-picked":""}`,tabindex:"0",role:"button","aria-label":row.name+(row.kind==="city"?" approximate market area":" documented venue"),"aria-pressed":String(row.key===selection)});
      const tip=svg("title");tip.textContent=row.name;
      const hitRadius=Math.max(12,bounds[2]/Math.max(mapHost.clientWidth,200)*13);
      g.append(tip,svg("circle",{r:hitRadius,class:"tm-target"}),svg("circle",{r:row.kind==="city"?12:7,class:"tm-hit"}));
      const label=svg("text",{x:0,y:-15,"text-anchor":row.point[0]>bounds[0]+bounds[2]*.75?"end":row.point[0]<bounds[0]+bounds[2]*.25?"start":"middle"});label.textContent=row.name;
      if(picked)g.append(label);
      g.addEventListener("click",e=>{
        const p=new DOMPoint(e.clientX,e.clientY);
        const near=rows.filter(r=>r.point&&(s.year!==currentYear||r.kind!=="city"||r.key===selection||r.documentedCity)).map(r=>{
          const pt=new DOMPoint(...r.point).matrixTransform(rootSVG.getScreenCTM());return {r,d:Math.hypot(pt.x-p.x,pt.y-p.y)};
        }).filter(x=>x.d<=18).sort((a,b)=>a.d-b.d);
        if(near.length<2||near[1].d-near[0].d>9){chooseLocation(near[0]?.r??row);return;}
        pause();sheet.open=true;selectedPanel.hidden=false;selectedPanel.replaceChildren(el("h3","Nearby map locations"));
        for(const {r} of near)selectedPanel.append(button(r.name+(r.kind==="city"?" · market area":" · venue"),()=>chooseLocation(r),"tm-result"));
        selectedPanel.tabIndex=-1;selectedPanel.focus({preventScroll:true});selectedPanel.scrollIntoView({block:"nearest"});
      });
      g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();chooseLocation(row);}});
      rootSVG.append(g);
    }
    // Dragging pans without consuming vertical mobile scroll; map controls and
    // arrow-key pan provide equivalent non-pointer operation.
    let drag;
    rootSVG.addEventListener("pointerdown",e=>{if(e.target.closest(".tm-marker")||e.pointerType==="touch")return;drag={x:e.clientX,y:e.clientY,b:[...bounds]};rootSVG.setPointerCapture(e.pointerId);pause();});
    rootSVG.addEventListener("pointermove",e=>{if(!drag)return;const rect=rootSVG.getBoundingClientRect();setBounds(drag.b[0]+drag.b[2]/2-(e.clientX-drag.x)*drag.b[2]/rect.width,drag.b[1]+drag.b[3]/2-(e.clientY-drag.y)*drag.b[3]/rect.height,drag.b[2]);updateBounds();});
    rootSVG.addEventListener("pointerup",()=>{if(drag){drag=null;persist();}});
    rootSVG.addEventListener("pointercancel",()=>{drag=null;});
    rootSVG.tabIndex=0;
    rootSVG.addEventListener("keydown",e=>{
      const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d||e.target!==rootSVG)return;
      e.preventDefault();pause();setBounds(bounds[0]+bounds[2]/2+d[0]*bounds[2]*.15,bounds[1]+bounds[3]/2+d[1]*bounds[3]*.15,bounds[2]);updateBounds();persist();
    });
    mapHost.replaceChildren(rootSVG);
    mapList.replaceChildren(el("summary","Map locations ("+rows.length+")"),list);
    const unavailable=rows.filter(r=>!r.point).length;
    mapStatus.textContent=yearData?`${activeAt(c,s.year).length} active participants · ${yearData.venues.length} documented venues · ${yearData.unknown} game venues unknown or not explicitly recorded${unavailable?" · "+unavailable+" locations not mapped":""}`:"Loading season venue coverage…";
    if(yearLoadError)mapStatus.replaceChildren(yearLoadError+" ",button("Retry",loadYear));
    mapTitle.textContent=(s.year<1922?"APFA":"NFL")+" · "+s.year;
  }
  function evidence(ev){
    const details=el("details","","tm-evidence");details.append(el("summary",ev.status==="disputed"?"Sources · disputed":"Sources and precision"));
    details.addEventListener("toggle",()=>{if(details.open)pause();});
    details.append(el("p","Season-level evidence; no exact event day inferred."));
    if(ev.venue?.source)details.append(safeLink("Venue coordinate evidence",ev.venue.source));
    for(const id of ev.sources){const source=c.sources[id];if(id==="current"){const link=el("a","Current schedule team mapping");link.href=dataURL("teams.json");details.append(link);}else if(source)details.append(safeLink(source.credit,source.url.replace("{year}",ev.year).replace("{league}",ev.year<1922?"APFA":"NFL")));}
    if(ev.type==="venue"){
      const coverage=el("a","Venue evidence and coverage");coverage.href=new URL("../docs/results.md",import.meta.url);details.append(coverage);
    }
    return details;
  }
  function renderDirectory(){
    const q=search.value.trim().toLowerCase(),kind=directory||"franchise";
    dirTitle.textContent=kind==="city"?"Explore a City":"Explore a Franchise";
    search.placeholder=kind==="city"?"Search city or market…":"Search team, alias or former name…";
    const items=kind==="city"?c.cities.filter(m=>m.toLowerCase().includes(q)).map(m=>button(m,()=>choose("city",m),"tm-result")):
      c.identities.filter(p=>[p.name,p.id,...p.aliases,...[p.dispute?.alternative??""]].some(n=>n.toLowerCase().includes(q))).map(p=>button(p.name+" · "+(p.end===p.start+1?p.start:p.start+"–"+(p.end-1)),()=>choose("franchise",p.id,p.start),"tm-result"));
    results.replaceChildren(...items);
    if(!items.length)results.append(el("p","No matching documented identity."));
  }
  const schedule=(id="",game="")=>{pause();persist();onSchedule({year:s.year,team:id,game});};
  function renderPanels(){
    const events=sameYear(),ev=activeEvent();
    eventPanel.replaceChildren();
    if(eventCards.checked){
      eventPanel.append(el("h3",ev?ev.title:"Season "+s.year));
      if(ev){eventPanel.append(el("p",ev.description),el("small",ev.status==="disputed"?"Disputed evidence · season precision":CATEGORY_NAMES[ev.type]+" · season precision"),evidence(ev));
        if(ev.ids.length===1)eventPanel.append(button("Explore "+names(ev.ids[0]),()=>choose("franchise",ev.ids[0],s.year)));
      }else eventPanel.append(el("p","No selected-mode milestone is recorded in this season. Explore the league on the map or select another year."));
      if(ev?.venue)eventPanel.append(button("Locate documented venue",()=>{const row=locations().find(r=>r.id===ev.venue.id);if(row)chooseLocation(row);}));
      if(events.length>1){const group=el("div","","tm-event-options");group.append(el("strong",events.length+" events this season"));for(const e of events)group.append(button(e.title,()=>change({event:e.key},{follow:true}),"tm-result"));eventPanel.append(group);}
    }
    eventPanel.append(button("View season schedule",()=>schedule(s.mode==="franchise"?s.entity:""),"tm-button tm-gold"));
    selectedPanel.replaceChildren();
    const row=locations().find(r=>r.key===selection);
    if(row){
      selectedPanel.append(el("h3",row.name),el("p",row.kind==="venue"?row.count+" documented/scheduled games in "+s.year:"Approximate market area; not a stadium pin."));
      if(row.kind==="city")selectedPanel.append(safeLink("Approximate city-area source",cityAreas.source),button("Explore city history",()=>choose("city",row.name,s.year)));
      if(row.kind==="venue"){
        if(row.current)selectedPanel.append(el("small","Current home assignment · existing schedule records"));
        else selectedPanel.append(el("small",row.neutral?row.neutral+" confirmed neutral games; other home designations do not establish tenancy.":"Documented games; home designation is not proof of tenancy."));
        if(row.source)selectedPanel.append(safeLink("Venue evidence",row.source));
        if(!row.current&&s.year<2023)selectedPanel.append(safeLink("Game record source",s.year<1999?"https://github.com/fivethirtyeight/nfl-elo-game/tree/fbec1afa38ece5befe24fb21be8ddba8eb160fe6":"https://github.com/nflverse/nfldata"));
        if(row.example)selectedPanel.append(button("Open documented game "+row.firstDate,()=>schedule("",row.example)));
        if(row.games?.length)for(const g of row.games.slice(0,8))selectedPanel.append(button((g.date??"Date pending")+" · "+names(g.away)+" at "+names(g.home),()=>schedule("",g.id),"tm-result"));
        if(c.cities.includes(cityName(row.city)))selectedPanel.append(button("Explore "+cityName(row.city),()=>choose("city",cityName(row.city),s.year)));
      }
      for(const id of row.teams)selectedPanel.append(button(names(id),()=>choose("franchise",id,s.year),"tm-result"));
    }
    if(s.mode==="franchise"){
      const identity=c.identities.filter(p=>p.id===s.entity);
      selectedPanel.append(el("h3",names(s.entity)+" · franchise journey"),button("Explore franchise ownership",()=>openOwnership(s.entity)));
      if(!activeAt(c,s.year).some(t=>t.id===s.entity))selectedPanel.append(el("p","Not active in this season. Gaps are preserved."));
      for(const p of identity)selectedPanel.append(button(p.name+" · "+(p.end===p.start+1?p.start:p.start+"–"+(p.end-1)),()=>change({year:p.start,event:""},{follow:true}),"tm-result"));
    }
    if(s.mode==="city"){
      selectedPanel.append(el("h3",s.entity+" · city history"));
      for(const v of currentSites.filter(v=>cityName(v.city)===s.entity)){
        selectedPanel.append(el("small",v.name+" · current home in "+currentYear+" schedule data"));
        for(const id of v.hosts)selectedPanel.append(button(names(id,currentYear),()=>choose("franchise",id,currentYear),"tm-result"));
      }
      const observed=[...venueHistory.values()].filter(list=>list.some(v=>cityName(v.city)===s.entity));
      if(!observed.length)selectedPanel.append(el("p","No documented venue history in this archive; market evidence may still be available."));
      for(const list of observed){
        const first=list[0],last=list.at(-1);
        selectedPanel.append(button(first.name+" · observed "+first.year+(first.year!==last.year?"–"+last.year:"")+" ("+list.length+" recorded seasons)",()=>{selection="venue:"+first.id;change({year:first.year,event:""});},"tm-result"));
      }
      selectedPanel.append(el("small","Observed seasons do not imply continuous tenancy, renovations or current use."));
    }
    selectedPanel.hidden=!selectedPanel.childElementCount;
    upcoming.replaceChildren(el("h3","Upcoming stops"));
    const future=eventList().filter(e=>e.year>s.year).slice(0,6);
    for(const e of future)upcoming.append(button(e.year+" · "+e.title,()=>change({year:e.year,event:e.key},{follow:true}),"tm-result"));
    if(!future.length)upcoming.append(el("p","No further stops for this mode and range."));
    featured.replaceChildren(el("h3","Featured stories"));
    for(const key of ["league-1920","move-CHI-1921","league-1970","link-CLE-BAL-1996-operations"]){
      const e=c.events.find(e=>e.key===key);if(e)featured.append(button(e.year+" · "+e.title,()=>change({mode:"full",entity:"",year:e.year,event:e.key,from:c.first,to:c.last,categories:[...CATEGORIES]},{follow:true}),"tm-result"));
    }
    const now=new Date(),monthDay=String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");
    const today=index.dated.filter(e=>e.date.slice(5)===monthDay);
    onThisDay.replaceChildren(el("h3","On This Day"));onThisDay.hidden=!today.length;
    for(const e of today){const article=el("article");article.append(el("strong",e.date+" · "+e.title),el("p",e.description),safeLink("Game record source",e.source),button("Open game",()=>{change({year:e.year,event:""});schedule("",e.id);}));onThisDay.append(article);}
  }
  function render(){
    year.value=yearNumber.value=s.year;mode.value=s.mode;speed.value=s.speed;auto.checked=s.auto;range.hidden=s.mode!=="custom";
    from.value=s.from;to.value=s.to;for(const input of categoryInputs)input.checked=s.categories.includes(input.value);
    prev.disabled=nextStop(-1)==null;next.disabled=nextStop(1)==null;play.disabled=!s.auto;
    sheetTitle.textContent="History details · "+s.year;
    if(renderedYear!==s.year)loadYear();else{renderMap();renderPanels();}
    renderDirectory();
  }
  function finishRestore(){
    const nav=pendingRestore;
    if(!nav)return;
    sheet.open=nav.sheetOpen!==false;
    sheet.scrollTop=Number.isFinite(nav.sheetScroll)?nav.sheetScroll:0;
    if(Number.isFinite(nav.pageScroll))scrollTo(0,nav.pageScroll);
    if(selection){selectedPanel.tabIndex=-1;selectedPanel.focus({preventScroll:true});}
    else year.focus({preventScroll:true});
    // Keep the saved desired position while the selected modern season is
    // loading; finishRestore runs again when that season arrives.
    if(yearData||!seasonIndex.some(e=>e.season===s.year)){
      pendingRestore=null;
      history.replaceState({tm:snapshot()},"",historyHash(s));
    }
  }
  function show(hash,nav,write=false){
    closeOwnership();
    s=parseHistory(hash,c,currentYear);
    pause();
    bounds=validBounds(nav?.bounds,map)?[...nav.bounds]:fullBounds(map);
    if(!nav)focusEvent(true);
    selection=typeof nav?.selection==="string"?nav.selection:"";
    eventCards.checked=nav?.cards!==false;
    directory=s.mode==="city"?"city":s.mode==="franchise"?"franchise":"";
    search.value="";updateResume();
    pendingRestore=nav??null;
    if(nav)sheet.open=nav.sheetOpen!==false;
    // Use a normalized public hash and retain the supplied local snapshot;
    // do not replace it with default scroll/expanded state before restoration.
    const restoreSnapshot=nav?{...snapshot(),sheetOpen:nav.sheetOpen!==false,sheetScroll:nav.sheetScroll,pageScroll:nav.pageScroll}:snapshot();
    if(write)history.pushState({tm:restoreSnapshot},"",historyHash(s));
    else history.replaceState({tm:restoreSnapshot},"",historyHash(s));
    render();finishRestore();
    if(write)resumeWrite(cachedResume={hash:historyHash(s),...restoreSnapshot});
  }
  function close(){pause();ownershipRequest?.abort();seasonRequest?.abort();if(s&&!resumeCleared)persist(false);}
  signal.addEventListener("abort",close,{once:true});
  return {show,close,snapshot,checkpoint};
}
