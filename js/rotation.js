// The full schedule remains available under the wheel. Both views use the
// same regular-season games, with designated hosts rather than a year formula.
import {loadSeasonIndex, loadSeason} from "./data.js";
import {sessionStorage} from "./storage.js";
import {rotationModel, pairings, rotationHistory, laterPairings, KINDS, directed} from "./rotation-model.js";
import {el, chip, interconference, sameConference} from "./rotation-details.js";
import {rotationWheel, wheelAngle} from "./rotation-wheel.js";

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

let open, request = 0, lastOutside;
function outsideConference() {
  const key = "nfl-schedule:rotation-outer";
  try { lastOutside ??= sessionStorage.getItem(key); } catch { /* tab storage disabled */ }
  lastOutside = lastOutside === "AFC" ? "NFC" : "AFC";
  try { sessionStorage.setItem(key, lastOutside); } catch { /* use memory for this page */ }
  return lastOutside;
}

function control(cls, text, name) {
  const button = el("button",cls,text);
  button.setAttribute("aria-label",name);
  return button;
}

function options(select, league, same, value) {
  const divisions = el("optgroup");
  divisions.label = "Divisions";
  const groups = [];
  for (const d of league.divisions) {
    divisions.append(new Option(d.name,d.id));
    if (same) {
      const group = el("optgroup");
      group.label = d.name;
      for (const code of d.teams) group.append(new Option(league.teamById.get(code).name,code));
      groups.push(group);
    }
  }
  select.replaceChildren(new Option(same ? "All teams" : "All divisions",""),divisions,...groups);
  select.setAttribute("aria-label",same ? "Follow a division or team" : "Follow a division");
  select.value = value;
}

