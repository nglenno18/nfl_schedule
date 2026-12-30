import {eraMarker} from "./era-atlas.js";

// Number each facility by first use. Home periods may overlap, and a
// later visit or name change keeps the original number.
export function stadiumRoute(stops,i,curated){
  const pins=[],legs=[],returnLegs=[],facilities=new Map(),numbers=new Map();
  let previous,number,through=-Infinity;
  const ordered=stops.map((stop,index)=>({...stop,index})).sort((p,q)=>p.a-q.a);
  for(const {a,b,site,point,index} of ordered){
    // Allocate before projecting: a named stop outside this map (e.g.
    // London) keeps its number, but cannot anchor a pin or a line.
    const key=site?.id??site?.name;
    if(key&&!numbers.has(key))numbers.set(key,numbers.size+1);
    if(index===i)number=numbers.get(key);
    if(!key||!Number.isFinite(point?.[0])||!Number.isFinite(point?.[1])){
      previous=null;
      through=-Infinity;
      continue;
    }
    if(a>through+1)previous=null;
    // Only curated home periods establish continuous overlapping tenures.
    through=curated?Math.max(through,b):b;
    const known=facilities.get(key);
    const selected=index===i;
    if(known){
      if(previous&&previous!==known)returnLegs.push([previous,known]);
      previous=known;
      if(selected)Object.assign(known,{a,b,point,site,index,selected});
      continue;
    }
    const pin={a,b,point,site,index,number:numbers.get(key),selected};
    facilities.set(key,pin);
    pins.push(pin);
    if(previous)legs.push([previous,pin]);
    previous=pin;
  }
  return {pins,legs,number,total:numbers.size,...(returnLegs.length?{returnLegs}:{})};
}

// Merge overlapping touch targets at the current scale. Always anchor a
// group at a real facility, preferring the selected one over a centroid.
export function routeGroups(pins,left,top,scale,origin){
  const groups=[];
  const priority=p=>p.selected?2:p===origin?1:0;
  for(const pin of [...pins].sort((a,b)=>priority(b)-priority(a))){
    const x=(pin.point[0]-left)/scale,y=(pin.point[1]-top)/scale;
    const near=groups.find(g=>Math.hypot(x-g.x,y-g.y)<(pin.selected||g.pin.selected||pin===origin||g.pin===origin?42:34));
    if(near)near.members.push(pin);
    else groups.push({x,y,pin,members:[pin]});
  }
  return groups;
}

// Fit only the tapped group. Protect the year, toolbar, caption and pin
// targets without changing the marker locations or the selected stadium.
export const closestScale=.0015;
export function clusterFrame(members,w,h,scale,toolbarAbove=false){
  const xs=members.map(p=>p.point[0]),ys=members.map(p=>p.point[1]);
  const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
  if(l===r&&t===b)return null;
  const x1=36,x2=w-(toolbarAbove?36:86),y1=toolbarAbove?60:108,y2=h-54;
  const next=Math.max(closestScale,(r-l)/Math.max(1,x2-x1),(b-t)/Math.max(1,y2-y1));
  if(next>=scale*.999)return null;
  return {cx:(l+r+(w-x1-x2)*next)/2,cy:(t+b+(h-y1-y2)*next)/2,scale:next};
}

function add(parent,tag,attrs,text){
  const el=document.createElementNS("http://www.w3.org/2000/svg",tag);
  for(const [name,value] of Object.entries(attrs))el.setAttribute(name,value);
  if(text)el.textContent=text;
  parent.append(el);
  return el;
}

