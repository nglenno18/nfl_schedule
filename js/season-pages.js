import {FIRST_RANGE_YEAR} from "./completed-seasons.js";
// One range navigator. Leave horizontal calendar and bracket gestures alone.
export function seasonPages(years,initial, mapYear=null){
  const bar=document.getElementById("season-pages");
  bar.replaceChildren();
  const archiveYears=mapYear?[mapYear]:years.filter(year=>year<FIRST_RANGE_YEAR);
  const modernYears=mapYear?[]:years.filter(year=>year>=FIRST_RANGE_YEAR);
  // Historical seasons are individual pages; modern planning is one range.
  const pageYears=[...archiveYears,...modernYears.slice(0,1)];
  bar.hidden=pageYears.length<2;
  const select=document.createElement("select");
  select.setAttribute("aria-label","Season in selected range");
  select.id="page-season";
  for(const year of pageYears){
    const label=year>=FIRST_RANGE_YEAR&&modernYears.length>1?year+"–"+modernYears.at(-1):year;
    select.add(new Option(label,year));
  }
  const progress=document.createElement("output");
  const slider=document.createElement("input");
  Object.assign(slider,{type:"range",min:0,max:pageYears.length-1,step:1});
  slider.setAttribute("aria-label","Slide between seasons");
  const step=(n)=>show(pageYears[select.selectedIndex+n]);
  function button(n,label){
    const b=Object.assign(document.createElement("button"),{type:"button",className:"pchip",textContent:n<0?"‹":"›",onclick:()=>step(n)});
    b.setAttribute("aria-label",label);
    return b;
  }
  const prev=button(-1,"Previous season"),next=button(1,"Next season");
  if(!bar.hidden)bar.append(prev,select,next,slider,progress);
  select.onchange=()=>show(+select.value);
  slider.oninput=()=>show(pageYears[+slider.value]);
  let touch;
  bar.ontouchstart=e=>{touch=e.target===slider?null:e.touches[0];};
  bar.ontouchend=e=>{
    if(!touch)return;
    const dx=e.changedTouches[0].clientX-touch.clientX;
    if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-touch.clientY)*2)step(dx<0?1:-1);
    touch=null;
  };
  const past=document.getElementById("past");
  const api={show,year:initial,singleSeason:years.length===1};
  function show(year){
    if(!years.includes(year))return;
    if(mapYear) year=mapYear;
    else if(year>=FIRST_RANGE_YEAR)year=modernYears[0];
    api.year=year;
    const historical=!!mapYear || year<FIRST_RANGE_YEAR;
    select.value=year;
    const i=select.selectedIndex;
    prev.disabled=i===0;
    next.disabled=i===pageYears.length-1;
    slider.value=i;
    slider.setAttribute("aria-valuetext",select.options[i].text);
    progress.value=(i+1)+" of "+pageYears.length;
    const changed=historical!==document.body.classList.contains("past-only");
    document.body.classList.toggle("past-only",historical);
    past.hidden=!historical;
    if(changed)api.switchEra?.(historical);
    if(historical)api.archive?.(year);
    else api.leaveArchive?.();
    for(const row of document.querySelectorAll("[data-season-page]"))
      row.classList.toggle("season-offpage",historical && +row.dataset.seasonPage!==year);
  }
  show(initial);
  return api;
}
