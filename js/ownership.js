// Phase 4, loaded only on explicit ownership exploration. No writes to history records.
import {validateOwnership,filterHoldings,ownerConnections,franchiseConnections,coverageFor,marketFor,holdingMapYear,holdingLabel,stakeLabel,stakeForRange,eventsInRange} from "./ownership-model.js";
const el=(tag,text="",cls="")=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
const btn=(label,fn,cls="tm-button")=>{const b=el("button",label,cls);b.type="button";b.onclick=fn;return b;};
const svg=(tag,attrs={})=>{const n=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
const y=d=>Number(d.slice(0,4));
const roles={controlling:"Controlling / shared control",minority:"Minority stake",community:"Community ownership",unknown:"Control not established"};
const kinds={person:"Individual",family:"Family",corporation:"Corporation",group:"Investment / ownership group",community:"Community"};
const labels={purchase:"Purchase",sale:"Sale",succession:"Succession",swap:"Ownership swap",rescue:"Financial rescue",merger:"Merger / combination",relocation:"Ownership-related move",investment:"Investment",transfer:"Transfer"};
const relationLabels={simultaneous:"Documented simultaneous holdings",successive:"Successive holdings",indeterminate:"Overlap not established"};
const money=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0});
const yearRange=(first,last)=>Array.from({length:last-first+1},(_,i)=>[String(first+i),String(first+i)]);
function dropdown(id,items,label){const s=el("select");s.id=id;s.setAttribute("aria-label",label);for(const [key,name] of items)s.add(new Option(name,key));return s;}
function field(label,input){const l=el("label",label);l.append(input);return l;}
function sourceDrawer(refs,registry,note){
 const details=el("details","","tm-evidence");details.append(el("summary","Sources and precision"));
 if(note)details.append(el("p",note));
 for(const ref of new Set(refs)){
  const src=registry[ref];if(!src)continue;
  try{const url=new URL(src.url);if(url.protocol!=="https:")continue;const a=el("a",src.credit);a.href=url.href;a.target="_blank";a.rel="noopener noreferrer";details.append(a);}catch{/* No unvalidated links. */}
 }
 return details;
}
export async function mountOwnership(host,{catalog,map,areas,year,franchise="",signal,onBack,onFranchise}){
 const load=await fetch(new URL("../data/history/ownership.json",import.meta.url),{signal,cache:"no-cache"});
 if(!load.ok)throw Error("Ownership data unavailable");
 const data=await load.json();
 validateOwnership(data,catalog.identities,catalog.moves??[]);
 if(signal.aborted)throw new DOMException("Aborted","AbortError");
 const periods=catalog.identities,first=catalog.first,last=catalog.last,coverage=coverageFor(periods,data);
 const sourceById=data.sources;
 const latestName=id=>periods.filter(p=>p.id===id).at(-1)?.name??id;
 const nameAt=(id,yr)=>periods.find(p=>p.id===id&&p.start<=yr&&p.end>yr)?.name??((periods.filter(p=>p.id===id&&p.start<=yr).at(-1)?.name??latestName(id))+" (not active in "+yr+")");
 const owners=Object.entries(data.owners).sort((a,b)=>a[1].name.localeCompare(b[1].name));
 const root=el("section","","own-explorer");
 root.setAttribute("aria-label","Historical ownership network");
 const header=el("div","","own-heading");
 const headline=el("div");headline.append(el("h3","Ownership network"),el("p","Explore documented franchise holdings, transfers and the people behind them."));
 header.append(headline,btn("Back to History",onBack));
 const filters=el("div","","own-filters");
 const from=dropdown("own-from",yearRange(first,last),"Ownership start year"),to=dropdown("own-to",yearRange(first,last),"Ownership end year");
 const owner=dropdown("own-owner",[["","All owners"],...owners.map(([id,o])=>[id,o.name])],"Filter by owner");
 const kind=dropdown("own-kind",[["","All owner types"],...Object.entries(kinds)],"Owner type");
 const team=dropdown("own-franchise",[["","All franchises"],...coverage.slice().sort((a,b)=>latestName(a.id).localeCompare(latestName(b.id))).map(x=>[x.id,latestName(x.id)+" ("+x.id+")"])],"Filter by franchise");
 const stake=dropdown("own-stake",[["all","Any stake"],["known","Known percentage"],["unknown","Unknown percentage"]],"Stake evidence");
 const min=el("input");min.type="number";min.id="own-min-stake";min.min="0";min.max="100";min.step=".5";min.value="0";min.setAttribute("aria-label","Minimum ownership percentage");
 const minority=el("input");minority.type="checkbox";minority.id="own-minority";
 const minorLabel=el("label","Include minority & unclassified stakes","own-toggle");minorLabel.prepend(minority);
 const allYears=btn("All years",()=>{from.value=first;to.value=last;render();});
 const reset=btn("Reset filters",()=>{from.value=to.value=year;owner.value=kind.value=team.value="";stake.value="all";min.value=0;minority.checked=false;render();});
 filters.append(field("Owner",owner),field("Franchise",team),field("Owner type",kind),field("From",from),field("To",to),field("Stake evidence",stake),field("Minimum stake (%)",min),minorLabel,allYears,reset);
 const grid=el("div","","own-grid"),mapCol=el("div","","tm-map-column own-map-column"),panel=el("div","","own-panel");
 const mapTitle=el("div","","tm-map-header");mapTitle.append(el("h3","Franchise markets"));
 const zoomRow=el("div","","tm-map-actions");
 let bounds=[0,0,map.width,map.height];
 const setBounds=(cx,cy,w)=>{w=Math.min(map.width,Math.max(map.width/5,w));const h=w*map.height/map.width;bounds=[Math.max(0,Math.min(map.width-w,cx-w/2)),Math.max(0,Math.min(map.height-h,cy-h/2)),w,h];const node=mapHost.querySelector("svg");node?.setAttribute("viewBox",bounds.join(" "));if(node)node.style.touchAction=bounds[2]<map.width?"none":"pan-y";};
 function zoom(f){setBounds(bounds[0]+bounds[2]/2,bounds[1]+bounds[3]/2,bounds[2]*f);}
 const zoomIn=btn("+",()=>zoom(.65));zoomIn.setAttribute("aria-label","Zoom ownership map in");
 const zoomOut=btn("−",()=>zoom(1/.65));zoomOut.setAttribute("aria-label","Zoom ownership map out");
 zoomRow.append(zoomIn,zoomOut,btn("Reset map",()=>setBounds(map.width/2,map.height/2,map.width)));mapTitle.append(zoomRow);
 const mapHost=el("div","","tm-map own-map");mapHost.id="own-map";
 const legend=el("div","","tm-legend own-legend");
 for(const [cls,text] of [["own-node","● Documented market"],["own-community","◇ Community"],["own-simultaneous","━ Concurrent interests"],["own-successive","┄ Successive interests"],["own-transaction","┅ Transaction / merger"],["own-relocation","→ Owner-led relocation"],["own-uncertain","⋯ Timing uncertain"]])legend.append(el("span",text,cls));
 const status=el("p","","own-status");status.setAttribute("role","status");
 const locations=el("details","","tm-map-list");
 mapCol.append(mapTitle,mapHost,legend,status,locations);
 const holdingSection=el("section","","own-holdings");
 const transactionSection=el("section","","own-transactions");
 const connectedSection=el("section","","own-connections");
 const legacySection=el("section","","own-legacy");
 const coverageSection=el("details","","own-coverage");
 coverageSection.append(el("summary","Research coverage by franchise"));
 const coverageText=el("p","This is a partial evidence archive, not a full ownership register. No holding evidence is different from confirmed absence of an owner.");
 const coverageList=el("div","","own-coverage-list");coverageSection.append(coverageText,coverageList);
 panel.append(holdingSection,connectedSection,transactionSection,legacySection,coverageSection);
 grid.append(mapCol,panel);root.append(header,filters,grid);host.replaceChildren(root);
 if(franchise){team.value=franchise;from.value=first;to.value=last;}else{from.value=to.value=Math.min(last,Math.max(first,year));}
 let selectedEvent="",expanded=new Set();
 const expandAll=()=>{from.value=first;to.value=last;};
 function chooseOwner(id){owner.value=id;kind.value="";team.value="";minority.checked=true;stake.value="all";min.value=0;expandAll();render();owner.focus({preventScroll:true});}
 function chooseFranchise(id){team.value=id;owner.value=kind.value="";stake.value="all";min.value=0;expandAll();render();team.focus({preventScroll:true});}
 function recordCard(h){
  const item=el("article","","own-record");
  const o=data.owners[h.owner],yr=holdingMapYear(h,+from.value,+to.value,periods);
  const title=el("div","","own-record-title");title.append(btn(o.name,()=>chooseOwner(h.owner),"own-text-button"),el("span",kinds[o.kind],"own-kind"));
  const teamButton=btn(nameAt(h.franchise,yr),()=>chooseFranchise(h.franchise),"own-text-button");
  item.append(title,teamButton,el("small","Map reference: "+yr+" season"),el("small",roles[h.role]+(h.role==="minority"&&["brady","seymour"].includes(h.owner)?" · notable former player":"")),el("p",holdingLabel(h)),el("strong",stakeForRange(h,+from.value,+to.value)===null&&h.stake!==null?"Stake unknown in selected years · "+stakeLabel(h):stakeLabel(h)),el("small",h.status==="verified"?"Documented evidence":"Evidence status: "+h.status));
  if(h.note)item.append(el("p",h.note));
  item.append(sourceDrawer(h.sources,sourceById,"Dates retain source precision. Unknown endpoints and percentages are not estimates."),btn("Open franchise journey",()=>onFranchise(h.franchise,yr)));
  return item;
 }
 function transactionCard(e){
  const item=el("article","","own-record");
  const head=btn(e.title,()=>{selectedEvent=selectedEvent===e.id?"":e.id;render();const next=transactionSection.querySelector('[data-event="'+e.id+'"]');next?.focus({preventScroll:true});},"own-text-button");head.dataset.event=e.id;head.setAttribute("aria-pressed",String(selectedEvent===e.id));
  item.append(head,el("small",e.date+(e.alternateDates?.length?" / "+e.alternateDates.join(" / ")+" (disputed)":"")+" · "+labels[e.type]+" · "+(e.status==="verified"?"Documented":e.status)),el("p",e.note));
  item.append(el("p",e.price?money.format(e.price.amount)+" · "+e.price.description:(["merger","succession","transfer"].includes(e.type)?"No purchase price asserted":"Reported price not established")));
  const targets=el("div","","own-targets");for(const id of e.franchises)targets.append(btn(nameAt(id,y(e.date)),()=>chooseFranchise(id),"tm-button"));
  for(const id of e.owners)targets.append(btn(data.owners[id].name,()=>chooseOwner(id),"tm-button"));
  item.append(targets,sourceDrawer(e.sources,sourceById,e.move?"Owner-related relocation evidence; official franchise records remain independent.":"Source precision as shown; no missing day, price or stake inferred."));
  return item;
 }
 function eventMatches(e,f,visibleOwners){
  if(f.owner&&!e.owners.includes(f.owner)||f.kind&&!e.owners.some(id=>data.owners[id].kind===f.kind))return false;
  if(f.franchise&&!e.franchises.includes(f.franchise)&&!e.owners.some(id=>visibleOwners.has(id)))return false;
  if((f.minStake>0||f.stake!=="all")&&!e.owners.some(id=>visibleOwners.has(id)))return false;
  // Do not surface minority-only investment transactions in the default controlling layer.
  if(!f.minority&&(e.role==="minority"||e.role==="unknown"))return false;
  return true;
 }
 function renderMap(holdings,edges,events){
  const g=svg("svg",{viewBox:bounds.join(" "),role:"group","aria-label":"Ownership relationships across historical franchise markets",tabindex:"0"});
  g.append(svg("path",{d:map.land,class:"tm-land"}),svg("path",{d:map.borders,class:"tm-borders"}));
  const defs=svg("defs");const arrow=svg("marker",{id:"own-move-arrow",markerWidth:8,markerHeight:8,refX:7,refY:3,orient:"auto",markerUnits:"strokeWidth"});
  arrow.append(svg("path",{d:"M0 0 L7 3 L0 6 Z",fill:"#f08080"}));defs.append(arrow);g.append(defs);
  const routes=svg("g"),points=new Map(),focusMarkets=new Set();
  function endpoint(id,yr,role="",active=false){
   const market=marketFor(periods,id,yr),pt=areas[market]?.point;if(!pt)return null;
   const key=market;const row=points.get(key)??{market,point:pt,items:new Map(),community:false};
   row.items.set(id,{id,yr});row.community ||= role==="community";if(active)focusMarkets.add(market);points.set(key,row);return pt;
  }
  function draw(a,b,cls,txt,active=false){
   if(!a||!b||a[0]===b[0]&&a[1]===b[1])return;
   const l=svg("path",{d:"M"+a.join(" ")+" L"+b.join(" "),class:cls+(active?" own-active":"")});const title=svg("title");title.textContent=txt;l.append(title);if(cls==="own-relocation")l.setAttribute("marker-end","url(#own-move-arrow)");routes.append(l);
  }
  for(const h of holdings)endpoint(h.franchise,holdingMapYear(h,+from.value,+to.value,periods),h.role);
  for(const edge of edges){
   const a=endpoint(edge.a.franchise,holdingMapYear(edge.a,+from.value,+to.value,periods)),b=endpoint(edge.b.franchise,holdingMapYear(edge.b,+from.value,+to.value,periods));
   draw(a,b,edge.kind==="indeterminate"?"own-uncertain":"own-"+edge.kind,data.owners[edge.owner].name+" · "+relationLabels[edge.kind]);
  }
  // Multi-franchise events and explicitly evidenced relocations form a separate visual relationship.
  for(const e of events){
   const selected=e.id===selectedEvent,yr=y(e.date);
   if(e.move){
    const a=areas[e.move.from]?.point,b=areas[e.move.to]?.point;draw(a,b,"own-relocation",e.title,selected);
    for(const [market,p] of [[e.move.from,a],[e.move.to,b]])if(p){const row=points.get(market)??{market,point:p,items:new Map(),community:false};row.items.set(e.move.id,{id:e.move.id,yr});if(selected)focusMarkets.add(market);points.set(market,row);}
   }else if(e.franchises.length>1&&e.type!=="investment"||selected){
    const pts=e.franchises.map(id=>endpoint(id,yr,"",selected)).filter(Boolean);
    if(e.type!=="investment")for(let i=1;i<pts.length;i++)draw(pts[0],pts[i],"own-transaction",e.title,selected);
   }
  }
  g.append(routes);
  const list=el("div","","tm-location-list");
  function pick(row){
   if(row.items.size===1){chooseFranchise(row.items.values().next().value.id);return;}
   locations.open=true;locations.scrollIntoView({block:"nearest"});list.querySelector('[data-market="'+row.market.replace(/"/g,"")+'"]')?.focus({preventScroll:true});
  }
  for(const row of points.values()){
   const marker=svg("g",{transform:"translate("+row.point.join(" ")+")",class:"own-marker"+(row.community?" own-community":"")+(focusMarkets.has(row.market)?" own-event-marker":""),
    role:"button",tabindex:"0","aria-label":row.market+" · "+[...row.items.values()].map(x=>nameAt(x.id,x.yr)).join(", ")});
   const tip=svg("title");tip.textContent=row.market+" · "+[...row.items.values()].map(x=>nameAt(x.id,x.yr)+" ("+x.yr+")").join(", ");
   const scale=bounds[2]/Math.max(mapHost.clientWidth,210),hit=Math.max(12,scale*13),dot=Math.max(7,scale*4);
   marker.append(tip,svg("circle",{r:hit,class:"own-hit"}));
   if(row.community)marker.append(svg("path",{d:"M0 -"+(dot+2)+" L"+(dot+2)+" 0 L0 "+(dot+2)+" L-"+(dot+2)+" 0 Z",class:"own-community-mark"}));else marker.append(svg("circle",{r:dot,class:"own-point"}));
   if(owner.value||team.value||focusMarkets.has(row.market)){const label=svg("text",{x:0,y:-(dot+5),"text-anchor":row.point[0]>map.width*.75?"end":row.point[0]<map.width*.25?"start":"middle",style:"font-size:"+Math.max(13,scale*10)+"px"});label.textContent=row.market;marker.append(label);}
   marker.onclick=()=>pick(row);marker.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick(row);}};g.append(marker);
   for(const x of row.items.values()){const b=btn(row.market+" · "+nameAt(x.id,x.yr)+" · "+x.yr,()=>chooseFranchise(x.id),"tm-location");b.dataset.market=row.market.replace(/"/g,"");list.append(b);}
  }
  g.onkeydown=e=>{if(e.target!==g)return;const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(delta){e.preventDefault();setBounds(bounds[0]+bounds[2]/2+delta[0]*bounds[2]*.15,bounds[1]+bounds[3]/2+delta[1]*bounds[3]*.15,bounds[2]);}};
  let drag=null;
  g.onpointerdown=e=>{if(e.target.closest(".own-marker")||e.pointerType==="touch"&&bounds[2]===map.width)return;drag={x:e.clientX,y:e.clientY,b:[...bounds]};g.setPointerCapture(e.pointerId);};
  g.onpointermove=e=>{if(drag){const r=g.getBoundingClientRect();setBounds(drag.b[0]+drag.b[2]/2-(e.clientX-drag.x)*drag.b[2]/r.width,drag.b[1]+drag.b[3]/2-(e.clientY-drag.y)*drag.b[3]/r.height,drag.b[2]);}};
  g.onpointerup=g.onpointercancel=()=>{drag=null;};
  g.style.touchAction=bounds[2]<map.width?"none":"pan-y";mapHost.replaceChildren(g);locations.replaceChildren(el("summary","Mapped markets ("+points.size+") · text list"),list);
  status.textContent=holdings.length+" documented holding records · "+edges.length+" owner links · "+events.length+" transactions. Market areas are approximate; lines are ownership relationships, not travel or franchise lineage.";
 }
 function render(){
  if(signal.aborted)return;
  const f={from:+from.value,to:+to.value,owner:owner.value,kind:kind.value,franchise:team.value,minority:minority.checked,minStake:Math.min(100,Math.max(0,Number(min.value)||0)),stake:stake.value};
  min.value=f.minStake;
  // Persist expanded evidence drawers across filter rerenders only by record key.
  const previous=panel.querySelectorAll("details[data-record]");for(const node of previous){if(node.open)expanded.add(node.dataset.record);else expanded.delete(node.dataset.record);}
  let holdings=filterHoldings(data,{...f,franchise:""});
  if(f.franchise){const related=new Set(holdings.filter(h=>h.franchise===f.franchise).map(h=>h.owner));holdings=holdings.filter(h=>h.franchise===f.franchise||related.has(h.owner));}
  const visibleOwners=new Set(holdings.map(h=>h.owner));
  const edges=ownerConnections(data,holdings).filter(e=>!f.franchise||[e.a.franchise,e.b.franchise].includes(f.franchise));
  const events=eventsInRange(data.events,f.from,f.to).filter(e=>eventMatches(e,f,visibleOwners)).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
  if(!events.some(e=>e.id===selectedEvent))selectedEvent="";
  renderMap(holdings,edges,events);
  holdingSection.replaceChildren(el("h3",f.franchise?"Holdings and affiliated franchises":"Dated holdings"),el("p",f.franchise?"Selected franchise and documented affiliations of its matching owners.":f.minority?"Controlling, community, minority and unclassified holdings.":"Controlling and community holdings are shown by default."));
  if(!holdings.length)holdingSection.append(el("p","No documented holdings match these filters. Missing evidence is not evidence of no ownership."));
  for(const h of holdings){const item=recordCard(h),details=item.querySelector("details");details.dataset.record=h.id;details.open=expanded.has(h.id);holdingSection.append(item);}
  connectedSection.replaceChildren(el("h3","Owner connections"));
  if(!edges.length)connectedSection.append(el("p","No cross-franchise holdings documented for these filters."));
  for(const e of edges){
   const item=el("article","","own-record");item.append(el("strong",relationLabels[e.kind]),btn(data.owners[e.owner].name,()=>chooseOwner(e.owner),"own-text-button"));
   for(const h of [e.a,e.b])item.append(btn(nameAt(h.franchise,holdingMapYear(h,f.from,f.to,periods))+" · "+holdingLabel(h),()=>chooseFranchise(h.franchise),"own-text-button"));
   item.append(sourceDrawer([...e.a.sources,...e.b.sources,...(data.events.find(x=>x.id===e.event)?.sources??[])],sourceById,"Only dated evidence establishes simultaneity; successive links do not combine franchise results."));
   connectedSection.append(item);
  }
  transactionSection.replaceChildren(el("h3","Ownership transactions"));
  if(!events.length)transactionSection.append(el("p","No matching documented transactions."));
  for(const e of events){const item=transactionCard(e),details=item.querySelector("details");details.dataset.record=e.id;details.open=expanded.has(e.id);transactionSection.append(item);}
  legacySection.replaceChildren(el("h3","Other historical franchise connections"));
  const legacy=catalog.links??[];
  const visibleLegacy=legacy.filter(l=>l.year>=f.from&&l.year<=f.to&&(!f.franchise||[l.from,l.to].includes(f.franchise))&&!f.owner&&!f.kind&&f.stake==="all"&&!f.minStake);
  for(const l of visibleLegacy){
   const card=el("article","","own-record");card.append(el("strong",l.year+" · "+l.type.replaceAll("-"," ")+(l.status==="disputed"?" · disputed":"")),el("p",l.reason??"Documented organizational relationship; not a shared franchise record."));
   for(const id of [l.from,l.to])card.append(btn(nameAt(id,l.year),()=>chooseFranchise(id),"own-text-button"));
   const refs=Object.fromEntries(l.sources.map(x=>[x,{...catalog.sources[x],url:catalog.sources[x]?.url?.replace("{year}",String(l.year)).replace("{league}",l.year<1922?"APFA":"NFL")}]));
   card.append(sourceDrawer(l.sources,refs,"Source dates are season-level; official lineage remains unchanged."));legacySection.append(card);
  }
  if(!visibleLegacy.length)legacySection.append(el("p","No matching catalog relationships."));
  coverageList.replaceChildren(...coverage.map(x=>btn(latestName(x.id)+" · "+(x.holdings?x.holdings+" holding records":"No holding evidence")+" · "+x.events+" transactions",()=>chooseFranchise(x.id),"tm-result")));
 }
 from.onchange=()=>{if(+from.value>+to.value)to.value=from.value;render();};
 to.onchange=()=>{if(+to.value<+from.value)from.value=to.value;render();};
 owner.onchange=render;
 team.onchange=render;
 for(const input of [kind,stake,minority,min])input.onchange=render;
 render();return {root};
}
