// Extra coordinates use the same Albers projection as scripts/build-history-map.py.
// Distinguish the original Green Bay building from the name used in 1957–64.
const additional={
 "Hagemeister Park":[616.1,160.4,"Hagemeister_Park"],
 "Bellevue Park":[616.3,160.5,"Bellevue_Park_(stadium)"],
 "Original City Stadium":[616.1,160.4,"City_Stadium_(Green_Bay)"],
 "Borchert Field":[620,192.1,"Borchert_Field"],
 "State Fair Park":[618.6,193.4,"Wisconsin_State_Fair_Park"],
 "Marquette Stadium":[619.4,193,"Marquette_Stadium"],
};
export function supplement(sites,venueFacts){
  // The dated Green Bay home track and the earlier game registry use different labels.
  if(sites["Bellevue Field"])sites["Bellevue Park"]??=sites["Bellevue Field"];
  for(const site of Object.values(sites))Object.assign(site,venueFacts[site.id]??{});
  for(const [name,[x,y,title]] of Object.entries(additional)){
    const site=sites[name]??={id:title};
    site.city??=["Hagemeister Park","Bellevue Park","Original City Stadium"].includes(name)?"Green Bay, WI":"Milwaukee, WI";
    site.point??=[x,y];
    site.source??="https://en.wikipedia.org/wiki/"+title;
  }
}
const photos={
 "wrigley-field":["1/1b/Wrigley_Field,_Chicago.jpg","Curt Teich · circa 1950 postcard · public domain"],
 "griffith-stadium":["5/50/Griffith_Stadium_during_1925_World_Series.jpg","Library of Congress · 1925 · public domain"],
 "original-city-stadium":["a/a8/City_Stadium.jpg","Chad Davis · modern site photograph","2.0"],

 "lambeau-field":["7/78/LambeaufieldGreenbay.jpg","Schreibkraft · 2003","3.0"],
 "soldier-field":["5/5c/Soldier_Field_aerial.jpg","NASA"],
 "milwaukee-county-stadium":["3/39/06CountyStadium09-24-2000.jpg","Jwhouk · 2000"]
};
const el=(tag,cls,text="")=>Object.assign(document.createElement(tag),{className:cls,textContent:text});
const link=(text,href)=>Object.assign(el("a","",text),{href,target:"_blank",rel:"noopener noreferrer"});
const action=(label,fn)=>Object.assign(el("button","pchip",label),{type:"button",onclick:fn});
export const coordinates=(site,map,league)=>site?.point??map.stadiums[league.teamById.get(site?.map)?.stadium.name];

