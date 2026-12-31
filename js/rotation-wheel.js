// The two conference tracks have different clockwise orders. The season's
// division opponents determine their relative angle. Ring size never sets host.
const nfc = ["NFC-N", "NFC-E", "NFC-S", "NFC-W"];
const afc = ["AFC-E", "AFC-S", "AFC-N", "AFC-W"];
const mod = (x, n) => ((x % n) + n) % n;
const nearest = angle => mod(angle + 180, 360) - 180;

export function wheelAngle(model, mode) {
  if (!model || mode === "same") return null;
  const offset = afc.indexOf(model.byDivision.get(nfc[0])?.[mode]);
  if (offset < 0 || !nfc.every((id, i) =>
    model.byDivision.get(id)?.[mode] === afc[(i + offset) % 4])) return null;
  return -90 * offset;
}

// Clockwise lettering, checked against every division in the schedule
// archive. These are physical orders, not rules for assigning opponents.
// Always put the loaded season's two full divisions under the pointers.
const inside = { N:"ESW", E:"NWS", S:"WNE", W:"SEN" };
const outside = {
  AFC: { N:"SWEN", E:"NEWS", S:"ESNW", W:"WNSE" },
  NFC: { N:"EWSN", E:"SENW", S:"NSWE", W:"WNES" }
};

function atTop(ids, first) {
  const i = ids.indexOf(first);
  return i < 0 ? null : [...ids.slice(i), ...ids.slice(0,i)];
}

export function linkedRings(model, picked) {
  if (!picked) {
    const angle = wheelAngle(model,"cross");
    if (angle == null) return null;
    return { inner:nfc, outer:atTop(afc,afc[-angle/90]) };
  }
  const [conference,dir] = picked.split("-");
  const pairing = model?.byDivision.get(picked);
  if (!pairing || !outside[conference]?.[dir]) return null;
  const opposite = conference === "AFC" ? "NFC" : "AFC";
  const inner = atTop([...inside[dir]].map(c=>conference+"-"+c),pairing.all);
  const outer = atTop([...outside[conference][dir]].map(c=>opposite+"-"+c),pairing.cross);
  return inner && outer ? {inner,outer} : null;
}

const point = (r,a) => {
  const radians = a * Math.PI / 180;
  return (190 + r * Math.sin(radians))+" "+(190 - r * Math.cos(radians));
};
const arc = (r,a,b) => `M ${point(r,a)} A ${r} ${r} 0 0 ${b > a ? 1 : 0} ${point(r,b)}`;
function svg(parent, tag, attrs={}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg",tag);
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  parent.append(node);
  return node;
}

let serial = 0;
function ring(art, league, side, ids, select) {
  const outer = side === "outer", size = 360/ids.length;
  const r = outer ? 178 : 139, s = r-36, a = size/2-.55;
  const shape = arc(r,-a,a)+" L "+point(s,a)+` A ${s} ${s} 0 0 0 ${point(s,-a)} Z`;
  const group = svg(art,"g",{class:"lr-track","data-ring":side,"data-league":ids[0].slice(0,3)});
  const defs = svg(group,"defs");
  const curves = [-1,1].map(dir=>{
    const id = "rotation-curve-"+ ++serial;
    svg(defs,"path",{id,d:arc(r-18+dir*5.45,dir*(a-1),-dir*(a-1))});
    return "#"+id;
  });
  const tiles = ids.map(id=>{
    const {name,conference} = league.divisionById.get(id);
    const tile = svg(group,"g",{class:"lr-tile","data-division":id});
    svg(tile,"path",{class:"lr-surface",d:shape,fill:"var(--"+conference.toLowerCase()+")"});
    const text = svg(tile,"text",{"text-anchor":"middle"});
    const label = svg(text,"textPath",{startOffset:"50%"});
    svg(label,"tspan").textContent = conference+" ";
    label.append(name.slice(4));
    if (select) {
      tile.setAttribute("role","button");
      tile.setAttribute("tabindex","0");
      tile.setAttribute("aria-label","Follow "+name);
      function follow() {
        select(id);
        // Following a division replaces the SVG tile that had focus.
        art.parentElement.querySelector(".lr-year button:not(:disabled)")?.focus({preventScroll:true});
      }
      tile.addEventListener("click",follow);
      tile.addEventListener("keydown",e=>{
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        follow();
      });
    }
    return {tile,label,text};
  });

  // Reverse the baseline when the lettering moves to the lower half.
  // Keep the flip between stops so a settled label is always fully visible.
  function paint(offset) {
    tiles.forEach(({tile,label,text},i)=>{
      const angle = (i-offset)*size, z = Math.abs(nearest(angle));
      const flip = size === 120 ? 70 : 132;
      tile.setAttribute("transform","rotate("+angle+" 190 190)");
      const curve = curves[z>flip ? 1 : 0];
      if (label.getAttribute("href") !== curve) label.setAttribute("href",curve);
      text.setAttribute("opacity",Math.min(1,Math.abs(z-flip)/10));
    });
  }
  return {ids,size,paint};
}

