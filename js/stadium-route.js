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

// Lay out the numbers in screen pixels. Nearby facilities share a row
// ordered by first use, with a leader back to each actual location.
function placeNumbers(points,w,h){
  const clusters=[],placed=[];
  for(const p of points){
    p.visible=p.x>=0&&p.y>=0&&p.x<=w&&p.y<=h;
    p.cx=p.x;
    p.cy=p.y;
    if(!p.visible)continue;
    const near=clusters.find(([q])=>Math.hypot(p.x-q.x,p.y-q.y)<32);
    if(near)near.push(p);
    else clusters.push([p]);
  }
  // Allow a 44 px tap target clear of the year, zoom controls and key.
  const free=(x,y)=>x>=22&&x<=w-22&&y>=22&&y<=h-48&&
    (x>=142||y>=70)&&(x<=w-70||y>=154)&&
    placed.every(p=>Math.hypot(p.cx-x,p.cy-y)>=44)&&
    points.every(p=>Math.hypot(p.x-x,p.y-y)>=28);
  for(const cluster of clusters.sort((a,b)=>b.length-a.length)){
    const x=cluster.reduce((n,p)=>n+p.x,0)/cluster.length;
    const y=cluster.reduce((n,p)=>n+p.y,0)/cluster.length;
    const dy=(y<h/2?1:-1)*Math.min(43,h*.14);
    const columns=Math.min(5,Math.max(1,Math.floor((w-48)/44)));
    for(const [i,p] of cluster.entries()){
      const col=i%columns,row=Math.floor(i/columns);
      const half=(Math.min(columns,cluster.length-i+col)-1)*22;
      const cy=y+(row%2?-dy:dy);
      const cx=Math.max(22+half,Math.min(w-(cy<154?70:22)-half,x))+col*44-half;
      p.cx=cx;
      p.cy=cy;
      // When clusters compete for the same row, use the nearest free space.
      if(!free(cx,cy)){
        let best=Infinity;
        for(let b=22;b<=h-48;b+=8)for(let a=22;a<=w-22;a+=8){
          const d=(a-cx)**2+(b-cy)**2;
          if(d<best&&free(a,b)){
            best=d;
            p.cx=a;
            p.cy=b;
          }
        }
      }
      placed.push(p);
    }
  }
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
  for(const {x,y,cy,pin,visible} of points){
    const city=pin.site.city?.split(",")[0];
    if(!visible||!city||used.has(city))continue;
    const label=add(plot,"text",{"text-anchor":"middle","font-size":13,"font-weight":700,
      fill:"#203e43",stroke:"#fffdf6","stroke-width":3.4,"paint-order":"stroke"},city);
    const half=label.getComputedTextLength()/2+4;
    for(const dy of (cy>y?[-17,-24,17,24]:[17,24,-17,-24])){
      const b=y+dy;
      const a=Math.max((b<57?120:0)+half,Math.min(w-(b<141?48:0)-half,x));
      if(Math.abs(a-x)>22||b<10||b>h-36||a+half>w||
        boxes.some(([l,r,t])=>a-half<r&&a+half>l&&Math.abs(b-t)<19)||
        points.some(q=>(Math.abs(q.cx-a)<half+20&&Math.abs(q.cy-b)<29)||
          (Math.abs(q.x-a)<half+5&&Math.abs(q.y-b)<14)))continue;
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
  const points=route.pins.map(pin=>({pin,x:(pin.point[0]-left)/scale,y:(pin.point[1]-top)/scale}));
  placeNumbers(points,w,h);
  for(const {x,y,cx,cy,visible} of points)if(visible){
    add(plot,"line",{x1:x,y1:y,x2:cx,y2:cy,stroke:"#425f62","stroke-width":1,opacity:.6});
  }
  for(const [a,b] of route.legs){
    const {cx:x,cy:y}=points[a.number-1],{cx:u,cy:v}=points[b.number-1];
    const middle=(y+v)/2;
    const curve=Math.abs(y-v)>42?" C"+x+" "+middle+" "+u+" "+middle+" ":" L";
    add(plot,"path",{class:"stadium-leg",d:"M"+x+" "+y+curve+u+" "+v,fill:"none",
      stroke:"#305b61","stroke-width":2.3,"stroke-dasharray":"1 5","stroke-linecap":"round"});
  }
  // Draw the selected point last. Distinct sites may have the same coordinates.
  for(const {pin:{selected},x,y} of [...points].sort((a,b)=>a.pin.selected-b.pin.selected)){
    add(plot,"circle",{cx:x,cy:y,r:selected?5:3.5,fill:selected?"#c27917":"#204b51",
      stroke:"white","stroke-width":1.7,class:selected?"active-site":""});
  }
  cityLabels(plot,points,w,h);
  for(const {pin,cx,cy,visible} of points){
    const {number,selected,site}=pin;
    const button=add(plot,"g",{transform:"translate("+cx+" "+cy+")",role:"button",
      class:"route-pin"+(selected?" selected":""),"data-number":number,"pointer-events":"all",
      tabindex:visible?0:-1,"aria-pressed":selected,"aria-label":[number,site.name,site.city].filter(Boolean).join(" · ")});
    add(button,"circle",{r:22,fill:"transparent"});
    if(selected){
      const d="M0 -21L6 -7L21 -5L10 5L13 20L0 13L-13 20L-10 5L-21 -5L-6 -7Z";
      add(button,"path",{d,fill:"white",stroke:"white","stroke-width":5,"stroke-linejoin":"round"});
      add(button,"path",{d,fill:"#ffcd50",stroke:"#122f43","stroke-width":2,"stroke-linejoin":"round"});
    }else{
      add(button,"circle",{r:12,fill:"#164e54",stroke:"white","stroke-width":2,"pointer-events":"none"});
    }
    add(button,"text",{y:selected?6:4.5,"text-anchor":"middle","font-size":number>=10?12:selected?14:13,
      "font-weight":750,fill:selected?"#122f43":"white"},String(number));
    function choose(){
      const focused=document.activeElement===button;
      open(pin.index);
      if(focused)layer.querySelector('[data-number="'+number+'"]')?.focus({preventScroll:true});
    }
    button.onclick=choose;
    button.onkeydown=e=>{
      if(e.key==="Enter"||e.key===" "){
        e.preventDefault();
        choose();
      }
    };
  }
}
