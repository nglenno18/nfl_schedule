// Number each facility by first use. Home periods may overlap, and a
// later visit or name change keeps the original number.
export function stadiumRoute(stops,i,curated){
  const pins=[],legs=[],facilities=new Map(),numbers=new Map();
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
      if(selected)Object.assign(known,{a,b,point,site,index,selected});
      continue;
    }
    const pin={a,b,point,site,index,number:numbers.get(key),selected};
    facilities.set(key,pin);
    pins.push(pin);
    if(previous)legs.push([previous,pin]);
    previous=pin;
  }
  return {pins,legs,number,total:numbers.size};
}

// Merge overlapping touch targets at the current scale. Always anchor a
// group at a real facility, preferring the selected one over a centroid.
export function routeGroups(pins,left,top,scale,origin){
  const groups=[];
  const priority=p=>p.selected?2:p===origin?1:0;
  for(const pin of [...pins].sort((a,b)=>priority(b)-priority(a))){
    const x=(pin.point[0]-left)/scale,y=(pin.point[1]-top)/scale;
    const near=groups.find(g=>Math.hypot(x-g.x,y-g.y)<44);
    if(near)near.members.push(pin);
    else groups.push({x,y,pin,members:[pin]});
  }
  return groups;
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
export function routeFrame(pins,w,h,focus){
  const points=pins.map(p=>p.point);
  if(!points.length)return {cx:480,cy:300,scale:Math.max(960/w,600/h)};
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
  return {cx:(l+r)/2+Math.min(23*scale,(r-l)/4),cy:(t+b)/2-10*scale,scale};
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
  const used=new Set(),boxes=[[0,122,0,59],[w-53,w,0,147],[0,w,h-31,h]];
  for(const {x,y} of points)boxes.push([x-22,x+22,y-22,y+22]);
  function fits(l,r,t,b){
    return l>=4&&r<=w-4&&t>=4&&b<=h-4&&
      !boxes.some(([x1,x2,y1,y2])=>l<x2&&r>x1&&t<y2&&b>y1);
  }
  for(const {x,y,pin} of points){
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
  function label(x,y,city,order,place=false){
    const tag=add(plot,"g",{class:place?"route-place":"route-label",fill:place?"#536365":"#203e43",
      "text-anchor":"middle",stroke:"#fffdf6","stroke-width":3.5,"stroke-linejoin":"round","paint-order":"stroke"});
    const name=city&&add(tag,"text",{y:order?-4:4,"font-size":place?11:13,"font-weight":place?600:750},city);
    const numbers=order&&add(tag,"text",{class:"route-order",y:city?12:4,"font-size":12,"font-weight":750,fill:"#115958"},order);
    const half=Math.max(name?name.getComputedTextLength():0,numbers?numbers.getComputedTextLength():0)/2+4;
    const height=order&&city?19:10;
    const gap=place?4:23;
    const dx=half+gap,dy=height+gap;
    for(const [a,b] of [[x+dx,y],[x-dx,y],[x,y+dy],[x,y-dy]]){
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

export function drawStadiumRoute(layer,route,{left,top,scale,w,h,open,origin,settling}){
  const plot=add(layer,"g",{transform:"translate("+left+" "+top+") scale("+scale+")","pointer-events":"none"});
  const groups=routeGroups(route.pins,left,top,scale,origin);
  const anchors=new Map(groups.flatMap(group=>group.members.map(pin=>[pin,group])));
  const visible=groups.filter(({x,y})=>x>=22&&x<=w-22&&y>=22&&y<=h-45&&
    !(x>w-75&&y<166)&&!(x<134&&y<77));
  const drawn=new Set();
  for(const [from,to] of route.legs){
    const a=anchors.get(from),b=anchors.get(to);
    const key=[a.pin.number,b.pin.number].sort().join("-");
    if(a===b||drawn.has(key))continue;
    // At city scale keep the selected stadium's connection to the next
    // market, but suppress unrelated lines that just cross this viewport.
    const offscreen=!visible.includes(a)||!visible.includes(b);
    if(offscreen&&!((from.selected&&visible.includes(a))||(to.selected&&visible.includes(b))))continue;
    drawn.add(key);
    add(plot,"path",{class:"stadium-leg",d:`M${a.x} ${a.y}L${b.x} ${b.y}`,fill:"none",
      opacity:origin ? .35 : offscreen ? .65 : 1,stroke:"#336c72","stroke-width":2.6,"stroke-dasharray":"1 6","stroke-linecap":"round"});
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
    add(button,"circle",{class:"pin-target",r:22,fill:"transparent"});
    if(selected){
      const d="M0 -20L6 -8L20 -6L10 4L12 18L0 12L-12 18L-10 4L-20 -6L-6 -8Z";
      add(button,"path",{d,fill:"white",stroke:"white","stroke-width":6,"stroke-linejoin":"round"});
      add(button,"path",{class:"active-site",d,fill:"#ffc447",stroke:"#16384a","stroke-width":2,"stroke-linejoin":"round"});
    }else{
      add(button,"circle",{r:14,fill:"#12645e",stroke:"white","stroke-width":3});
    }
    add(button,"text",{class:"pin-number","text-anchor":"middle",y:selected?5.5:5,
      fill:selected?"#102b3f":"white","font-weight":800,"font-size":number>9?12:14,
      style:"font-family:system-ui,sans-serif;font-style:normal"},number);
    function choose(){
      const focused=document.activeElement===button;
      const ordered=members.slice().sort((a,b)=>a.number-b.number);
      const next=ordered[(ordered.indexOf(pin)+(selected?1:0))%ordered.length];
      open(next.index);
      if(focused)layer.querySelector(".route-pin.selected")?.focus({preventScroll:true});
    }
    button.onclick=choose;
    button.onkeydown=e=>{
      if(e.key==="Enter"||e.key===" "){e.preventDefault();choose();}
    };
  }
  return travel;
}