// The archive's Albers map has about 3.12 miles per projected unit.
// Leave room for the year, zoom buttons, caption and the 44px tap targets.
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function routeFrame(pins,w,h,focus,toolbarAbove=false){
  const points=pins.map(p=>p.point);
  if(!points.length)return {cx:480,cy:300,scale:Math.max(960/w,600/h)};
  if(!focus){
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
    // Fit the actual projected bounds into the usable map. The controls
    // occupy corners, not the entire top and right edges. Pick the closest
    // feasible zoom while keeping every anchor within the unobscured area.
    const rectangles=[
      [25,w-25,25,h-48], [164,w-77,25,h-48],
      [25,w-77,100,h-48], [25,w-25,168,h-48],
      [164,w-25,168,h-48]
    ];
    const candidates=[];
    for(const [x1,x2,y1,y2] of rectangles){
      if(x2<=x1||y2<=y1)continue;
      const scale=Math.max((r-l)/(x2-x1),(b-t)/(y2-y1),l===r&&t===b?3/(y2-y1):.0035);
      const dx=x2-x1-(r-l)/scale,dy=y2-y1-(b-t)/scale;
      for(const fx of [.5,0,1])for(const fy of [.5,0,1]){
        const left=l-(x1+fx*dx)*scale,top=t-(y1+fy*dy)*scale;
        if(points.every(([px,py])=>{
          const x=(px-left)/scale,y=(py-top)/scale;
          return x>=22&&x<=w-22&&y>=22&&y<=h-45&&
            (toolbarAbove||!(x>w-75&&y<166))&&!(x<162&&y<(toolbarAbove?48:98));
        }))candidates.push({cx:left+w*scale/2,cy:top+h*scale/2,scale});
      }
    }
    if(candidates.length)return candidates.sort((a,b)=>a.scale-b.scale)[0];
  }
  const nearby=focus?points.filter(p=>distance(focus,p)<=2.4):points;
  const width=Math.max(1,w-116),height=Math.max(1,h-138);
  const nearest=focus?Math.min(...nearby.map(p=>distance(focus,p)||Infinity)):Infinity;
  // When a whole metro would hide the closest neighbor, frame the local
  // cluster. Keep coincident references together even at the deepest zoom.
  let [l,t]=focus??points[0],r=l,b=t;
  if(focus)nearby.sort((p,q)=>distance(focus,p)-distance(focus,q));
  for(const [x,y] of nearby){
    const nextL=Math.min(l,x),nextR=Math.max(r,x),nextT=Math.min(t,y),nextB=Math.max(b,y);
    if(Math.max((nextR-nextL)/width,(nextB-nextT)/height)>nearest/54)continue;
    l=nextL;r=nextR;t=nextT;b=nextB;
  }
  const context=focus&&nearest>.8?1.6:1;
  const scale=Math.min(nearest/54,context*Math.max(l===r&&t===b?3/height:.0035,
    (r-l)/width,(b-t)/height));
  if(focus){
    const overview=routeFrame(pins,w,h);
    if(overview.scale<=scale)return overview;
  }
  let cx=(l+r)/2+Math.min(23*scale,(r-l)/4),cy=(t+b)/2-10*scale;
  if(focus){
    const x=w/2+(focus[0]-cx)/scale,y=h/2+(focus[1]-cy)/scale;
    if(x<162&&y<98){
      // Keep the selected marker clear of the persistent city caption.
      // Shift vertically rather than zooming away from its nearby venues.
      cy-=(100-y)*scale;
    }
  }
  return {cx,cy,scale};
}

// A location caption stays readable independently of collisions among SVG
// labels. Use only recorded cities and nearby documented geographic context.
const stateNames={WI:"Wisconsin",IL:"Illinois",NY:"New York",CA:"California",OH:"Ohio",MO:"Missouri",
  TX:"Texas",PA:"Pennsylvania",NJ:"New Jersey",MI:"Michigan",MA:"Massachusetts",FL:"Florida",
  MD:"Maryland",AZ:"Arizona",MN:"Minnesota",WA:"Washington",CO:"Colorado",IN:"Indiana",GA:"Georgia",
  LA:"Louisiana",TN:"Tennessee",NV:"Nevada",NC:"North Carolina",VA:"Virginia",DC:"Washington, DC"};
