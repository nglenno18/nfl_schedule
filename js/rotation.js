// The full schedule remains available under the wheel. Both views use the
// same regular-season games, with designated hosts rather than a year formula.
import {loadSeasonIndex, loadSeason} from "./data.js";
import {rotationModel, pairings, rotationHistory, laterPairings, KINDS, directed} from "./rotation-model.js";
import {el, chip, rotationDetails} from "./rotation-details.js";
import {rotationWheel} from "./rotation-wheel.js";

export {pairings, rotationHistory, laterPairings, chip};

export function seasonBody(league, season, mine, history = null, select = null) {
  const body = el("div", "rot-body");
  const p = pairings(league, season);
  if (!KINDS.some(([k]) => p[k].length)) {
    body.append(el("p", "muted", "No pairings for this season yet."));
    return body;
  }
  body.append(el("p", "rot-rivals muted", el("b", null, "Division rivals · 6 games"), " — Home and away against each rival."));
  const lastYear = history?.years.at(-1);
  const futureNote = !history ? "Loading later pairing years…"
    : lastYear > season.season
      ? `Later pairings through ${lastYear} · Future seasons are projected.`
      : "No later season is available in the loaded schedule.";
  body.append(el("p", "rot-future-note muted", futureNote));
  for (const [kind, title, note] of KINDS) {
    if (!p[kind].length) continue;
    const host = kind === "interconference_17th" ? p[kind][0].y.conference : null;
    const list = el("div", "pr-list");
    for (const { x, y } of p[kind]) {
      const link = el(select ? "button" : "div", "pr-pair", chip(x), el("span", "pr-v", directed(kind) ? "at" : "and"), chip(y));
      const row = el("div", `pr${x.id === mine || y.id === mine ? " me" : ""}`, link);
      if (select) {
        link.setAttribute("aria-label", `Show ${x.name} vs ${y.name} teams for ${title}`);
        link.addEventListener("click", () => select(kind,x.id,y.id));
      }
      if (history && lastYear > season.season) {
        const later = laterPairings(history, kind, x, y, season.season);
        if (!later.length) row.append(el("div", "pr-next muted", "No later pairing in loaded seasons"));
        else if (directed(kind)) {
          // Group years by host instead of repeating the same division name.
          const hosts = new Map();
          for (const { year, host } of later) {
            const years = hosts.get(host.name) ?? [];
            years.push(year);
            hosts.set(host.name, years);
          }
          row.append(el("div", "pr-next muted", ...[...hosts].map(([name, years]) =>
            el("div", null, el("b", null, `${name} hosts: `), years.join(", ")))));
        } else row.append(el("div", "pr-next muted", el("b", null, "Next: "), later.map(r => r.year).join(", ")));
      }
      list.append(row);
    }
    const description = kind === "conference_standings" ? "muted rot-standings-description" : "muted";
    body.append(el("div", "pr-group", el("h4", null, title), el("p", description, host ? `${note} The ${host} hosts in ${season.season}.` : note), list));
  }
  return body;
}

let open, request = 0;

function control(cls, text, name) {
  const button = el("button",cls,text);
  button.setAttribute("aria-label",name);
  return button;
}

