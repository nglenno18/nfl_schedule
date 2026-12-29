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
  for(const site of Object.values(sites))Object.assign(site,venueFacts[site.id]??{});
  for(const [name,[x,y,title]] of Object.entries(additional)){
    const site=sites[name]??={id:title};
    site.city??=["Hagemeister Park","Bellevue Park","Original City Stadium"].includes(name)?"Green Bay, WI":"Milwaukee, WI";
    site.point=[x,y];
    site.source="https://en.wikipedia.org/wiki/"+title;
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
    title?await photoFor(title):null;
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

export function venueCard(site,facts,league,games){
  const card=el("div","venue-card");
  if(!site)return el("small","","Venue unknown · no location recorded");
  const current=league.teamById.get(site.map)?.stadium.name;
  const fact=facts?.stadiums[current];
  const title=site.source?.split("/wiki/")[1]??current;
  const body=el("div","venue-body");
  body.append(el("strong","",site.name),el("span","",site.city??""));
  if(games){
    const at=games.filter(g=>g.site?.id===site.id);
    body.append(el("small","",at.length+" documented "+(at.length===1?"game":"games")+" here in "+games[0].season));
  }
  if(fact)body.append(el("small","","Opened "+fact.opened+" · "+fact.capacity.toLocaleString("en-US")+" seats (2026)"));
  else if(site.name==="Milwaukee County Stadium")body.append(el("small","","Opened 1953 · 36,011 seats at opening"));
  else if(site.opened||site.capacity)body.append(el("small","",[
    site.opened?"Opened "+site.opened:"Opening year unknown",
    site.capacity?site.capacity.toLocaleString("en-US")+" seats (reference capacity)":"Capacity unknown"
  ].join(" · ")));
  else body.append(el("small","","Opening year and capacity unverified"));
  if(site.source||title)body.append(link("Venue source",site.source??"https://en.wikipedia.org/wiki/"+title.replaceAll(" ","_")));
  const more=el("details","venue-more");
  more.append(el("summary","","Venue facts"));
  while(body.children.length>2)more.append(body.children[2]);
  body.append(more);
  card.append(body);
  // Avoid starting remote image requests for discarded slider positions.
  requestAnimationFrame(()=>{if(card.isConnected)showPhoto(card,site,title);});
  return card;
}

// Identities and milestones share the upper lane. The two lanes scroll together.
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
  const caption=el("small","muted",curated?"Home venues · dates may overlap":"Recorded home games only · gaps possible");
  if(!rows.length)caption.textContent="No documented home venues in this archive.";
  if(upper.children.length)rail.append(upper);
  rail.append(track);
  root.prepend(rail,caption);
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
  // Give events with the same start year a shared column, including ties.
  const columns=new Map();
  for(const [lane,entries] of [
    [1,upper.querySelectorAll("li,.franchise-highlights button")],[2,items]
  ]){
    for(const item of entries){
      const start=parseInt(item.querySelector("b").textContent,10);
      if(!columns.has(start))columns.set(start,[[],[]]);
      columns.get(start)[lane-1].push(item);
      item.style.gridRow=lane;
    }
  }
  let column=1;
  for(const y of [...columns.keys()].sort((a,b)=>a-b)){
    const lanes=columns.get(y);
    for(const lane of lanes)lane.forEach((item,n)=>item.style.gridColumn=column+n);
    column+=Math.max(...lanes.map(lane=>lane.length));
  }
  function center(item){
    if(!item||!rail.isConnected)return;
    rail.scrollLeft+=item.getBoundingClientRect().left-rail.getBoundingClientRect().left-(rail.clientWidth-item.offsetWidth)/2;
  }
  requestAnimationFrame(()=>{if(index<0)center(rail.querySelector("[aria-current]"));});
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
