import {parkSource,parkArchive} from "./packers-ballparks.js";
import {stadiumSummary} from "./facts.js";
import {paintTeam} from "./colors.js";
import {facilityEvidence,displayViews,venueRecord} from "./venue-evidence.js";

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
  if(sites["Athletic Park (Milwaukee)"])sites["Borchert Field"]??=sites["Athletic Park (Milwaukee)"];
  for(const site of Object.values(sites))Object.assign(site,venueFacts[site.id]??{});
  for(const [name,[x,y,title]] of Object.entries(additional)){
    const site=sites[name]??={id:title};
    site.city??=["Hagemeister Park","Bellevue Park","Original City Stadium"].includes(name)?"Green Bay, WI":"Milwaukee, WI";
    site.point??=[x,y];
    site.source??="https://en.wikipedia.org/wiki/"+title;
  }
}

const el=(tag,cls,text="")=>Object.assign(document.createElement(tag),{className:cls,textContent:text});
const link=(text,href)=>Object.assign(el("a","",text),{href,target:"_blank",rel:"noopener noreferrer"});
const action=(label,fn)=>Object.assign(el("button","pchip",label),{type:"button",onclick:fn});
export const coordinates=(site,map,league)=>site?.point??map.stadiums[league.teamById.get(site?.map)?.stadium.name];

const commons="https://upload.wikimedia.org/wikipedia/commons/";
const imageRecord=file=>"https://commons.wikimedia.org/wiki/File:"+file.split("/").pop();

// Local derivatives are keyed to the reviewed source files, never to a
// year or team. A visitor can still open the original from the viewer.
const localPreview=new Map([
  ["whaifinder/Milwaukee_WI_WX_8_728_19370726.jpg","state-fair-1937.webp"],
  ["a/a9/Soldier_Field_Chicago_aerial_view.jpg","soldier-field-1988.webp"],
  ["clinton-library/42-WHPO-P16964-05A.jpg","soldier-field-1994.webp"]
]);

function imageUrl({file,previewUrl,thumb}){
  if(localPreview.has(file))return new URL("../media/venues/"+localPreview.get(file),import.meta.url).href;
  return previewUrl??commons+(thumb?"thumb/"+file+"/960px-"+file.split("/").pop():file);
}

function enlarge(card,photos,img){
  const dialog=el("dialog","venue-viewer");
  const heading=el("b","");
  heading.setAttribute("aria-live","polite");
  const description=el("p","");
  const close=action("Close",()=>dialog.close());
  dialog.append(close,heading,img.cloneNode(),description);
  const views=photos.flatMap(p=>p.alternate?[p,{...p,file:p.alternate}]:[p]);
  let index=0;
  function credit(photo){
    dialog.setAttribute("aria-label",photo.caption);
    heading.textContent=photo.caption;
    const context=photo.reference?"This view is from another year. The stadium may look different. ":"";
    description.replaceChildren(context+photo.credit+" ");
    if(photo.license)description.append(link(...photo.license),". ");
    description.append("Thumbnail cropped to fit. ",link("Image record ↗︎",photo.sourcePage??imageRecord(photo.file)));
    if(localPreview.has(photo.file)){
      const full=/^(clinton-library|whaifinder)\//.test(photo.file)?photo.previewUrl:commons+photo.file;
      description.append(" · ",link("Full resolution ↗︎",full));
    }
  }
  credit(views[0]);
  if(views.length>1){
    const label=i=>views[i].kind==="program"?"Game program":views.length>2?"Next image":
      views.some(v=>v.kind==="program")?"Stadium view":i?"Second view":"First view";
    const next=action(label(1),()=>{
      const target=(index+1)%views.length,photo=views[target];
      const view=new Image();
      view.alt=photo.alt;
      view.referrerPolicy="no-referrer";
      next.disabled=true;
      view.onload=()=>{
        dialog.querySelector("img").replaceWith(view);
        credit(photo);
        index=target;
        next.textContent=label((index+1)%views.length);
        next.disabled=false;
      };
      view.onerror=()=>next.replaceWith(link(next.textContent+" ↗︎",photo.sourcePage??imageRecord(photo.file)));
      view.src=imageUrl(photo);
    });
    dialog.append(next);
  }
  dialog.onclose=()=>dialog.remove();
  card.append(dialog);
  dialog.showModal();
}