export function routeGeography(pins,{left,top,scale,w,h}){
  const visible=pins.filter(p=>p.point[0]>=left&&p.point[0]<=left+w*scale&&p.point[1]>=top&&p.point[1]<=top+h*scale);
  const cities=[...new Set(visible.map(p=>p.site.city).filter(Boolean))];
  if(cities.length===1)return cities[0];
  const state=p=>p.site.city?.includes(",")?stateNames[p.site.city.split(",").at(-1).trim()]:null;
  const known=pins.filter(p=>state(p));
  const region=p=>state(p)??state(known.find(q=>distance(p.point,q.point)<=3)??{site:{}});
  const states=[...new Set(visible.map(region))];
  if(states.length===1&&states[0])return states[0];
  if(cities.length>1)return cities.slice(0,2).map(c=>c.split(",")[0]).join(" · ")+(cities.length>2?" +"+(cities.length-2):"");
  const center=[left+w*scale/2,top+h*scale/2];
  const nearest=pins.slice().sort((a,b)=>distance(a.point,center)-distance(b.point,center))[0];
  return nearest?.site.city?"Near "+nearest.site.city:"Location unavailable";
}

// Modern place references only. GeoNames (CC BY 4.0), projected with
// scripts/build-history-map.py retaining 3 decimals. Source: geonames.org/<id>.
// These are independent of venue evidence and never fill missing stadium points.
const references=[
  ["Green Bay",615.690,160.167,5254962],
  ["Ashwaubenon",614.969,161.052,5244267],
  ["Allouez",615.678,161.217,5243776],
  ["De Pere",615.183,161.777,5250201],
  ["Milwaukee",620.274,192.848,5263045],
  ["West Allis",618.701,193.478,5278420],
  ["West Milwaukee",619.262,193.524,5278580],
  ["Wauwatosa",618.630,192.751,5278159]
];

const tenure=pin=>pin.a===pin.b?String(pin.a):pin.a+"–"+pin.b;

function cityLabels(plot,points,{left,top,scale,w,h}){
  const used=new Set(),boxes=[[0,142,0,79],[w-53,w,0,147],[0,w,h-31,h]];
  for(const {x,y} of points)boxes.push([x-22,x+22,y-22,y+22]);
  function fits(l,r,t,b){
    return l>=4&&r<=w-4&&t>=4&&b<=h-4&&
      !boxes.some(([x1,x2,y1,y2])=>l<x2&&r>x1&&t<y2&&b>y1);
  }
  function yearsLabel({x,y,pin}){
    const years=tenure(pin);
    const half=years.length>4?31:17;
    for(const [cx,cy] of [[x,y+31],[x,y-31],[x+half+23,y],[x-half-23,y],[x+half,y+31],[x-half,y+31]]){
      if(!fits(cx-half,cx+half,cy-8,cy+8))continue;
      boxes.push([cx-half,cx+half,cy-8,cy+8]);
      const badge=add(plot,"g",{class:"route-years","data-number":pin.number,transform:"translate("+cx+" "+cy+")"});
      add(badge,"rect",{x:-half,y:-8,width:half*2,height:16,rx:4,fill:pin.selected?"#102b3f":"#fffaf0"});
      add(badge,"text",{"text-anchor":"middle",y:4,fill:pin.selected?"#ffce66":"#123e40",
        style:"font:700 10px system-ui,sans-serif"},years);
      break;
    }
  }
  for(const point of points)if(point.members.length===1)yearsLabel(point);
  function label(x,y,city,order,place=false){
    const tag=add(plot,"g",{class:place?"route-place":"route-label",fill:place?"#536365":"#203e43",
      "text-anchor":"middle",stroke:"#fffdf6","stroke-width":3.5,"stroke-linejoin":"round","paint-order":"stroke"});
    const name=city&&add(tag,"text",{y:order?-4:4,"font-size":place?11:13,"font-weight":place?600:750},city);
    const numbers=order&&add(tag,"text",{class:"route-order",y:city?12:4,"font-size":12,"font-weight":750,fill:"#115958"},order);
    const half=Math.max(name?name.getComputedTextLength():0,numbers?numbers.getComputedTextLength():0)/2+4;
    const height=order&&city?19:10;
    const gap=place?4:23;
    const dx=half+gap,dy=height+gap;
    // A compact route may put a group just beside the year cartouche.
    // Slide the label along that edge without shifting the actual pin.
    const candidates=[[x+dx,y],[x-dx,y],[x,y+dy],[x,y-dy]];
    if(order&&x>=142&&x-half<142)candidates.push([142+half,y+dy]);
    for(const [a,b] of candidates){
      if(!fits(a-half,a+half,b-height,b+height))continue;
      boxes.push([a-half,a+half,b-height,b+height]);
      tag.setAttribute("transform",`translate(${a} ${b})`);
      if(city)used.add(city);
      return true;
    }
    tag.remove();
    return false;
  }
  const local=scale<.04;
  for(const {x,y,pin,members} of points){
    const city=pin.site.city?.split(",")[0];
    const order=members.length>1?members.map(p=>p.number).sort((a,b)=>a-b).join(" · "):"";
    const show=city&&!used.has(city)&&!local;
    if(order||show)label(x,y,show?city:"",order);
  }
  // A cluster still has one active building. Label its tenure only after
  // preserving the group order and city so the extra date cannot displace them.
  for(const point of points)if(point.members.length>1&&point.pin.selected)yearsLabel(point);
  if(local)for(const [name,px,py] of references){
    const x=(px-left)/scale,y=(py-top)/scale;
    if(used.has(name)||!fits(x-4,x+4,y-4,y+4))continue;
    if(label(x,y,name,"",true)){
      add(plot,"circle",{cx:x,cy:y,r:2.4,fill:"#536365",stroke:"#fffdf6","stroke-width":1.2});
      boxes.push([x-4,x+4,y-4,y+4]);
    }
  }
  if(local)for(const {x,y,pin,members} of points){
    const city=pin.site.city?.split(",")[0];
    if(city&&!used.has(city))label(x,y,city,"");
    if(pin.selected||members.length===1)label(x,y,pin.site.name,"");
  }
  const miles=3.116*scale;
  const unit=[.05,.1,.25,.5,1,2,5,10,20,25,50,100,200,500].filter(n=>n<=miles*Math.min(70,w-215)).at(-1);
  if(unit){
    const bar=add(plot,"g",{transform:`translate(${w-13} ${h-9})`,stroke:"#203e43"});
    add(bar,"path",{d:`M0 -4V0H${-unit/miles}v-4`,fill:"none","stroke-width":1.5});
    add(bar,"text",{y:-6,"text-anchor":"end","font-size":11,"font-weight":700,
      stroke:"#fffdf6","stroke-width":3,"paint-order":"stroke",fill:"#203e43"},"≈ "+unit+" mi");
  }
}

