// Pure view model over the existing cited historical catalog. No I/O or mutations.
import { normalize } from "./results.js";
export const MODES = ["quick","full","franchise","city","custom"];
export const CATEGORIES = ["league","membership","identity","move","alignment","operations","combination","venue"];
export const SPEEDS = [3,6,12];
const nameOf = p => [p.market,p.nickname].filter(Boolean).join(" ");
const uniq = a => [...new Set(a)];
const sorted = (a,b) => a.year-b.year || a.key.localeCompare(b.key);
export function buildCatalog(manifest,periods,moves,links,alignments,register) {
  if(manifest.schema!==1 || !manifest.years?.length) throw Error("Unsupported history catalog");
  const first=manifest.years[0].year,last=manifest.years.at(-1).year;
  const identities=periods.map(p=>({...p,name:nameOf(p)})).sort((a,b)=>a.start-b.start);
  const teams=uniq(identities.map(p=>p.id));
  const cities=uniq([...identities.map(p=>p.market),...moves.flatMap(m=>[m.from,m.to])].filter(Boolean)).sort();
  const sources=register.sources;
  const events=[];
  const add=(key,year,type,title,description,ids,markets,refs,major=false,status="verified")=>{
    if(year<first||year>last)return;
    events.push({key,year,type,title,description,ids,markets:uniq(markets.filter(Boolean)),sources:uniq(refs),major,status});
  };
  add("league-1920",1920,"league","The APFA begins","The catalog begins with the first APFA season.",[],[],["apfa"],true);
  add("league-1922",1922,"league","The NFL name","The APFA becomes the National Football League.",[],[],["apfa"],true);
  for(const id of teams){
    const rows=identities.filter(p=>p.id===id);
    rows.forEach((p,i)=>{
      const previous=rows[i-1],next=rows[i+1];
      const firstYear=!previous||previous.end!==p.start;
      const refs=uniq([...p.sources,...(p.dispute?.source?[p.dispute.source]:[])]);
      const disputed=p.dispute?"disputed":"verified";
      const context=description=>p.dispute?description+" Competing name: "+p.dispute.alternative+". "+p.dispute.reason:description;
      const move=moves.find(m=>m.id===id&&m.year===p.start);
      if(firstYear) add(`join-${id}-${p.start}`,p.start,"membership",p.name+(previous?" returns":" enters the APFA/NFL record"),
        context(previous?"A new documented active period begins after a gap.":"First documented NFL/APFA participant season; prior activity in other leagues is outside scope."),
        [id],[p.market],refs,p.start>=1960||id==="GB",disputed);
      else if(p.name!==previous.name && (!move || previous.nickname!==p.nickname))
        add(`identity-${id}-${p.start}`,p.start,"identity",p.name,context(`Previously ${previous.name}. Same franchise identity.`),[id],[previous.market,p.market],refs,false,disputed);
      if(p.end<=last&&(!next||next.start!==p.end))
        add(`leave-${id}-${p.end}`,p.end,"membership",p.name+" leaves the active roster",context("This identity is not listed as active in this season; this does not establish an exact closure date."),[id],[p.market],refs,id==="CLE",disputed);
    });
  }
  for(const m of moves) add(`move-${m.id}-${m.year}`,m.year,"move",`${m.from} → ${m.to}`,`Documented franchise relocation (${m.year} season). Not a stadium-to-stadium route.`,[m.id],[m.from,m.to],m.sources,true);
  for(const l of links.filter(l=>["operations","combined","possible-continuity","transfer","purchase","assets"].includes(l.type))){
    // Ownership networks and causal claims are Phase 4. Include only existing organizational facts.
    const atEvent=id=>{
      const rows=identities.filter(p=>p.id===id);
      return rows.find(p=>p.start<=l.year&&l.year<p.end)
        ??rows.filter(p=>p.end<=l.year).at(-1)??rows[0];
    };
    const a=atEvent(l.from),b=atEvent(l.to);
    if(!a||!b)continue;
    add(`link-${l.from}-${l.to}-${l.year}-${l.type}`,l.year,l.type==="combined"?"combination":"operations",
      `${a.name} / ${b.name}`,l.reason??(l.type==="operations"?"Operations transferred; the franchises retain separate official identities and records.":l.type==="combined"?"Documented temporary combination; the combined participant is counted once.":`Documented organizational link: ${l.type}. This is not official franchise continuity.`),
      [l.from,l.to],[a.market,b.market],l.sources,l.type==="operations",l.status??"verified");
  }
  for(const a of alignments) {
    if(a.start===1970) add("league-1970",1970,"league","NFL realignment following the merger","NFL membership and alignment change; other leagues’ earlier seasons remain excluded.",[],[],a.sources,true);
    add(`alignment-${a.start}`,a.start,"alignment",`${a.start} league alignment`,Object.keys(a.groups).join(" · "),uniq(Object.values(a.groups).flat()),[],a.sources,[1933,1950,1970,2002].includes(a.start));
  }
  events.sort(sorted);
  if(new Set(events.map(e=>e.key)).size!==events.length || events.some(e=>!e.sources.length||e.sources.some(s=>!sources[s])))throw Error("Invalid history events");
  return {manifest,identities,teams,cities,sources,events,first,last,moves,alignments};
}
export const activeAt=(c,y)=>c.identities.filter(p=>p.start<=y&&p.end>y);
export function marketAt(c,id,y){
  const p=activeAt(c,y).find(p=>p.id===id);
  if(!p)return null;
  const move=c.moves.filter(m=>m.id===id&&m.year<=y&&m.year>=p.start).at(-1);
  // Tennessee's market remained a state label after the second city move.
  if(id==="TEN"&&y>=1997)return y===1997?"Memphis":"Nashville";
  return move?.to??p.market;
}
export function selectEvents(c,s){
  const from=s.from??c.first,to=s.to??c.last;
  return c.events.filter(e=>e.year>=from&&e.year<=to&&(
    s.mode==="quick"?e.major:s.mode==="franchise"?e.ids.includes(s.entity):
    s.mode==="city"?e.markets.includes(s.entity)||e.ids.some(id=>marketAt(c,id,e.year)===s.entity)||e.ids.some(id=>marketAt(c,id,e.year-1)===s.entity):
    s.mode==="custom"?(s.categories??CATEGORIES).includes(e.type):true));
}
export function parseHistory(hash,c,current){
  const p=new URLSearchParams(hash.replace(/^#/,""));
  const year=(k,def)=>{const y=Number(p.get(k));return Number.isInteger(y)&&y>=c.first&&y<=c.last?y:def;};
  let mode=MODES.includes(p.get("mode"))?p.get("mode"):"quick";
  let entity=p.get("entity")??"";
  if(mode==="franchise"&&!c.teams.includes(entity)||mode==="city"&&!c.cities.includes(entity)){mode="quick";entity="";}
  if(!["franchise","city"].includes(mode))entity="";
  const from=mode==="custom"?year("from",c.first):c.first,to=mode==="custom"?Math.max(from,year("to",c.last)):c.last;
  const categories=mode==="custom"&&p.has("categories")?CATEGORIES.filter(k=>p.get("categories").split(",").includes(k)):[...CATEGORIES];
  const state={year:year("year",Math.min(current,c.last)),mode,entity,from,to,categories,speed:SPEEDS.includes(Number(p.get("speed")))?Number(p.get("speed")):6,auto:p.get("auto")!=="0",event:""};
  if(selectEvents(c,state).some(e=>e.key===p.get("event")&&e.year===state.year))state.event=p.get("event");
  return state;
}
export function historyHash(s){
  const p=new URLSearchParams({view:"history",year:String(s.year),mode:s.mode});
  if(s.entity)p.set("entity",s.entity);
  if(s.mode==="custom"){p.set("from",s.from);p.set("to",s.to);p.set("categories",s.categories.join(","));}
  if(s.speed!==6)p.set("speed",s.speed);
  if(!s.auto)p.set("auto","0");
  if(s.event)p.set("event",s.event);
  return "#"+p;
}
export function venueGroups(rows,sites,league,map){
  const groups=new Map();
  for(const g of normalize(rows,sites)){
    if(!g.site?.id)continue;
    const {site}=g;
    const point=site.point??map.stadiums[league.teams.find(t=>t.id===site.map)?.stadium.name];
    const item=groups.get(site.id)??{id:site.id,name:site.name,city:site.city,point,games:[],teams:[],source:site.source};
    item.games.push(g);item.teams=uniq([...item.teams,g.home,g.away]);groups.set(site.id,item);
  }
  return [...groups.values()];
}