// Insert the figure and credit together only after the image loads.
function showPhoto(card,body,foot,photos,compact){
  const [photo]=photos;
  if(!card.isConnected||!photo)return;
  const img=new Image();
  img.alt=photo.alt;
  img.referrerPolicy="no-referrer";
  img.onload=()=>{
    if(!card.isConnected)return;
    const figure=el("figure","venue-photo");
    const view=()=>enlarge(card,photos,img);
    const button=action("",view);
    button.className="venue-enlarge";
    button.setAttribute("aria-label","Enlarge archived image · "+photo.caption+(compact?" · "+photo.byline:""));
    const caption=el("span","",photo.caption+" ↗︎");
    if(compact){
      caption.append(el("small","venue-credit",photo.byline));
    }else{
      const credit=action(photo.byline,view);
      credit.className="venue-credit";
      foot.prepend(credit);
    }
    button.append(img,caption);
    figure.append(button);
    body.prepend(figure);
  };
  img.onerror=()=>showPhoto(card,body,foot,photos.slice(1),compact);
  img.src=imageUrl(photo);
}

// Keep a single disclosure stable as dated stadium facts load after game sources.
function venueSupport(){
  const bar=el("div","venue-support");
  const panel=el("div","venue-source-panel");
  const toggle=action("",()=>{
    panel.hidden=!panel.hidden;
    toggle.setAttribute("aria-expanded",String(!panel.hidden));
  });
  toggle.className="venue-source-toggle";
  toggle.setAttribute("aria-expanded","false");
  panel.hidden=toggle.hidden=true;
  panel.append(el("div","game-refs"),el("div","history-refs"));
  bar.append(toggle,panel);
  return bar;
}

export function setVenueSources(bar,group,refs){
  const panel=bar.querySelector(".venue-source-panel");
  const toggle=bar.querySelector(".venue-source-toggle");
  panel.querySelector("."+group+"-refs").replaceChildren(refs);
  const count=panel.querySelectorAll("a").length;
  toggle.hidden=!count;
  toggle.textContent="Sources ("+count+")";
}

// Keep the pre-league park independent of the selected schedule and map.
// These photos open at their archives. A public card never fetches them.
function parkHistory(years,year){
  const block=el("section","park-history");
  const view=el("div","park-detail");
  view.setAttribute("aria-live","polite");
  const choices=el("div","park-years");
  choices.setAttribute("role","group");
  choices.setAttribute("aria-label","Hagemeister Park through the years");
  function select(era){
    years.forEach((p,i)=>choices.children[i].setAttribute("aria-pressed",String(p===era)));
    const heading=years.length>1?era.title:era.label+" · "+era.title;
    view.replaceChildren(el("b","",heading),el("p","",era.text));
    if(era.photo){
      const photo=link("Photo · "+era.caption+" ↗",era.photo);
      view.append(photo,el("small","",era.credit));
    }
  }
  for(const era of years)choices.append(action(era.label,()=>select(era)));
  if(years.length>1)block.append(choices);
  block.append(view);
  select(years.find(p=>p.year<=year&&p.last>=year)??years.at(-1));
  return block;
}

function historyFacts(record,year,count,seats,support){
  const fragment=document.createDocumentFragment();
  const line=text=>fragment.append(el("small","",text));
  if(count&&!support)line(count+" documented "+(count===1?"game":"games")+" here in "+year);
  const dates=[["Opened",record.opened],["Closed",record.closed],["Demolished",record.demolished]]
    .filter(([,date])=>date).map(([label,date])=>label+" "+date);
  if(dates.length)line(dates.join(" · "));
  if(record.note)line(record.note);
  if(record.names)line(record.names.map(n=>n.name+" ("+n.start+"–"+(n.end-1)+")").join(" · "));
  if(seats)line(seats.year+" · "+seats.seats.toLocaleString("en-US")+" seats ("+seats.configuration+")");
  if(record.renovations)line("Improvements · "+record.renovations.join(", "));
  const references=el("small","venue-sources");
  for(const href of record.sources){
    let url;
    try{url=new URL(href);}catch{continue;}
    if(!support&&references.childElementCount)references.append(" · ");
    const label=record.labels?.[href]??url.hostname.replace(/^www\./,"");
    references.append(link(label+" ↗︎",href));
  }
  if(support)setVenueSources(support,"history",references);
  else if(references.childElementCount)fragment.append(references);
  return fragment;
}