// This temporary trail follows navigation (including reverse or skipped
// stops). Only the permanent teal legs represent order of first use.
function travelTrail(plot,a,b){
  const trail=add(plot,"g",{class:"route-travel","aria-hidden":true});
  const path=add(trail,"path",{fill:"none",stroke:"#ad4817","stroke-width":4,
    "stroke-dasharray":"1 8","stroke-linecap":"round"});
  const head=add(trail,"circle",{r:6,fill:"#ffc447",stroke:"#16384a","stroke-width":2});
  return progress=>{
    const x=a.x+(b.x-a.x)*progress,y=a.y+(b.y-a.y)*progress;
    path.setAttribute("d",`M${a.x} ${a.y}L${x} ${y}`);
    head.setAttribute("cx",x);
    head.setAttribute("cy",y);
  };
}

export function drawStadiumRoute(layer,route,{left,top,scale,w,h,open,origin,settling,expand}){
  const plot=add(layer,"g",{transform:"translate("+left+" "+top+") scale("+scale+")","pointer-events":"none"});
  const groups=routeGroups(route.pins,left,top,scale,origin);
  const anchors=new Map(groups.flatMap(group=>group.members.map(pin=>[pin,group])));
  const visible=groups.filter(({x,y})=>x>=22&&x<=w-22&&y>=22&&y<=h-45&&
    !(x>w-75&&y<166)&&!(x<162&&y<98));
  const toScreen=pin=>[(pin.point[0]-left)/scale,(pin.point[1]-top)/scale];
  for(const [from,to,returning] of [...route.legs,...(route.returnLegs??[]).map(([a,b])=>[a,b,true])]){
    const a=anchors.get(from),b=anchors.get(to);
    const offscreen=!visible.includes(a)||!visible.includes(b);
    if(offscreen&&!((from.selected&&visible.includes(a))||(to.selected&&visible.includes(b))))continue;
    const [ax,ay]=toScreen(from),[bx,by]=toScreen(to);
    const length=Math.hypot(bx-ax,by-ay);
    if(length<.01)continue; // Coincident evidence cannot imply a move.
    // Opposite directions follow slightly different curves, but terminate
    // at their true geographic locations. Arrows indicate venue progression.
    const curve=length>65?Math.min(15,length*.08):0;
    const mx=(ax+bx)/2-(by-ay)/length*curve,my=(ay+by)/2+(bx-ax)/length*curve;
    add(plot,"path",{class:"stadium-leg"+(returning?" return-leg":""),"data-from":from.number,"data-to":to.number,
      d:`M${ax} ${ay}Q${mx} ${my} ${bx} ${by}`,fill:"none",
      opacity:origin?.35:offscreen?.65:1,stroke:returning?"#6c5185":"#336c72","stroke-width":2.6,"stroke-dasharray":returning?"3 5":"1 6","stroke-linecap":"round"});
    if(length>65){
      const x=(ax+2*mx+bx)/4,y=(ay+2*my+by)/4;
      const angle=Math.atan2(by-ay,bx-ax)*180/Math.PI;
      add(plot,"path",{class:"route-direction",d:"M-5 -4L5 0L-5 4Z",
        transform:`translate(${x} ${y}) rotate(${angle})`,fill:returning?"#6c5185":"#336c72",opacity:origin?.35:1});
    }
  }
  if(!settling)cityLabels(plot,visible,{left,top,scale,w,h});
  const travel=origin&&travelTrail(plot,anchors.get(origin),anchors.get(route.pins.find(p=>p.selected)));
  for(const {pin,x,y,members} of visible){
    const {number,selected,site}=pin;
    const order=members.map(p=>p.number).sort((a,b)=>a-b).join(",");
    const shared=members.some(m=>m!==pin&&distance(pin.point,m.point)===0);
    const label=["Stadium "+number,site.name,site.city,tenure(pin),shared?"Shared map point":null,
      members.length>1?"Stadiums "+order+". Select to explore.":null].filter(Boolean).join(" · ");
    const button=add(plot,"g",{transform:`translate(${x} ${y})`,role:"button",
      class:"route-pin"+(selected?" selected":""),"data-number":number,"data-group":order,"pointer-events":"all",
      tabindex:0,"aria-pressed":selected,"aria-label":label});
    add(button,"title",{},label);
    const closest=Math.min(...visible.filter(g=>g.pin!==pin).map(g=>Math.hypot(g.x-x,g.y-y)),44);
    add(button,"circle",{class:"pin-target",r:Math.min(22,closest/2),fill:"transparent"});
    if(selected){
      const d="M0 -20L6 -8L20 -6L10 4L12 18L0 12L-12 18L-10 4L-20 -6L-6 -8Z";
      add(button,"path",{d,fill:"white",stroke:"white","stroke-width":6,"stroke-linejoin":"round"});
      add(button,"path",{class:"active-site",d,fill:"#ffc447",stroke:"#16384a","stroke-width":2,"stroke-linejoin":"round"});
    }else{
      const icon=eraMarker(layer.ownerSVGElement,false);
      if(icon)button.append(icon);
      else add(button,"circle",{r:14,fill:"#12645e",stroke:"white","stroke-width":3});
    }
    add(button,"text",{class:"pin-number","text-anchor":"middle",y:selected?5.5:5,
      fill:selected?"#102b3f":"white","font-weight":800,"font-size":number>9?12:14,
      style:"font-family:system-ui,sans-serif;font-style:normal"},number);
    if(members.length>1){
      add(button,"circle",{cx:12,cy:-12,r:8,fill:"#fffaf0",stroke:"#17665e","stroke-width":1.4});
      add(button,"text",{x:12,y:-9,"text-anchor":"middle","font-size":9,"font-weight":800,fill:"#123e40"},members.length);
    }
    function choose(){
      const focused=document.activeElement===button;
      if(members.length>1)return expand(members,member=>open(member.index));
      open(pin.index);
      if(focused)layer.querySelector(".route-pin.selected")?.focus({preventScroll:true});
    }
    button.onclick=choose;
    button.onkeydown=e=>{
      if(e.key==="Enter"||e.key===" "){e.preventDefault();choose();}
    };
  }
  return travel;
}