export function rotationWheel(league, selectDivision, changeYear) {
  const dial = document.createElement("div");
  dial.className = "lr-dial";
  const art = svg(dial,"svg",{class:"lr-art",viewBox:"0 0 380 380",role:"group"});
  let current, picked, inner, outer, drag, frame;
  let position = 0, target = 0;

  // Position is in seasons, shared by both rings. With no division followed,
  // NFC holds still and the AFC ring aligns all four season pairings.
  function paint(value) {
    position = value;
    inner.paint(picked ? value : 0);
    outer.paint(value);
  }
  function stop() {
    cancelAnimationFrame(frame);
    drag = null;
  }
  function turn() {
    stop();
    const from = position, delta = target-from;
    if (Math.abs(delta)<.001 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      paint(target);
      return;
    }
    const start = performance.now();
    function tick(now) {
      const t = Math.max(0, Math.min(1,(now-start)/620));
      paint(from+delta*t*t*(3-2*t));
      if (t<1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  function update(model, division) {
    division = division || "";
    const rings = linkedRings(model,division);
    art.style.display = rings ? "" : "none";
    if (!rings) { stop(); current = null; return; }
    const previous = current;
    current = model;
    if (previous && picked===division) {
      if (previous.year===model.year && (!picked || inner.ids[mod(target,3)]===rings.inner[0])
          && outer.ids[mod(target,4)]===rings.outer[0]) return;
      const delta = picked ? model.year-previous.year
        : nearest(90*(outer.ids.indexOf(rings.outer[0])-target))/90;
      // An unexpected assignment must still display the true schedule.
      if ((!picked || inner.ids[mod(target+delta,3)]===rings.inner[0])
          && outer.ids[mod(target+delta,4)]===rings.outer[0]) {
        target += delta;
        if (Math.abs(delta)>1 && picked) { stop(); paint(target); }
        else turn();
        return;
      }
    }
    stop();
    picked = division;
    target = 0;
    dial.dataset.picked = picked;
    art.classList.toggle("following",!!picked);
    art.setAttribute("aria-label",picked
      ? "Drag either ring to change season for "+league.divisionById.get(picked).name
      : "Select a division to follow");
    art.replaceChildren();
    svg(art,"circle",{cx:190,cy:190,r:98,stroke:"var(--line)",fill:"var(--pale)"});
    const select = picked ? null : selectDivision;
    outer = ring(art,league,"outer",rings.outer,select);
    inner = ring(art,league,"inner",rings.inner,select);
    if (picked) svg(art,"path",{class:"lr-pointers",fill:"var(--gold)","pointer-events":"none",
      d:"M178 2 H202 L190 18Z M182 97 H198 L190 106Z"});
    paint(0);
  }

  art.addEventListener("pointerdown",e=>{
    const track = e.target.closest(".lr-track");
    if (!track || !picked || drag || e.button!==0 || !e.isPrimary) return;
    stop();
    const box = art.getBoundingClientRect();
    const bearing = event=>Math.atan2(event.clientX-box.left-box.width/2,
      box.top+box.height/2-event.clientY)*180/Math.PI;
    const size = track.dataset.ring==="outer" ? outer.size : inner.size;
    art.setPointerCapture(e.pointerId);
    drag = {id:e.pointerId,bearing,last:bearing(e),start:position,delta:0,size};
  });
  art.addEventListener("pointermove",e=>{
    if (drag?.id!==e.pointerId) return;
    const angle = drag.bearing(e);
    drag.delta += nearest(drag.last-angle)/drag.size;
    drag.last = angle;
    paint(Math.max(target-1,Math.min(target+1,drag.start+drag.delta)));
  });
  async function release(e) {
    if (drag?.id!==e.pointerId) return;
    const {delta} = drag;
    drag = null;
    const year = current.year;
    if (e.type==="pointerup" && Math.abs(delta)>=.23) {
      await changeYear(year+Math.sign(delta));
    }
    // A cancelled gesture, a boundary or a failed season load snaps back.
    if (art.isConnected && !drag && current?.year===year) turn();
  }
  art.addEventListener("pointerup",release);
  art.addEventListener("pointercancel",release);
  art.addEventListener("lostpointercapture",release);
  return {dial,update,stop};
}
