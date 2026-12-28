// Separate evidence layer: never modifies the historical identity/game catalog.
// Years in date fields denote uncertain calendar-day precision, not January 1.
const KINDS=new Set(["person","family","corporation","group","community"]);
const ROLES=new Set(["controlling","minority","community","unknown"]);
const TYPES=new Set(["purchase","sale","succession","swap","rescue","merger","relocation","investment","transfer"]);
const STATUS=new Set(["verified","disputed","estimated","unknown","pending"]);
const yearOf=d=>Number(d?.slice(0,4));
const isYear=d=>d?.length===4;
const lo=d=>isYear(d)?d+"-01-01":d;
const hi=d=>isYear(d)?d+"-12-31":d;
function validDate(d){
  if(typeof d!=="string"||!/^\d{4}(?:-\d{2}-\d{2})?$/.test(d)||yearOf(d)<1920||yearOf(d)>2026)return false;
  if(isYear(d))return true;
  const t=new Date(d+"T00:00:00Z");
  return Number.isFinite(+t)&&t.toISOString().slice(0,10)===d;
}
function require(ok,message){if(!ok)throw Error(message);}
export function validateOwnership(data,periods,moves){
  require(data?.schema===1&&typeof data.release==="string"&&validDate(data.reviewed),"Unsupported ownership catalog");
  require(data.sources&&data.owners&&Array.isArray(data.holdings)&&Array.isArray(data.events),"Missing ownership collections");
  const ids=new Set(periods.filter(p=>p.kind!=="joint").map(p=>p.id)), registry=data.sources;
  for(const [id,s] of Object.entries(registry)){
    require(s.credit&&s.use==="independent facts and links only"&&validDate(s.retrieved)&&typeof s.url==="string","Incomplete source "+id);
    require(new URL(s.url).protocol==="https:","Unsafe source "+id);
  }
  const cite=r=>require(Array.isArray(r.sources)&&r.sources.length&&r.sources.every(id=>Object.hasOwn(registry,id)),"Missing or invalid evidence: "+r.id);
  const owner=id=>Object.hasOwn(data.owners,id);
  for(const [id,o] of Object.entries(data.owners)){
    require(/^[a-z0-9-]+$/.test(id)&&o.name&&KINDS.has(o.kind),"Invalid owner "+id);cite({...o,id});
  }
  const records=new Set();
  for(const h of data.holdings){
    require(h.id&&!records.has(h.id)&&owner(h.owner)&&ids.has(h.franchise)&&ROLES.has(h.role)&&STATUS.has(h.status),"Invalid holding "+h.id);
    records.add(h.id);cite(h);
    require((h.start===null||validDate(h.start))&&(h.end===null||validDate(h.end))&&validDate(h.asOf),"Invalid date "+h.id);
    require(!h.start||lo(h.start)<=hi(h.asOf),"Start after evidence "+h.id);
    require(!h.end||(!h.start||lo(h.start)<hi(h.end))&&lo(h.asOf)<=hi(h.end),"Inverted range "+h.id);
    require(h.stake===null||Number.isFinite(h.stake)&&h.stake>0&&h.stake<=100,"Invalid stake "+h.id);
    require(h.role!=="community"||data.owners[h.owner].kind==="community","Community ownership must be distinct");
    require(h.role!=="minority"||h.stake===null||h.stake<50,"Minority percentage inconsistent");
    require(h.status!=="disputed"||!!h.note,"Dispute needs explanation");
    require(h.stakeAsOf===undefined||h.stake!==null&&validDate(h.stakeAsOf)&&lo(h.stakeAsOf)<=hi(h.asOf)&&hi(h.stakeAsOf)>=lo(h.start??h.asOf)&&(!h.end||lo(h.stakeAsOf)<hi(h.end)),"Invalid stake date");
    require(periods.some(p=>p.id===h.franchise&&p.start<=yearOf(h.asOf)&&p.end>yearOf(h.start??h.asOf)),"Holding outside NFL scope "+h.id);
  }
  for(const e of data.events){
    require(e.id&&!records.has(e.id)&&TYPES.has(e.type)&&STATUS.has(e.status)&&validDate(e.date)&&e.title&&e.note,"Invalid transaction "+e.id);
    records.add(e.id);cite(e);
    require(Array.isArray(e.franchises)&&e.franchises.length&&new Set(e.franchises).size===e.franchises.length&&e.franchises.every(id=>ids.has(id)),"Invalid franchise references "+e.id);
    require(Array.isArray(e.owners)&&e.owners.every(owner),"Invalid owner references "+e.id);
    require(e.role===undefined||ROLES.has(e.role),"Invalid transaction stake role");
    require(e.price===null||Number.isFinite(e.price.amount)&&e.price.amount>0&&e.price.currency==="USD"&&e.price.description,"Invalid price "+e.id);
    require(e.status!=="disputed"||!!e.note,"Missing dispute context");
    require(e.alternateDates===undefined||e.status==="disputed"&&Array.isArray(e.alternateDates)&&e.alternateDates.length&&e.alternateDates.every(d=>validDate(d)&&d!==e.date)&&e.sources.length>=2,"Invalid competing event dates");
    if(e.move||e.type==="relocation"){
      require(e.type==="relocation"&&e.move&&e.franchises.includes(e.move.id)&&moves.some(m=>m.id===e.move.id&&m.year===yearOf(e.date)&&m.from===e.move.from&&m.to===e.move.to),"Unverified relocation reference "+e.id);
      require(e.owners.length&&e.causalEvidence&&e.sources.includes(e.causalEvidence),"Missing causal evidence "+e.id);
    }
    if(e.successive)require(e.franchises.length>=2&&Array.isArray(e.successive)&&e.successive.every(id=>e.owners.includes(id)),"Invalid successive relationship");
  }
  return true;
}
// Possible interval uses the earliest/last dates consistent with reported precision.
// An open end is bounded by the observation, not projected into future seasons.
function possible(h){return [lo(h.start??h.asOf),h.end?hi(h.end):hi(h.asOf)];}
function certain(h){
  if(!h.start)return isYear(h.asOf)?null:[h.asOf,h.asOf];
  const start=hi(h.start),end=h.end?lo(h.end):lo(h.asOf);
  // An exact end is exclusive; using strict overlap below avoids swap-day inference.
  return start<=end?[start,end]:null;
}
export function stakeForRange(h,from,to){
  return h.stakeAsOf&&(yearOf(h.stakeAsOf)<from||yearOf(h.stakeAsOf)>to)?null:h.stake;
}
export function filterHoldings(data,{from=1920,to=2026,owner="",kind="",franchise="",minority=false,minStake=0,stake="all"}={}){
  const first=String(from)+"-01-01",last=String(to)+"-12-31";
  if(from>to)return [];
  return data.holdings.filter(h=>{
    const [a,b]=possible(h);
    // Exact boundaries are exclusive, but year-only end might fall any day of that year.
    if(a>last||b<first||h.end&&!isYear(h.end)&&b===first)return false;
    if(owner&&h.owner!==owner||kind&&data.owners[h.owner].kind!==kind||franchise&&h.franchise!==franchise)return false;
    if(!minority&&!["controlling","community"].includes(h.role))return false;
    const observed=stakeForRange(h,from,to);
    if(stake==="unknown"&&observed!==null||stake==="known"&&observed===null)return false;
    if(minStake>0&&(observed===null||observed<minStake))return false;
    return true;
  }).sort((a,b)=>possible(a)[0].localeCompare(possible(b)[0])||a.id.localeCompare(b.id));
}
export function ownerConnections(data,holdings){
  const out=[];
  for(let i=0;i<holdings.length;i++)for(let j=i+1;j<holdings.length;j++){
    const a=holdings[i],b=holdings[j];
    if(a.owner!==b.owner||a.franchise===b.franchise)continue;
    const ac=certain(a),bc=certain(b);
    const exactSnapshot=!a.start&&!b.start&&!isYear(a.asOf)&&a.asOf===b.asOf;
    const overlap=ac&&bc&&ac[0]<bc[1]&&bc[0]<ac[1];
    const dateOverlaps=(x,d)=>x&&lo(x)<=hi(d)&&lo(d)<=hi(x);
    const matchesBoundary=(before,after,e)=>dateOverlaps(before.end??(!before.start?before.asOf:null),e.date)&&dateOverlaps(after.start??(!after.end?after.asOf:null),e.date);
    const succession=data.events.find(e=>e.status==="verified"&&e.successive?.includes(a.owner)&&[a.franchise,b.franchise].every(f=>e.franchises.includes(f))&&(matchesBoundary(a,b,e)||matchesBoundary(b,a,e)));
    // An observation is not an exit date. Only explicit divestment, an exact
    // nonoverlapping endpoint, or a directly matched transfer proves succession.
    const disjoint=(before,after)=>before.end&&after.start&&(hi(before.end)<lo(after.start)||!isYear(before.end)&&hi(before.end)===lo(after.start));
    const kind=(a.status&&a.status!=="verified"||b.status&&b.status!=="verified")?"indeterminate":succession?"successive":overlap||exactSnapshot?"simultaneous":disjoint(a,b)||disjoint(b,a)?"successive":"indeterminate";
    out.push({owner:a.owner,a,b,kind,event:succession?.id??null});
  }
  return out;
}
export function eventsInRange(events,from,to){return events.filter(e=>[e.date,...(e.alternateDates??[])].some(d=>yearOf(d)>=from&&yearOf(d)<=to));}
export function franchiseConnections(data,id){
  return data.events.filter(e=>e.franchises.includes(id)).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
}
export function coverageFor(periods,data){
  const ids=[...new Set(periods.map(p=>p.id))];
  return ids.map(id=>({id,holdings:data.holdings.filter(h=>h.franchise===id).length,events:franchiseConnections(data,id).length}));
}
export function marketFor(periods,id,year){
  const p=periods.find(p=>p.id===id&&p.start<=year&&year<p.end);
  if(!p)return null;
  // Match the existing History map's documented Tennessee market transition.
  return id==="TEN"&&year>=1997?(year===1997?"Memphis":"Nashville"):p.market??null;
}
export function stakeLabel(h){return h.stake===null?"Stake unknown":h.stake+"%"+(h.stakeAsOf?" (reported "+h.stakeAsOf+")":"");}
export function holdingLabel(h){
  if(!h.start)return "Recorded "+h.asOf+" · start "+(h.end?"unknown; ended "+h.end:"and end unknown");
  if(h.end)return h.start+" → "+h.end+" (end exclusive; date precision as shown)";
  return h.start+" → documented "+h.asOf+" · end unknown";
}
export function holdingMapYear(h,from,to,periods){
  const [a,b]=possible(h),start=Math.max(from,yearOf(a)),end=Math.min(to,yearOf(b));
  const target=Math.min(end,Math.max(start,yearOf(h.asOf)));
  if(periods){
    for(let yr=target;yr>=start;yr--)if(marketFor(periods,h.franchise,yr))return yr;
    for(let yr=target+1;yr<=end;yr++)if(marketFor(periods,h.franchise,yr))return yr;
  }
  return end>=start?target:null;
}