function venueStats(record,{a,b,year,curated},count,seats){
  const stats=el("dl","sf-stats");
  function add(label,value){
    const stat=el("div","sf-stat");
    stat.append(el("dt","",label),el("dd","",value));
    stats.append(stat);
  }
  // These are season boundaries, not the calendar dates of dedications.
  const changeAt=y=>{
    const before=record.names?.find(n=>n.end===y);
    const after=record.names?.find(n=>n.start===y);
    return before&&after&&before.name!==after.name?before:null;
  };
  const previous=changeAt(a);
  if(record.opened)add("Opened",String(record.opened).slice(0,4));
  if(seats)add("Seats · "+seats.year,seats.seats.toLocaleString("en-US"));
  if(count)add("All games · "+year,count);
  if(previous){
    add("Renamed by",a);
    if(stats.childElementCount<4)add("Former name",previous.name);
  }else if(changeAt(b+1))add("Renamed by",b+1);
  if(a!==b){
    if(stats.childElementCount<4)add(curated?"Seasons":"Seasons listed",b-a+1);
    if(stats.childElementCount<4&&!record.opened)add(curated?"First season":"First listed",a);
    if(stats.childElementCount<4)add(curated?"Through":"Last listed",b);
    if(stats.childElementCount<4&&record.location)add("Site",record.location);
  }else if(!count)add("Season",a??year);
  return stats;
}

// Use the same dated evidence for a past building reached via a modern game.
// A season and an address alone do not establish a present-day facility.
export async function pastVenueStats(site,year){
  const record=venueRecord(site,undefined,await facilityEvidence());
  const seats=record.capacity.find(c=>c.year===year);
  const block=el("div","venue-evidence");
  block.append(venueStats(record,{year},0,seats),historyFacts(record,year,0,seats));
  return block;
}

