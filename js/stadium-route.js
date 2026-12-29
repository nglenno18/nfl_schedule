// Number each facility by first use. Home periods may overlap, and a
// later visit or name change keeps the original number.
export function stadiumRoute(stops,i,curated){
  const pins=[],legs=[],facilities=new Map();
  let previous,through=-Infinity;
  const ordered=stops.map((stop,index)=>({...stop,index})).sort((p,q)=>p.a-q.a);
  for(const {a,b,site,point,index} of ordered){
    if(!site||!Number.isFinite(point?.[0])||!Number.isFinite(point?.[1])){
      previous=null;
      through=-Infinity;
      continue;
    }
    if(a>through+1)previous=null;
    // Only curated home periods establish continuous overlapping tenures.
    through=curated?Math.max(through,b):b;
    const key=site.id??site.name;
    const known=facilities.get(key);
    const selected=index===i;
    if(known){
      if(selected)Object.assign(known,{point,site,index,selected});
      continue;
    }
    const pin={point,site,index,number:pins.length+1,selected};
    facilities.set(key,pin);
    pins.push(pin);
    if(previous)legs.push([previous,pin]);
    previous=pin;
  }
  return {pins,legs};
}

// Merge overlapping touch targets at the current scale. Always anchor a
// group at a real facility, preferring the selected one over a centroid.
export function routeGroups(pins,left,top,scale){
  const groups=[];
  for(const pin of [...pins].sort((a,b)=>Number(b.selected)-Number(a.selected))){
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

function cityLabels(plot,points,w,h){
  const used=new Set(),boxes=[];
  for(const {x,y,pin} of points){
    const city=pin.site.city?.split(",")[0];
    if(!city||used.has(city))continue;
    const label=add(plot,"text",{"text-anchor":"middle","font-size":13,"font-weight":700,
      fill:"#203e43",stroke:"#fffdf6","stroke-width":3.4,"paint-order":"stroke"},city);
    const half=label.getComputedTextLength()/2+4;
    for(const dy of (y<h/2?[-28,28]:[28,-28])){
      const b=y+dy;
      const a=Math.max((b<57?120:0)+half,Math.min(w-(b<141?48:0)-half,x));
      if(Math.abs(a-x)>22||b<10||b>h-30||a+half>w||
        boxes.some(([l,r,t])=>a-half<r&&a+half>l&&Math.abs(b-t)<19)||
        points.some(q=>Math.abs(q.x-a)<half+18&&Math.abs(q.y-b)<24))continue;
      boxes.push([a-half,a+half,b]);
      label.setAttribute("x",a);
      label.setAttribute("y",b+4);
      used.add(city);
      break;
    }
    if(!used.has(city))label.remove();
  }
}

export function drawStadiumRoute(layer,route,{left,top,scale,w,h,open}){
  const plot=add(layer,"g",{transform:"translate("+left+" "+top+") scale("+scale+")","pointer-events":"none"});
  const groups=routeGroups(route.pins,left,top,scale);
  const anchors=new Map(groups.flatMap(group=>group.members.map(pin=>[pin,group])));
  const drawn=new Set();
  for(const [from,to] of route.legs){
    const a=anchors.get(from),b=anchors.get(to);
    const key=[a.pin.number,b.pin.number].sort().join("-");
    if(a===b||drawn.has(key))continue;
    drawn.add(key);
    add(plot,"path",{class:"stadium-leg",d:`M${a.x} ${a.y}L${b.x} ${b.y}`,fill:"none",
      stroke:"#336c72","stroke-width":2.6,"stroke-dasharray":"1 6","stroke-linecap":"round"});
  }
  const visible=groups.filter(({x,y})=>x>=0&&x<=w&&y>=0&&y<=h);
  cityLabels(plot,visible,w,h);
  for(const {pin,x,y,members} of visible){
    const {number,selected,site}=pin;
    const label=[site.name,site.city,members.length>1?members.length+" nearby stadiums":null].filter(Boolean).join(" · ");
    const button=add(plot,"g",{transform:`translate(${x} ${y})`,role:"button",
      class:"route-pin"+(selected?" selected":""),"data-number":number,"pointer-events":"all",
      tabindex:0,"aria-pressed":selected,"aria-label":label});
    add(button,"title",{},label);
    add(button,"circle",{class:"pin-target",r:22,fill:"transparent"});
    if(selected){
      const d="M0 -15L4.5 -5L15 -4L7 3L9 14L0 9L-9 14L-7 3L-15 -4L-4.5 -5Z";
      add(button,"path",{d,fill:"white",stroke:"white","stroke-width":6,"stroke-linejoin":"round"});
      add(button,"path",{class:"active-site",d,fill:"#ffc447",stroke:"#16384a","stroke-width":2,"stroke-linejoin":"round"});
    }else{
      add(button,"circle",{r:9,fill:"#12645e",stroke:"white","stroke-width":3});
      add(button,"circle",{r:3,fill:"white"});
    }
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
}