export async function openRotation(league, year, mine, {focusStandings=false}={}) {
  const ticket = ++request;
  open?.close();
  const index = await loadSeasonIndex();
  if (ticket !== request) return;
  const years = index.map(e=>e.season);
  const first = years[0], last = years.at(-1);
  let position = Math.max(0,years.indexOf(year)), base = Math.min(years[position],last-5);
  const previous = control("rot-step","‹","Previous season"), next = control("rot-step","›","Next season");
  const yearText = el("strong","rot-year"), stepper = el("div","lr-year",previous,yearText,next);
  yearText.setAttribute("aria-live","polite");
  const key = el("b","lr-key"), status = el("small","rot-status");
  const center = el("div","lr-center",key,stepper,status);
  const close = control("rot-close","×","Close");
  close.autofocus = true;
  const picker = el("select");
  picker.setAttribute("aria-label","Follow a division");
  picker.append(new Option("All divisions",""));
  for (const conf of league.conferences) {
    const group = el("optgroup");
    group.label = conf.id;
    for (const d of league.divisions) if (d.conference===conf.id) group.append(new Option(d.name,d.id));
    picker.append(group);
  }
  const top = el("div","rot-top",el("b","","Division rotation"),picker,close);
  const view = el("div","lr-about"), guide = el("p","lr-guide");
  const models = new Map(), seasons = new Map();
  let history = null, model = null, sequence = 0;
  // A fresh opening reads Your Teams. The isolated tour stays league-wide.
  // Manual choices, including clearing the picker, live only in this dialog.
  let picked = !focusStandings && league.divisionById.has(mine) ? mine : "";
  let expanded = null;
  const wheel = rotationWheel(league,follow,changeYear);
  wheel.dial.append(center);
  const archive = el("details","rot-years",el("summary","","All matchups and return years"));
  const loading = el("p","rot-loading","Loading season…");
  loading.setAttribute("role","status");
  const missing = el("div","rot-missing");
  missing.setAttribute("role","status");
  missing.hidden = true;
  const scroll = el("div","rot-scroll",missing,wheel.dial,guide,view,archive);
  scroll.hidden = picker.disabled = true;
  const dlg = el("dialog","rot-dialog rotation",top,loading,scroll);
  dlg.setAttribute("aria-label","Division rotation");
  dlg.setAttribute("aria-busy","true");

  function follow(id) {
    picked = id;
    expanded = null;
    archive.open = false;
    render();
    scroll.scrollTop = 0;
  }
  function expand(other) {
    expanded = other;
    render();
    if (expanded) view.querySelector(".tm-block")?.scrollIntoView({block:"nearest"});
  }
  function showPair(kind,x,y) {
    picked = picked===y ? y : x;
    expanded = picked===y ? x : y;
    archive.open = false;
    render();
    const active = view.querySelector('[aria-expanded="true"]');
    if (active) active.focus();
  }
  function render() {
    const restore = document.activeElement?.dataset?.focus;
    const m = model;
    picker.value = picked;
    const d = m.league.divisionById.get(picked);
    key.textContent = d?.name ?? "AFC vs NFC";
    key.dataset.conf = d?.conference ?? "";
    yearText.textContent = m.year;
    status.textContent = m.status === "projected" ? "Projected" : m.status === "final" ? "Played" : "Season";
    wheel.update(m,picked);
    guide.textContent = picked ? "Top pair · Four games each, two home and two away" : "Tap a division to follow both rotations.";
    view.replaceChildren();
    rotationDetails(view,{model:m,models,picked,base,expanded,changeYear,expand,incomplete:!missing.hidden});
    archive.querySelector(".rot-body")?.remove();
    archive.append(seasonBody(m.league,seasons.get(m.year),picked,history,showPair));
    if (restore) {
      const control = [...view.querySelectorAll("[data-focus]")].find(b=>b.dataset.focus===restore);
      (control ?? close).focus({preventScroll:true});
    }
  }

  function read(season) {
    const m = rotationModel(league,season,seasons.get(season.season-1));
    m.status = season.status;
    m.cancelled = season.cancelled;
    models.set(m.year,m);
    return m;
  }
  // A successful retry changes both the latest return years and possibly
  // the next season's prior-place evidence. Refresh both from one snapshot.
  function rebuildHistory() {
    const gaps = years.filter(year=>!seasons.has(year));
    missing.hidden = gaps.length === 0;
    missing.textContent = gaps.length ? "Incomplete schedule · Missing " + gaps.join(", ") : "";
    for (const season of seasons.values()) read(season);
    history = rotationHistory(league,[...seasons.values()]);
  }

  function setPosition(n) {
    const focused = document.activeElement;
    position = Math.max(0,Math.min(index.length-1,n));
    previous.disabled = position === 0;
    next.disabled = position === index.length-1;
    if (focused === previous && previous.disabled) next.focus({preventScroll:true});
    if (focused === next && next.disabled) previous.focus({preventScroll:true});
  }

  // Display the requested year first. Load return years independently, so a
  // missing archive cannot block the current schedule or undo a rapid step.
  async function show(n) {
    setPosition(n);
    const entry = index[position], token = ++sequence;
    let season;
    try {
      season = await loadSeason(entry);
    } catch (err) {
      if (!dlg.open || token !== sequence) return;
      if (!model) { dlg.close(); throw err; }
      setPosition(years.indexOf(model.year));
      missing.hidden = false;
      missing.textContent = "Unable to load "+entry.season+". Choose another season or retry.";
      return;
    }
    if (!dlg.open || token !== sequence) return;
    if (!seasons.has(entry.season)) {
      seasons.set(entry.season,season);
      if (history) rebuildHistory();
    }
    const nextModel = models.get(entry.season) ?? read(season);
    // Preserve the six-season same-conference comparison. Cross-conference
    // details only apply while the same opponent occupies the same slot.
    if (model && expanded && expanded.slice(0,3)!==picked.slice(0,3)) {
      const role = model.byDivision.get(picked).cross===expanded ? "cross" : "extra";
      if (nextModel.byDivision.get(picked)[role]!==expanded) expanded = null;
    }
    model = nextModel;
    const comparing = expanded && expanded.slice(0,3)===picked.slice(0,3);
    base = comparing ? Math.max(first,Math.min(model.year,Math.max(base,model.year-5))) : Math.min(model.year,last-5);
    render();
    picker.disabled = scroll.hidden = false;
    loading.remove();
    dlg.setAttribute("aria-busy","false");
  }
  function changeYear(y) {
    const n = years.indexOf(y);
    return n < 0 ? false : show(n);
  }
  picker.addEventListener("change",()=>follow(picker.value));
  previous.addEventListener("click",()=>show(position-1));
  next.addEventListener("click",()=>show(position+1));
  close.addEventListener("click",()=>dlg.close());
  dlg.addEventListener("click",e=>{ if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("keydown",e=>{
    if (!model || e.target === picker || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const forward = e.key === "ArrowRight";
      if (archive.contains(e.target)) {
        scroll.scrollTop = 0;
        (forward ? next : previous).focus({preventScroll:true});
      }
      show(position + (forward ? 1 : -1));
    }
  });
  let touch;
  dlg.addEventListener("touchstart",e=>{
    touch = model && e.touches.length === 1 && !wheel.dial.contains(e.target) ? e.touches[0] : null;
  },{passive:true});
  dlg.addEventListener("touchend",e=>{
    if (!touch) return;
    const dx = e.changedTouches[0].clientX-touch.clientX, dy = e.changedTouches[0].clientY-touch.clientY;
    touch = null;
    if (Math.abs(dx)>50 && Math.abs(dx)>1.5*Math.abs(dy)) show(position + (dx<0 ? 1 : -1));
  });
  dlg.addEventListener("close",()=>{
    wheel.stop();
    dlg.remove();
    if (open === dlg) open = null;
  });
  document.body.append(dlg);
  open = dlg;
  dlg.showModal();
  await show(position);
  if (!dlg.open) return;
  Promise.allSettled(index.map(loadSeason)).then(results=>{
    if (!dlg.open) return;
    for (const r of results) if (r.status === "fulfilled") seasons.set(r.value.season,r.value);
    rebuildHistory();
    model = models.get(model.year);
    render();
  });
}
