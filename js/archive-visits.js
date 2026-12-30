// Historical visits use game + building, not the modern host/team key.
import {localStorage} from "./storage.js";
import {sharedView} from "./shared.js";

const key="stadium-season:historical-visits:v1";

function readVisits(){
  const rows=JSON.parse(localStorage.getItem(key)??"[]");
  return rows.filter(v=>v && typeof v.id==="string" && typeof v.site==="string" && Number.isInteger(v.year));
}

export function historicalVisits(){
  if(sharedView())return [];
  try{return readVisits();}catch{return [];}
}

export function addVisitControl(venue,game,name){
  if(!game.site || sharedView())return;
  const has=v=>v.id===game.id && v.site===game.site.id;
  const button=document.createElement("button");
  button.type="button";
  button.className="archive-visit";
  const icon=document.createElementNS("http://www.w3.org/2000/svg","svg");
  icon.setAttribute("aria-hidden","true");
  icon.setAttribute("viewBox","0 0 24 24");
  // Map pin with a plus or check. The compact caption survives narrow cards.
  icon.innerHTML='<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><path/>';
  const label=document.createElement("span");
  button.append(icon,label);
  function update(saved){
    const text=saved?"Remove visit":"Save visit";
    button.title=text;
    button.setAttribute("aria-label",text);
    button.setAttribute("aria-pressed",String(saved));
    icon.lastChild.setAttribute("d",saved?"m8.8 10 2.1 2.2 4.3-4.4":"M9 10h6m-3-3v6");
    label.textContent=saved?"Saved":"Visit";
  }
  update(historicalVisits().some(has));
  button.onclick=()=>{
    if(sharedView())return;
    try{
      const list=readVisits(),remove=list.some(has);
      const item={id:game.id,site:game.site.id,year:game.season,
        label:game.date+" · "+game.site.name+" · "+name(game.away)+" / "+name(game.home)};
      localStorage.setItem(key,JSON.stringify(remove?list.filter(v=>!has(v)):[...list,item]));
      update(!remove);
      document.dispatchEvent(new Event("historical-visits-change"));
    }catch{
      label.textContent="Retry";
      button.title="Storage unavailable · retry";
      button.setAttribute("aria-label",button.title);
    }
  };
  venue.append(button);
}
