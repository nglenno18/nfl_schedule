import {paintTeam} from "./colors.js";
import {teamMark} from "./era.js";

// Use the schedule's existing trigger, search, Done button and chip tray.
export function archivePicker({league,year,teams,conf,team,conference,division,opponent,venue,clear,opponentIds,name:clubName,toggleOpponent}){
  const get=id=>document.getElementById(id);
  const active=team.value||division.value||conference.value;
  const name=team.value?team.selectedOptions[0].text:active;
  get("picker-summary").textContent=name||"🏈 Choose Your Teams";
  get("picker-label").hidden=!active;
  get("picker-open").classList.toggle("empty",!active);
  const chips=get("chosen-teams");
  chips.replaceChildren();
  function chip(text,click,cls=""){
    return Object.assign(document.createElement("button"),{type:"button",textContent:text,onclick:click,className:"pchip "+cls});
  }
  function choose(field,id){
    field.value=id;
    field.onchange();
    get("team-search").value="";
    get("picker-done").click();
  }
  for(const field of [conference,division,team,opponent,venue]){
    if(!field.value)continue;
    if(field===opponent){
      for(const id of opponentIds){
        const label=clubName(id);
        const remove=chip("vs "+label,()=>toggleOpponent(id),"on removable");
        remove.dataset.opponent=id;
        remove.setAttribute("aria-label","Remove "+label);
        chips.append(remove);
      }
      continue;
    }
    const prefix=field===venue?"@ ":"";
    const b=chip(prefix+field.selectedOptions[0].text.split(" · ")[0],()=>choose(field,""),"on removable");
    if(field===team)paintTeam(b,league.teamById.get(field.value));
    chips.append(b);
  }
  chips.hidden=!chips.childElementCount;
  const root=get("archive-picks");
  root.replaceChildren();
  const top=document.createElement("div");
  top.className="quick";
  top.append(chip("All teams",()=>{clear();get("picker-done").click();},active?"":"on"));
  for(const o of Array.from(conference.options).slice(1))
    top.append(chip(o.text,()=>choose(conference,o.value),o.value===conference.value?"on":""));
  const grid=document.createElement("div");
  grid.className="picker-divs";
  root.append(top,grid);
  for(const group of new Set(teams.map(t=>t.division))){
    const section=document.createElement("div"),list=document.createElement("div");
    section.className="pdiv";
    list.className="pteams";
    const heading=chip(group||"League",()=>{
      if(!group){clear();get("picker-done").click();return;}
      if(conf(teams.find(t=>t.division===group))===group)choose(conference,group);
      else {
        if(!Array.from(division.options).some(o=>o.value===group))choose(conference,"");
        choose(get("past-division"),group);
      }
    },"div");
    section.append(heading,list);
    for(const t of teams.filter(t=>t.division===group)){
      const b=chip(t.name,()=>{
        if(!Array.from(team.options).some(o=>o.value===t.id))clear();
        choose(get("past-team"),team.value===t.id?"":t.id);
      },"team"+(t.id===team.value?" on":""));
      b.dataset.search=(t.id+" "+t.name).toLowerCase();
      b.setAttribute("aria-pressed",String(t.id===team.value));
      paintTeam(b,league.teamById.get(t.id));
      b.prepend(teamMark(t.id,t.name,league,{year}));
      list.append(b);
    }
    grid.append(section);
  }
}
