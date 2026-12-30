// Pan offsets are in viewport pixels. The map converts them back into
// projected coordinates, so controls and markers keep their physical size.
export const zoomStep=1.25;
export function atlasControls(svg,draw,onFit,{minZoom,maxZoom,stepZoom,onInput}){
  const pointers=new Map();
  let x=0,y=0,value=1,frame;
  function refresh(){
    onInput();
    if(!frame)frame=requestAnimationFrame(()=>{frame=null;draw();});
  }
  function zoom(factor,dx=0,dy=0){
    const next=Math.max(minZoom(),Math.min(maxZoom(),value*factor));
    x=dx+(x-dx)*next/value;
    y=dy+(y-dy)*next/value;
    value=next;
    refresh();
  }
  function center(scale=value,offsetX=0,offsetY=0){
    cancelAnimationFrame(frame);
    frame=null;
    x=offsetX;y=offsetY;
    value=scale;
  }
  function fit(){center(1);onFit();refresh();}
  function gesture(){
    const [a,b]=pointers.values();
    if(!b)return {x:a.x,y:a.y,distance:0};
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.hypot(a.x-b.x,a.y-b.y)};
  }
  svg.addEventListener("pointerdown",e=>{
    if(e.button!==0||pointers.size>=2)return;
    // Preserve taps on a pin, while allowing a pinch to start on that same pin.
    const pin=e.target.closest(".route-pin,[data-site]");
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,pin});
    if(pointers.size===2){
      for(const id of pointers.keys())svg.setPointerCapture(id);
    }else if(!pin)svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener("pointermove",e=>{
    if(!pointers.has(e.pointerId))return;
    const start=gesture();
    if(!start.distance&&pointers.get(e.pointerId).pin){
      if(Math.hypot(e.clientX-start.x,e.clientY-start.y)<5)return;
      svg.setPointerCapture(e.pointerId);
    }
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const end=gesture();
    x+=end.x-start.x;y+=end.y-start.y;
    if(start.distance&&end.distance){
      const rect=svg.getBoundingClientRect();
      zoom(end.distance/start.distance,end.x-rect.left-rect.width/2,end.y-rect.top-rect.height/2);
    }else refresh();
  });
  function release(e){
    pointers.delete(e.pointerId);
  }
  for(const type of ["pointerup","pointercancel"])svg.addEventListener(type,release);
  svg.addEventListener("lostpointercapture",e=>{
    if(!svg.hasPointerCapture(e.pointerId))release(e);
  });
  // Trackpads send a pinch as a burst of Ctrl+wheel events. Ordinary wheels
  // scroll the page unless the visitor has focused the map.
  svg.addEventListener("wheel",e=>{
    if(!e.deltaY||(!e.ctrlKey&&document.activeElement!==svg))return;
    e.preventDefault();
    const rect=svg.getBoundingClientRect();
    const unit=e.deltaMode===1?16:e.deltaMode===2?rect.height:1;
    const delta=Math.max(-100,Math.min(100,e.deltaY*unit));
    zoom(Math.exp(-delta*(e.ctrlKey ? .005 : .002)),
      e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2);
  },{passive:false});
  svg.addEventListener("keydown",e=>{
    if(e.target!==svg||e.ctrlKey||e.metaKey||e.altKey)return;
    const pan={ArrowLeft:[32,0],ArrowRight:[-32,0],ArrowUp:[0,32],ArrowDown:[0,-32]}[e.key];
    if(pan){x+=pan[0];y+=pan[1];refresh();}
    else if(e.key==="+"||e.key==="=")stepZoom(zoomStep);
    else if(e.key==="-")stepZoom(1/zoomStep);
    else if(e.key==="Home")fit();
    else return;
    e.preventDefault();
  });
  return {zoom,center,fit,get view(){return {x,y,value};},destroy(){cancelAnimationFrame(frame);pointers.clear();}};
}