const cached=new Map();
async function photoFor(title){
  if(!cached.has(title))cached.set(title,(async()=>{
    const url=new URL("https://en.wikipedia.org/w/api.php");
    url.search=new URLSearchParams({action:"query",prop:"pageimages",piprop:"name|thumbnail",pilicense:"free",
      pithumbsize:"500",redirects:"1",format:"json",origin:"*",titles:title});
    const response=await fetch(url,{referrerPolicy:"no-referrer"});
    const page=Object.values((await response.json()).query.pages)[0];
    const src=page?.thumbnail?.source;
    if(src?.startsWith("https://upload.wikimedia.org/wikipedia/commons/") && /\.jpe?g$/i.test(page.pageimage))
      return [src,page.pageimage];
  })().catch(()=>null));
  return cached.get(title);
}
async function showPhoto(card,site,title){
  const box=el("div","venue-photo","Photo unavailable");
  card.append(box);
  const known=photos[site.id];
  const result=known?["https://upload.wikimedia.org/wikipedia/commons/"+(["wrigley-field","original-city-stadium","griffith-stadium"].includes(site.id)?"thumb/"+known[0]+"/960px-"+known[0].split("/").pop():known[0]),known[0].split("/").pop()]:
    title&&!site.referenceOnly?await photoFor(title):null;
  if(!result||!card.isConnected)return;
  const img=new Image();
  img.alt=site.name+" · venue photograph";
  img.referrerPolicy="no-referrer";
  img.loading="lazy";
  img.className="pending-media";
  img.onload=()=>{
    const credit=link(known?known[1]:"Photo credits & license","https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(result[1]));
    img.classList.remove("pending-media");
    box.replaceChildren(img,credit);
    if(known?.[2])box.append(" · ",link("CC BY-SA "+known[2],"https://creativecommons.org/licenses/by-sa/"+known[2]+"/"));
  };
  img.onerror=()=>img.remove();
  box.append(img);
  img.src=result[0];
}

// Do not load the historical register until the visitor opens Venue facts.
// A bad response leaves the existing summary intact and can be retried.
let facilityRequest;
function facilityEvidence(){
  return facilityRequest??=fetch(new URL("../data/history/facility-evidence.json",import.meta.url))
    .then(async response=>{
      if(!response.ok)throw Error("Venue register unavailable");
      const data=await response.json();
      if(data.schema!==1||!data.facilities)throw Error("Invalid venue register");
      return data.facilities;
    }).catch(()=>{facilityRequest=null;return null;});
}

function historyFacts(record){
  if(!record||!Array.isArray(record.capacity)||!Array.isArray(record.sources))return null;
  const fragment=document.createDocumentFragment();
  const line=text=>fragment.append(el("small","",text));
  const dates=[["Opened",record.opened],["Closed",record.closed],["Demolished",record.demolished]]
    .filter(([,date])=>date).map(([label,date])=>label+" "+date);
  if(dates.length)line(dates.join(" · "));
  if(record.note)line(record.note);
  if(Array.isArray(record.names)){
    line("Selected seasons · "+record.names.map(n=>n.name+" ("+n.start+"–"+(n.end-1)+")").join(" · "));
  }
  for(const {year,seats,configuration} of record.capacity){
    line(year+" · "+seats.toLocaleString("en-US")+" seats ("+configuration+")");
  }
  if(Array.isArray(record.renovations))line("Improvements · "+record.renovations.join(", "));
  const references=el("small","","Sources · ");
  for(const href of record.sources){
    let url;
    try{url=new URL(href);}catch{continue;}
    if(url.protocol!=="https:")continue;
    if(references.childElementCount)references.append(" · ");
    references.append(link(url.hostname.replace(/^www\./,""),href));
  }
  if(!references.childElementCount)return null;
  fragment.append(references);
  return fragment;
}

export function venueCard(site,facts,league,games){
  const card=el("div","venue-card");
  if(!site)return el("small","","Venue unknown · no location recorded");
  const current=league.teamById.get(site.map)?.stadium.name;
  const fact=facts?.stadiums[current];
  const title=site.source?.split("/wiki/")[1]??current;
  const body=el("div","venue-body");
  body.append(el("strong","",site.name),el("span","",site.city??""));
  const more=el("details","venue-more");
  more.append(el("summary","","Venue facts"));
  if(games?.length){
    const at=games.filter(g=>g.site?.id===site.id);
    more.append(el("small","",at.length+" documented "+(at.length===1?"game":"games")+" here in "+games[0].season));
  }
  const summary=el("div","");
  if(fact)summary.append(el("small","","Opened "+fact.opened+" · "+fact.capacity.toLocaleString("en-US")+" seats (2026)"));
  else if(site.name==="Milwaukee County Stadium")summary.append(el("small","","Opened 1953 · 36,011 baseball seats at opening"));
  else if(site.opened||site.capacity)summary.append(el("small","",[
    site.opened?"Opened "+site.opened:"Opening year unknown",
    site.capacity?site.capacity.toLocaleString("en-US")+" seats (reference capacity)":"Capacity unknown"
  ].join(" · ")));
  else summary.append(el("small","","Opening year and capacity unverified"));
  if(site.source||title)summary.append(link("Venue source",site.source??"https://en.wikipedia.org/wiki/"+title.replaceAll(" ","_")));
  more.append(summary);
  more.ontoggle=async()=>{
    if(!more.open||!site.id)return;
    const register=await facilityEvidence();
    if(!register||!more.isConnected||!more.open||!Object.hasOwn(register,site.id))return;
    const evidence=historyFacts(register[site.id]);
    if(!evidence)return;
    if(fact)evidence.append(el("small","",fact.capacity.toLocaleString("en-US")+" seats (2026)"));
    else if(site.capacity&&!register[site.id].capacity.length){
      evidence.append(el("small","",site.capacity.toLocaleString("en-US")+" seats (reference capacity)"));
      if(site.source)evidence.append(link("Capacity reference",site.source));
    }
    summary.replaceChildren(evidence);
    more.ontoggle=null;
  };
  body.append(more);
  card.append(body);
  // Avoid starting remote image requests for discarded slider positions.
  requestAnimationFrame(()=>{if(card.isConnected)showPhoto(card,site,title);});
  return card;
}

// One chronological sequence keeps focus order identical to visual order.
export function stadiumTrack(root,{rows,sites,year,map,league,curated,focus}){
  const rail=el("div","history-rail");
  const upper=el("div","history-events");
  const track=el("div","venue-track");
  for(const title of root.querySelectorAll(":scope > strong"))title.remove();
  for(const line of root.querySelectorAll(".era-track,.franchise-highlights"))upper.append(line);
  const stops=rows.map(([a,b,name])=>{
    const site={...sites[name],name};
    return {a,b,site,point:coordinates(site,map,league)};
  });
  const caption=el("small","rail-key","◆ Stadium   ● Franchise");
  caption.title=curated?"Home venues · dates may overlap":"Designated home games · neutral status may be unknown";
  if(!rows.length)caption.textContent="No documented home venues in this archive.";
  rail.setAttribute("role","group");
  rail.setAttribute("aria-label","Franchise and stadium timeline");
  const bar=el("div","rail-bar");
  bar.append(caption);
  root.prepend(bar,rail);
  let index=-1,timer;
  const tour=action("Stadium tour",()=>{
    if(timer){pause();return;}
    if(index<0||index===stops.length-1)open(0);
    tour.textContent="Pause";
    timer=setInterval(()=>open(index+1,true),2400);
  });
  tour.className="venue-tour";
  if(stops.length>1)caption.after(tour);
  function pause(){
    clearInterval(timer);
    timer=null;
    tour.textContent="Stadium tour";
  }
  const items=stops.map(({a,b,site},i)=>{
    const item=action("",()=>open(i));
    item.append(el("b","",a===b?a:a+"–"+b),el("span","",site.name));
    if(a<=year&&year<=b)item.setAttribute("aria-current","date");
    item.setAttribute("aria-pressed","false");
    track.append(item);
    return item;
  });
  const entries=[...upper.querySelectorAll("li,.franchise-highlights button"),...items];
  const start=item=>parseInt(item.querySelector("b").textContent,10);
  for(const item of entries.sort((a,b)=>start(a)-start(b))){
    const isName=item.tagName==="LI";
    const wrap=el(isName?"ol":"div",isName?"era-track":items.includes(item)?"venue-track":"franchise-highlights");
    if(isName){
      const button=item.querySelector("button");
      const extra=item.lastChild;
      if(extra.nodeType===Node.TEXT_NODE)button.append(extra);
      button.querySelector(".era-mark")?.remove();
    }
    wrap.append(item);
    rail.append(wrap);
  }
  rail.addEventListener("click",event=>{
    const dot=event.target.closest(".franchise-dot");
    if(dot){pause();center(dot);}
  });
  function center(item){
    if(!item||!rail.isConnected)return;
    rail.scrollLeft+=item.getBoundingClientRect().left-rail.getBoundingClientRect().left-(rail.clientWidth-item.offsetWidth)/2;
  }
  requestAnimationFrame(()=>{
    if(index<0)center(entries.filter(item=>start(item)<=year).at(-1)??entries[0]);
  });
  function close(){
    pause();
    deselect();
  }
  function deselect(){
    items[index]?.classList.remove("active");
    items[index]?.setAttribute("aria-pressed","false");
    index=-1;
  }
  function open(i,playing=false){
    if(!playing||i===stops.length-1)pause();
    deselect();
    index=i;
    items[i].classList.add("active");
    items[i].setAttribute("aria-pressed","true");
    center(items[i]);
    focus(stops,i,open,curated);
  }
  return close;
}