export function venueCard(site,facts,league,games=[],{year=games[0]?.season,teamId,a,b,curated,gameId,hosts,unmapped,match=false}={}){
  if(!site){
    if(!gameId||match)return el("small","","Venue unknown · no location recorded");
    // Keep the game accessible without assigning a stadium or coordinates.
    const card=el("article","venue-card sf-picked");
    const more=el("details","venue-more sf-toggle titled");
    const summary=stadiumSummary({name:"Venue unknown",description:"No location recorded"});
    summary.className="venue-body";
    more.append(summary,el("div","venue-foot"),venueSupport());
    card.append(more);
    return card;
  }
  const timeline=a!=null;
  const card=el("article","venue-card sf-picked");
  const current=league.teamById.get(site.map)?.stadium.name;
  const currentOpening=facts?.stadiums?.[current]?.opened;
  const opened=currentOpening<=year?currentOpening:undefined;
  const otherPeriod=timeline&&(year<a||year>b);
  const count=otherPeriod||!site.id?0:games.filter(g=>g.season===year&&g.site?.id===site.id&&
    (!teamId||g.home===teamId||g.away===teamId)).length;
  const more=el("details","venue-more sf-toggle titled");
  paintTeam(more,league.teamById.get(teamId));
  const toggle=stadiumSummary({name:site.name,hosts});
  toggle.className="venue-body";
  const description=toggle.querySelector(".sf-toggle-sub");
  const evidence=el("div","venue-evidence");
  const displayedYear=otherPeriod?a:year;
  const initial=venueRecord(site,opened);
  const {parkYears}=initial;
  const source=parkSource(site.id,displayedYear);
  const period=el("div","venue-period");
  const foot=el("div","venue-foot");
  more.append(toggle,period,foot);
  if(parkYears)more.append(parkHistory(parkYears,displayedYear));
  if(source)more.append(parkArchive(source));
  more.append(evidence);
  const support=!match&&(gameId||timeline)?venueSupport():null;
  if(support)more.append(support);
  card.append(more);
  function render(register){
    const record=register?venueRecord(site,opened,register):initial;
    const seats=record.capacity.find(c=>otherPeriod?a<=c.year&&c.year<=b:c.year===year);
    const details=[site.city,unmapped?"Unmapped":null];
    if(seats)details.push(seats.seats.toLocaleString("en-US")+" seats ("+seats.year+")");
    if(record.opened)details.push("Opened "+String(record.opened).slice(0,4));
    description.textContent=details.filter(Boolean).join(" · ");
    evidence.replaceChildren(historyFacts(record,year,count,seats,support));
    if(!evidence.childElementCount&&timeline){
      const span=a===b?a:a+"–"+b;
      evidence.append(el("small","",(curated?"Home period · ":"Designated home games · ")+span));
    }
    const stats=venueStats(record,{a,b,year,curated},count,seats);
    if(!timeline){
      evidence.prepend(stats);
      return;
    }
    period.querySelector("dl")?.remove();
    period.append(stats);
  }
  render();
  // A single cached local register supplies the compact facts. Photos stay lazy.
  if(hosts)facilityEvidence().then(register=>{if(register&&card.isConnected)render(register);});
  let started=false,photos=displayViews(site.id,year,a,b,gameId);
  const preview=photos.find(p=>p.kind!=="program");
  if(match){
    toggle.classList.add("game-archive-media");
    toggle.append(el("span","game-archive-credit muted",preview?[preview.caption,preview.byline].join(" · "):parkYears||source?"Historical photo available":"No verified stadium photo for "+year));
  }else if(preview?.reference){
    // Keep the collapsed map card compact. Keep ranges and uncertain
    // dates as written on the image, including an earlier capture year.
    const date=preview.caption.match(/(?:c\. )?\b(?:19|20)\d{2}(?:s|–\d{2}| or \d{4})?/)?.[0]??preview.year;
    const badge=el("span","venue-reference","Ref. "+date);
    badge.title=preview.caption;
    toggle.append(badge);
  }
  if(preview){
    const thumb=el("img","venue-thumb");
    thumb.loading="lazy";
    thumb.referrerPolicy="no-referrer";
    thumb.alt=preview.caption;
    thumb.title=preview.caption+" · "+preview.byline;
    thumb.onerror=()=>{
      thumb.remove();
      toggle.querySelector(".venue-reference")?.remove();
      const credit=toggle.querySelector(".game-archive-credit");
      if(credit)credit.textContent="Stadium photo unavailable";
      else if(gameId)toggle.append(el("small","venue-failure muted","Stadium photo unavailable"));
    };
    thumb.src=imageUrl(preview);
    toggle.prepend(thumb);
  }
  async function load(){
    if(!card.isConnected||started)return;
    started=true;
    showPhoto(card,period,timeline&&support?support:foot,photos,gameId&&!match);
    photos=[];
    const register=await facilityEvidence();
    if(register&&card.isConnected)render(register);
    else started=false;
  }
  more.ontoggle=()=>{if(more.open)load();};
  return card;
}

export function timelineIcon(button){
  const paths={
    stadium:"M2 9Q12 3 22 9L20 18Q12 22 4 18ZM2 9Q12 15 22 9M8 12V19M16 12V19M6 7V2L10 4H6M18 7V2L22 4H18",
    ownership:"M10 10a6 6 0 1 1 4 4L11 17H8V20H4V16ZM17 7a1 1 0 1 0 0 .1",
    logo:"M12 2L21 5V11Q21 17 12 22Q3 17 3 11V5ZM8 11L11 14L16 8"
  };
  const icon=el("span","timeline-icon");
  icon.setAttribute("aria-hidden","true");
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 24 24");
  const path=document.createElementNS(svg.namespaceURI,"path");
  path.setAttribute("d",paths[button.dataset.kind]);
  svg.append(path);
  icon.append(svg);
  const mark=button.querySelector(".era-mark");
  if(mark)icon.append(mark);
  button.prepend(icon);
}