export async function openRotation(league, year, mine, {focusStandings=false}={}) {
  const ticket = ++request;
  open?.close();
  const index = await loadSeasonIndex();
  if (ticket !== request) return;
  const years = index.map(e=>e.season);
  const first = years[0], last = years.at(-1);
  let position = Math.max(0, years.indexOf(year)), base = Math.min(years[position],last-5);
  const previous = control("rot-step","‹","Previous season"), next = control("rot-step","›","Next season");
  const yearText = el("strong","rot-year"), stepper = el("div","lr-year",previous,yearText,next);
  const status = el("span","rot-status lr-key"), summary = el("small");
  const again = el("button","sr-next"), center = el("div","lr-center",status,stepper,summary,again);
  const inline = el("div","ha-inline");
  const close = control("rot-close","×","Close");
  close.autofocus = true; // Leave native arrow navigation to an intentionally focused picker.
  const picker = el("select");
  const top = el("div","rot-top",el("span","rot-ic big","⟳"),el("b","","Division Rotation"),picker,close);
  const nav = el("div","lr-nav"), view = el("div","lr-about");
  nav.setAttribute("role","group");
  nav.setAttribute("aria-label","Matchup type");
  view.setAttribute("aria-live","polite");
  const modes = {cross:"AFC vs NFC",same:"Same conference",extra:"17th game"};
  const tabs = {};
  const models = new Map(), seasons = new Map();
  let history = null, model = null, sequence = 0;
  // Only the wheels inherit the schedule filter. An explicit choice in this
  // dialog, including "" for All teams, takes precedence across tabs.
  const scheduleDivision = league.divisionById.has(mine) ? mine : "";
  let chosenDivision = null;
  let team = "", mode = focusStandings ? "same" : "extra", expanded = null;
  function selectedDivision() {
    return chosenDivision ?? (mode === "same" ? "" : scheduleDivision);
  }
  const wheel = rotationWheel(league,focusStandings ? "AFC" : outsideConference(),id=>follow(id===selectedDivision() ? "" : id),changeYear);
  wheel.dial.append(center);
  const archive = el("details","rot-years",el("summary","","All matchups and return years"));
  const loading = el("p","rot-loading","Loading season…");
  loading.setAttribute("role","status");
  const missing = el("div","rot-missing");
  missing.setAttribute("role","status");
  missing.hidden = true;
  const scroll = el("div","rot-scroll",nav,missing,wheel.dial,inline,view,archive);
  scroll.hidden = picker.disabled = true;
  const dlg = el("dialog","rot-dialog rotation",top,loading,scroll);
  dlg.setAttribute("aria-label","Division rotation");
  dlg.setAttribute("aria-busy","true");
  for (const [key,label] of Object.entries(modes)) {
    const b = tabs[key] = el("button","",label);
    b.dataset.mode = key;
    b.addEventListener("click",()=> {
      if (key === mode || !model) return;
      mode = key;
      if (mode === "same") base = Math.min(model.year,last-5);
      resetExpansion();
      render();
    });
    nav.append(b);
  }

  function resetExpansion() {
    const picked = selectedDivision();
    expanded = picked && !team ? {id:picked,other:null} : null;
  }
  function follow(value) {
    team = league.teamById.has(value) ? value : "";
    chosenDivision = team ? league.teamById.get(team).division : value;
    resetExpansion();
    render();
  }
  function expand(item) { expanded = item; render(); }
  function showPair(kind,x,y) {
    chosenDivision = selectedDivision() === y ? y : x;
    mode = kind === "interconference_17th" ? "extra" : kind === "interconference_rotation" ? "cross" : "same";
    team = "";
    expanded = {id:chosenDivision, other:chosenDivision === y ? x : y};
    archive.open = false;
    render();
    scroll.scrollTop = 0;
    tabs[mode].focus({preventScroll:true});
  }
  function updateReturn() {
    const angle = wheelAngle(model,mode);
    const repeats = [...models.values()].filter(s=>s.year!==model.year && wheelAngle(s,mode)===angle)
      .sort((a,b)=>a.year-b.year);
    const target = repeats.find(s=>s.year>model.year) ?? repeats.at(-1);
    again.hidden = !target;
    if (target) {
      const prefix = !missing.hidden ? "View " : target.year > model.year ? "Next " : "Previous ";
      again.textContent = prefix + target.year;
      again.onclick = ()=>changeYear(target.year);
    }
  }
  function render() {
    const restore = document.activeElement?.dataset?.focus;
    const m = model;
    const hasExtra = wheelAngle(m,"extra") != null;
    if (mode === "extra" && !hasExtra) mode = "cross";
    const same = mode === "same";
    const picked = selectedDivision();
    const value = same && team ? team : picked;
    if (picker.dataset.options !== m.year + mode) {
      options(picker,m.league,same,value);
      picker.dataset.options = m.year + mode;
    } else picker.value = value;
    dlg.dataset.view = mode;
    tabs.extra.disabled = !hasExtra;
    tabs.extra.title = hasExtra ? "" : "No 17th game this season";
    for (const [k,b] of Object.entries(tabs)) b.setAttribute("aria-pressed", k === mode);
    yearText.textContent = m.year;
    status.textContent = m.status === "projected" ? "Projected" : m.status === "final" ? "Played" : "Season";
    inline.hidden = !same;
    if (same && stepper.parentElement !== inline) inline.append(stepper,status);
    if (!same && stepper.parentElement !== center) center.replaceChildren(status,stepper,summary,again);
    wheel.update(m,mode,picked,models);
    view.replaceChildren();
    const state = {model:m, models, mode, picked, team, base, expanded, changeYear, follow, expand};
    if (same) sameConference(view,state);
    else if (wheel.dial.hidden) view.append(el("p","","Division pairings unavailable for this season."));
    else {
      const host = m.league.divisions.find(d=>m.byDivision.get(d.id).extraSite==="home");
      summary.textContent = mode === "cross" ? "2 home · 2 away" : host.conference + " hosts";
      updateReturn();
      interconference(view,state);
    }
    archive.querySelector(".rot-body")?.remove();
    archive.append(seasonBody(m.league,seasons.get(m.year),picked,history,showPair));
    if (restore) {
      const control = [...view.querySelectorAll("[data-focus]")].find(b=>b.dataset.focus===restore);
      (control ?? tabs[mode]).focus({preventScroll:!restore.startsWith("season-")});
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

  // Display the requested year first. Load return years independently, so a
  // missing archive cannot block the current schedule or undo a rapid step.
  async function show(n) {
    position = Math.max(0,Math.min(index.length-1,n));
    const entry = index[position], token = ++sequence;
    previous.disabled = position === 0;
    next.disabled = position === index.length-1;
    let season;
    try {
      season = await loadSeason(entry);
    } catch (err) {
      if (!dlg.open || token !== sequence) return;
      if (!model) { dlg.close(); throw err; }
      position = years.indexOf(model.year);
      previous.disabled = position === 0;
      next.disabled = position === index.length-1;
      missing.hidden = false;
      missing.textContent = "Unable to load "+entry.season+". Choose another season or retry.";
      return;
    }
    if (!dlg.open || token !== sequence) return;
    if (!seasons.has(entry.season)) {
      seasons.set(entry.season,season);
      if (history) rebuildHistory();
    }
    model = models.get(entry.season) ?? read(season);
    base = Math.max(first,Math.min(model.year,Math.max(base,model.year-5)));
    render();
    picker.disabled = scroll.hidden = false;
    loading.remove();
    dlg.setAttribute("aria-busy","false");
  }
  function changeYear(y) {
    const n = years.indexOf(y);
    if (n >= 0) show(n);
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
  resetExpansion();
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
