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

const point = (radius, angle) => {
  const a = angle * Math.PI / 180;
  return [180 + radius * Math.sin(a), 180 - radius * Math.cos(a)];
};
const end = (r, a) => point(r, a).join(" ");
const arc = (r, a, b) => `M ${end(r,a)} A ${r} ${r} 0 0 ${b > a ? 1 : 0} ${end(r,b)}`;
function svg(parent, type, attrs) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", type);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  parent.append(node);
  return node;
}

// Native buttons retain focus and keyboard access. Clip each hit target to its
// own sector so the inner ring and the year controls stay independently usable.
let serial = 0;
function sector(track, division, index, outer, select) {
  const { id, name, conference } = division;
  const button = document.createElement("button");
  button.className = "lr-tile dv-" + id.at(-1);
  button.type = "button";
  button.dataset.division = id;
  button.style.transform = `rotate(${index * 90}deg)`;
  button.addEventListener("click", () => select(id));
  const a = 44.2, r = outer ? 176 : 141, inner = r - 32;
  const polygon = [];
  for (let i = 0; i <= 30; i++) polygon.push(point(outer ? 180 : 142, -a + 2*a*i/30));
  for (let i = 0; i <= 30; i++) polygon.push(point(outer ? 143 : 91, a - 2*a*i/30));
  button.style.clipPath = "polygon(" + polygon.map(([x,y]) => `${x/3.6}% ${y/3.6}%`).join(",") + ")";
  const art = svg(button, "svg", {viewBox:"0 0 360 360", "aria-hidden":true});
  svg(art, "path", {class:"lr-surface", d:arc(r,-a,a) + ` L ${end(inner,a)} A ${inner} ${inner} 0 0 0 ${end(inner,-a)} Z`});
  svg(art, "path", {class:"lr-swatch", d:arc(outer ? r-2 : inner+2,-a,a)});
  const path = svg(art, "path", {id:"rotation-label-" + ++serial, fill:"none"});
  const text = svg(art, "text", {"text-anchor":"middle"});
  const label = svg(text, "textPath", {href:"#"+path.getAttribute("id"), startOffset:"50%"});
  svg(label,"tspan",{}).textContent = conference + " ";
  label.append(name.slice(4));
  track.append(button);
  let reversed;
  function orient(angle) {
    const lower = mod(index * 90 + angle + 90, 360) > 180;
    if (lower === reversed) return;
    reversed = lower;
    path.setAttribute("d", lower ? arc(r-11, a,-a) : arc(r-21,-a,a));
  }
  return {button, id, name, orient};
}

export function rotationWheel(league, outside, select, changeYear) {
  const dial = document.createElement("div");
  dial.className = "lr-dial";
  dial.setAttribute("role","group");
  dial.setAttribute("aria-label", outside + " outside. Rotate to change season.");
  const tiles = [];
  let rotor;
  for (const ids of [nfc, afc]) {
    const track = document.createElement("div");
    const conf = ids === afc ? "AFC" : "NFC";
    const outer = conf === outside;
    track.className = "lr-track";
    track.dataset.league = conf;
    track.dataset.ring = outer ? "outer" : "inner";
    track.setAttribute("role","group");
    track.setAttribute("aria-label", conf + (outer ? " outer ring" : " inner ring"));
    if (ids === afc) rotor = track;
    ids.forEach((id, i) => tiles.push(sector(track, league.divisionById.get(id), i, outer, select)));
    dial.append(track);
  }

  let spin = 0, frame, drag, moved = false, current, mode, models;
  function paint(angle) {
    spin = angle;
    rotor.style.transform = `rotate(${angle}deg)`;
    for (const tile of tiles) tile.orient(tile.id.startsWith("AFC") ? angle : 0);
  }
  function stop() {
    if (frame != null) cancelAnimationFrame(frame);
    frame = null;
    drag = null;
  }
  function turn(angle, instant = false) {
    stop();
    const from = spin, delta = nearest(angle - spin);
    if (instant || Math.abs(delta) < 0.1 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      paint(from + delta);
      return;
    }
    const start = performance.now(), duration = Math.min(520, 160 + Math.abs(delta) * 3);
    function tick(now) {
      const progress = Math.max(0, Math.min(1, (now-start)/duration));
      paint(from + delta * (1 - (1-progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  function update(model, field, chosen, available) {
    const angle = wheelAngle(model, field);
    const instant = field !== mode;
    models = available;
    current = model;
    mode = field;
    dial.hidden = angle == null;
    if (dial.hidden) { stop(); return; }
    for (const {button, id, name} of tiles) {
      const other = current.byDivision.get(id)[mode];
      button.setAttribute("aria-pressed", chosen === id || chosen === other);
      button.setAttribute("aria-label", name + " vs " + league.divisionById.get(other).name);
    }
    if (!drag) turn(angle, instant);
  }

  dial.addEventListener("pointerdown", e => {
    if (drag || e.button !== 0 || !e.target.closest(".lr-tile")) return;
    stop();
    const rect = dial.getBoundingClientRect();
    const x = rect.left + rect.width/2, y = rect.top + rect.height/2;
    const bearing = event => Math.atan2(event.clientX-x, y-event.clientY) * 180/Math.PI;
    moved = false;
    drag = {id:e.pointerId, bearing, last:bearing(e), start:spin, delta:0};
  });
  dial.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.id) return;
    const angle = drag.bearing(e);
    drag.delta += nearest(angle - drag.last);
    drag.last = angle;
    if (!moved && Math.abs(drag.delta) < 3) return;
    if (!moved) dial.setPointerCapture(e.pointerId);
    moved = true;
    paint(drag.start + drag.delta);
  });
  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const {delta} = drag;
    drag = null;
    if (moved && e.type === "pointerup") {
      const matches = [...models.values()].filter(m => {
        const angle = wheelAngle(m, mode);
        return angle != null && Math.abs(nearest(angle - spin)) <= 45;
      });
      matches.sort((a,b) => Math.abs(a.year-current.year) - Math.abs(b.year-current.year)
        || Math.sign(delta) * (b.year-a.year));
      if (matches.length && matches[0].year !== current.year) {
        changeYear(matches[0].year);
        return;
      }
    }
    turn(wheelAngle(current,mode));
  }
  dial.addEventListener("pointerup", release);
  dial.addEventListener("pointercancel", release);
  dial.addEventListener("pointerleave", e => { if (!moved) release(e); });
  dial.addEventListener("click", e => {
    if (moved && e.detail && e.target.closest(".lr-tile")) e.stopPropagation();
  }, true);
  return {dial, update, stop};
}