// One chronological sequence keeps focus order identical to visual order.
export function stadiumTrack(root,{rows,sites,year,map,league,curated,focus,restore}){
  const rail=el("div","history-rail");
  const upper=el("div","history-events");
  const track=el("div","venue-track");
  for(const title of root.querySelectorAll(":scope > strong"))title.remove();
  for(const line of root.querySelectorAll(".era-track,.franchise-highlights"))upper.append(line);
  const stops=rows.map(([a,b,name])=>{
    const site={...sites[name],name};
    return {a,b,site,point:coordinates(site,map,league)};
  });
  const caption=el("small","rail-key","Stadium · Team mark · Ownership");
  caption.title=curated?"Home venues · dates may overlap":"Designated home games · neutral status may be unknown";
  if(!rows.length)caption.textContent="No documented home venues in this archive.";
  rail.setAttribute("role","group");
  rail.setAttribute("aria-label","Franchise and stadium timeline");
  const bar=el("div","rail-bar");
  bar.append(el("strong","","Timeline"),caption);
  const eventCard=root.querySelector(".franchise-event-card");
  if(eventCard)root.append(eventCard);
  root.append(bar,rail);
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
    item.dataset.kind="stadium";
    if(!stops[i].point)item.lastChild.append(" · unmapped");
    item.setAttribute("aria-label","Stadium · "+item.firstChild.textContent+" · "+item.lastChild.textContent);
    if(a<=year&&year<=b)item.setAttribute("aria-current","date");
    item.setAttribute("aria-pressed","false");
    track.append(item);
    return item;
  });
  const moment=action("",restore);
  moment.className="game-moment";
  moment.hidden=true;
  moment.append(el("b","",year),el("span",""));
  const entries=[...upper.querySelectorAll("li,.franchise-highlights button"),...items,moment];
  const start=item=>parseInt(item.querySelector("b").textContent,10);
  for(const item of entries.sort((a,b)=>start(a)-start(b))){
    if(item===moment){rail.append(moment);continue;}
    const isName=item.tagName==="LI";
    const wrap=el(isName?"ol":"div",isName?"era-track":items.includes(item)?"venue-track":"franchise-highlights");
    if(isName){
      const button=item.querySelector("button");
      const extra=item.lastChild;
      if(extra.nodeType===Node.TEXT_NODE)button.append(extra);
      button.querySelector(".era-mark")?.remove();
    }
    if(item.dataset.kind)timelineIcon(item);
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
  const first=entries.filter(item=>item!==moment&&start(item)<=year).at(-1)??entries[0];
  requestAnimationFrame(()=>{
    if(index<0&&moment.hidden)center(first.tagName==="LI"?first.querySelector("button"):first);
  });
  function dismissEvent(){
    if(eventCard)eventCard.hidden=true;
    rail.querySelector('.franchise-dot[aria-expanded="true"]')?.setAttribute("aria-expanded","false");
  }
  function close(game,label){
    pause();
    deselect();
    if(!game){
      moment.hidden=true;
      delete moment.dataset.game;
      return;
    }
    dismissEvent();
    moment.hidden=false;
    moment.dataset.game=game.id;
    moment.firstChild.textContent=new Date(game.date+"T12:00Z").toLocaleDateString("en-US",
      {month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
    moment.lastChild.textContent=label;
    moment.title=game.date+" · "+label;
    moment.setAttribute("aria-current","step");
    center(moment);
  }
  function deselect(){
    moment.removeAttribute("aria-current");
    items[index]?.classList.remove("active");
    items[index]?.setAttribute("aria-pressed","false");
    index=-1;
  }
  function open(i,playing=false,initial=false){
    if(!playing||i===stops.length-1)pause();
    dismissEvent();
    deselect();
    index=i;
    items[i].classList.add("active");
    items[i].setAttribute("aria-pressed","true");
    center(items[i]);
    focus(stops,i,open,curated,pause,initial);
  }
  function activeStop(games,mappedOnly){
    const active=stops.filter(s=>(!mappedOnly||s.point)&&s.a<=year&&year<=s.b);
    // When two home tenures overlap, prefer the documented game site.
    const first=games.find(g=>g.site?.id&&!g.neutral&&!g.venueEvidence?.designationDisputed&&
      active.some(s=>s.site.id===g.site.id));
    return active.find(s=>first&&s.site.id===first.site.id)??active[0];
  }
  close.navigation=(games,bind)=>{
    if(!stops.length)return;
    const home=activeStop(games,false)??stops.findLast(s=>s.b<year)??stops[0];
    bind(stops,stops.indexOf(home),open,curated);
  };
  close.overview=games=>{
    const home=activeStop(games,true);
    if(home)open(stops.indexOf(home),false,true);
  };
  return close;
}
