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
    site.point=[x,y];
    site.source="https://en.wikipedia.org/wiki/"+title;
  }
}
const photos={
 "lambeau-field":["7/78/LambeaufieldGreenbay.jpg","Schreibkraft · 2003","3.0"],
 "soldier-field":["5/5c/Soldier_Field_aerial.jpg","NASA"],
 "milwaukee-county-stadium":["3/39/06CountyStadium09-24-2000.jpg","Jwhouk · 2000"]
};
const el=(tag,cls,text="")=>Object.assign(document.createElement(tag),{className:cls,textContent:text});
const link=(text,href)=>Object.assign(el("a","",text),{href,target:"_blank",rel:"noopener noreferrer"});
const action=(label,fn)=>Object.assign(el("button","pchip",label),{type:"button",onclick:fn});
const svg=(type,attrs)=>{
  const e=document.createElementNS("http://www.w3.org/2000/svg",type);
  for(const [key,value] of Object.entries(attrs))e.setAttribute(key,value);
  return e;
};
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
  const result=known?["https://upload.wikimedia.org/wikipedia/commons/"+known[0],known[0].split("/").pop()]:
    title?await photoFor(title):null;
  if(!result)return;
  const img=new Image();
  img.alt=site.name+" · venue photograph";
  img.referrerPolicy="no-referrer";
  img.onload=()=>{
    const credit=link(known?known[1]:"Photo credits & license","https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(result[1]));
    box.replaceChildren(img,credit);
    if(known?.[2])box.append(" · ",link("CC BY-SA 3.0","https://creativecommons.org/licenses/by-sa/3.0/"));
  };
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
  if(title)body.append(link("Venue source","https://en.wikipedia.org/wiki/"+title.replaceAll(" ","_")));
  card.append(body);
  showPhoto(card,site,title);
  return card;
}

export function stadiumTrack(root,{rows,sites,year,map,league,facts,curated,pauseGame}){
  const bar=el("div","venue-head");
  bar.append(el("b","","Stadiums"));
  root.append(bar);
  if(!rows.length){
    root.append(el("small","muted","No documented home venues in this archive."));
    return;
  }
  const stops=rows.map(([a,b,name])=>{
    const site={...sites[name],name};
    return {a,b,site,point:coordinates(site,map,league)};
  });
  const track=el("div","venue-track");
  const panel=el("div","venue-path");
  panel.hidden=true;
  const toggle=action("Show on map",()=>panel.hidden?open(0,true):close());
  toggle.setAttribute("aria-expanded","false");
  bar.append(toggle);
  root.append(track,el("small","muted",curated?"Home venues · dates may overlap":"Recorded home games only · includes alternate sites. Gaps reflect missing records."),panel);
  const items=stops.map(({a,b,site},i)=>{
    const item=action("",()=>open(i,false));
    item.append(el("b","",a===b?a:a+"–"+b),el("span","",site.name));
    if(a<=year&&year<=b)item.setAttribute("aria-current","date");
    track.append(item);
    return item;
  });
  const current=items.find(item=>item.hasAttribute("aria-current"));
  if(current)requestAnimationFrame(()=>{if(track.isConnected)track.scrollLeft=Math.max(0,current.offsetLeft-items[0].offsetLeft-15);});
  const chart=svg("svg",{role:"img","aria-label":"Dated home stadium locations"});
  const pts=stops.map(s=>s.point).filter(Boolean);
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
  const width=pts.length?Math.max(40,(right-left)*1.45,(bottom-top)*2.5):960;
  const scale=width/960;
  chart.setAttribute("viewBox",pts.length?[(left+right-width)/2,(top+bottom-width*.625)/2,width,width*.625].join(" "):"0 0 960 600");
  chart.append(svg("path",{d:map.land,fill:"#24496d"}),svg("path",{d:map.borders,fill:"none",stroke:"#83a1b9","stroke-width":scale}));
  const layer=svg("g",{});
  chart.append(layer);
  const side=el("div","venue-side"),status=el("strong",""),card=el("div","");
  status.setAttribute("aria-live","polite");
  const controls=el("div","quick");
  const back=action("‹",()=>open(index-1,false)),next=action("›",()=>open(index+1,false));
  back.setAttribute("aria-label","Previous stadium");
  next.setAttribute("aria-label","Next stadium");
  const play=action("Play",()=>timer?pause():open(index===stops.length-1?0:index,true,true));
  controls.append(back,play,next);
  side.append(status,controls,card);
  panel.append(chart,side);
  let timer,index=0;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  function pause(){clearInterval(timer);timer=null;play.textContent=index===stops.length-1?"Replay":"Play";}
  function close(){pause();panel.hidden=true;toggle.setAttribute("aria-expanded","false");toggle.textContent="Show on map";items.forEach(b=>b.classList.remove("active"));}
  function open(i,auto,explicit=false){
    pauseGame();
    pause();
    panel.hidden=false;
    toggle.setAttribute("aria-expanded","true");
    toggle.textContent="Hide map";
    draw(i);
    if(auto && (!reduce.matches||explicit) && !next.disabled){
      play.textContent="Pause";
      timer=setInterval(()=>draw(index+1),2400);
    }
  }
  function draw(i){
    index=i;
    back.disabled=i===0;
    next.disabled=i===stops.length-1;
    if(next.disabled)pause();
    items.forEach((item,j)=>item.classList.toggle("active",i===j));
    track.scrollLeft+=items[i].getBoundingClientRect().left-track.getBoundingClientRect().left-track.clientWidth/2+items[i].offsetWidth/2;
    const {a,site,point}=stops[i];
    status.textContent=a+" · "+(i+1)+" / "+stops.length+(point?"":" · Location unknown");
    card.replaceChildren(venueCard(site,facts,league));
    layer.replaceChildren();
    for(let j=0;j<=i;j++){
      const p=stops[j].point,q=stops[j-1]?.point;
      if(!p)continue;
      if(q && (curated||stops[j].a<=stops[j-1].b+1) && (p[0]!==q[0]||p[1]!==q[1])){
        const path=svg("path",{d:"M"+q.join(" ")+" L"+p.join(" "),fill:"none",stroke:"#ffcb57","stroke-width":5*scale,"stroke-dasharray":2*scale+" "+11*scale,"stroke-linecap":"round"});
        if(i===j&&!reduce.matches){
          const reveal=svg("animate",{attributeName:"d",from:"M"+q.join(" ")+" L"+q.join(" "),to:path.getAttribute("d"),dur:"0.85s",begin:"indefinite",fill:"freeze"});
          path.append(reveal);
          layer.append(path);
          reveal.beginElement?.();
        }else layer.append(path);
      }
      layer.append(svg("circle",{cx:p[0],cy:p[1],r:(j===i?13:7)*scale,fill:j===i?"#ffc34b":"#fff",stroke:"#10294b","stroke-width":3*scale}));
    }
    if(point){
      const label=svg("text",{x:point[0],y:point[1]-24*scale,fill:"white","text-anchor":"middle","font-size":36*scale,"font-weight":700});
      label.textContent=a;
      label.setAttribute("paint-order","stroke");
      label.setAttribute("stroke","#0b2440");
      label.setAttribute("stroke-width",6*scale);
      layer.append(label);
    }
  }
  return close;
}
