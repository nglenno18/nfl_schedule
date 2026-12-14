// Page logic: filters, state and URL. Rendering lives in view.js.
//
// State is { years: [season, ...], teams: Set of team ids (empty = all), explain, mode }.
// years is a run of consecutive seasons: one, or several stacked one after
// another so the view scrolls through the years to come.

import { loadLeague, loadSeasonIndex, loadSeason, loadGames, teamsFor, gamesInView, isDecided, loadMap } from "./data.js";
import { renderSchedule } from "./view.js";
import { stadiumRows, stadiumOf, loadBeen } from "./stadiums.js";

const $ = (sel) => document.querySelector(sel);
const STORE = "nfl-schedule:view";

let league, seasonIndex;
let state = { years: [], teams: new Set(), explain: false, mode: "timeline" };
let renderToken = 0;

// ---- state <-> URL -----------------------------------------------------------

function toHash(s) {
  const p = new URLSearchParams();
  // "all" rather than a range, so a saved link keeps covering every season as new ones are added.
  p.set("season", isAllYears(s.years) && s.years.length > 1 ? "all" : s.years.length > 1 ? `${s.years[0]}-${s.years.at(-1)}` : String(s.years[0]));
  if (s.teams.size) p.set("teams", compress(s.teams).join(","));
  if (s.mode === "list") p.set("view", "list");
  if (s.explain) p.set("why", "1");
  return `#${p}`.replace(/%2C/g, ",");
}

function fromHash(hash) {
  const p = new URLSearchParams(hash.replace(/^#/, ""));
  const s = {};
  if (p.get("season") === "all") s.years = seasonIndex.map((e) => e.season);
  else if (p.has("season")) {
    // "2026" or a range "2026-2030" (a multi-year view, seasons stacked in order).
    const [a, b = a] = p.get("season").split("-").map(Number);
    if (a && b >= a) s.years = Array.from({ length: b - a + 1 }, (_, i) => a + i);
  }
  // teams= takes any mix of conference, division and team ids. The older
  // team= / division= / conference= links still work.
  const tokens = ["teams", "team", "division", "conference"].flatMap((k) => (p.get(k) ?? "").split(",")).filter(Boolean);
  s.teams = new Set(tokens.flatMap(expand));
  if (p.has("view")) s.mode = p.get("view");
  if (p.has("why")) s.explain = p.get("why") === "1";
  return s;
}

/** Team ids for one token: a conference, division or team id. */
function expand(token) {
  if (league.conferences.some((c) => c.id === token)) return [...teamsFor(league, { kind: "conference", id: token })];
  if (league.divisionById.has(token)) return [...league.divisionById.get(token).teams];
  if (league.teamById.has(token)) return [token];
  return [];
}

/** The shortest list of ids for a set of teams: whole conferences, then whole divisions, then teams. */
function compress(teams) {
  const left = new Set(teams);
  const out = [];
  for (const c of league.conferences) {
    const ids = [...teamsFor(league, { kind: "conference", id: c.id })];
    if (ids.every((id) => left.has(id))) { out.push(c.id); ids.forEach((id) => left.delete(id)); }
  }
  for (const d of league.divisions) {
    if (d.teams.every((id) => left.has(id))) { out.push(d.id); d.teams.forEach((id) => left.delete(id)); }
  }
  for (const d of league.divisions) for (const id of d.teams) if (left.has(id)) out.push(id);
  return out;
}

/** Drop anything the data does not know about, and fill in defaults. */
function sanitize(s) {
  const known = new Set(seasonIndex.map((e) => e.season));
  let years = (s.years ?? []).filter((y) => known.has(y));
  if (!years.length) years = [defaultYear()];
  let teams = new Set([...(s.teams ?? [])].filter((id) => league.teamById.has(id)));
  if (teams.size === league.teams.length) teams = new Set(); // everything = all
  return { years, teams, explain: !!s.explain, mode: s.mode === "list" ? "list" : "timeline" };
}

/** The season under way, else the latest one with real games, else the first. */
function defaultYear() {
  const live = seasonIndex.find((e) => e.status === "in_progress" || e.status === "announced");
  const real = seasonIndex.filter((e) => e.status !== "projected").at(-1);
  return (live ?? real ?? seasonIndex[0]).season;
}

// ---- season select ---------------------------------------------------------


function buildSeasonSelect() {
  const sel = $("#season");
  for (const e of seasonIndex) sel.append(new Option(String(e.season), e.season));
}

/** "To" lists the start season and every later one; nothing else depends on it. */
function fillThrough() {
  const sel = $("#through");
  const from = state.years[0];
  sel.replaceChildren();
  for (const e of seasonIndex) if (e.season >= from) sel.append(new Option(String(e.season), e.season));
  sel.value = String(state.years.at(-1));
  $("#all-years").classList.toggle("on", isAllYears(state.years));
}

const isAllYears = (years) => years.length === seasonIndex.length;

// ---- team picker -----------------------------------------------------------
// One panel with search, quick picks (All, AFC, NFC), and every division with
// its four teams. Tapping a division or conference toggles all its teams;
// tapping a team toggles just that team. Selections combine freely.

function btn(cls, text, data) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.textContent = text;
  Object.assign(b.dataset, data);
  return b;
}

function buildPicker() {
  const root = $("#picker-divs");
  for (const conf of league.conferences) {
    for (const d of league.divisions.filter((x) => x.conference === conf.id)) {
      const row = document.createElement("div");
      row.className = "pdiv";
      row.append(btn("pchip div", d.name, { pick: d.id }));
      const teams = document.createElement("div");
      teams.className = "pteams";
      for (const id of d.teams) {
        const t = league.teamById.get(id);
        const b = btn("pchip team", t.name, { pick: id, search: `${t.id} ${t.location} ${t.name}`.toLowerCase() });
        b.prepend(Object.assign(document.createElement("b"), { textContent: `${id} ` }));
        teams.append(b);
      }
      row.append(teams);
      root.append(row);
    }
  }

  $("#picker").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pick]");
    if (!b) return;
    apply({ ...state, teams: toggle(state.teams, b.dataset.pick) }).catch(showError);
  });
  $("#picker-open").addEventListener("click", () => setPickerOpen($("#picker").hidden));
  $("#picker-done").addEventListener("click", () => setPickerOpen(false));
  $("#team-search").addEventListener("input", filterPicker);
  $("#team-search").addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const hits = [...document.querySelectorAll(".pchip.team:not([hidden])")];
    if (hits.length === 1) { hits[0].click(); e.target.value = ""; filterPicker(); }
  });
  $("#chosen").addEventListener("click", (e) => {
    const b = e.target.closest("[data-remove]");
    if (!b) return;
    if (b.dataset.remove === "__all") return apply({ ...state, teams: new Set() }).catch(showError);
    const drop = new Set(expand(b.dataset.remove));
    apply({ ...state, teams: new Set([...state.teams].filter((id) => !drop.has(id))) }).catch(showError);
  });
}

function setPickerOpen(open) {
  $("#picker").hidden = !open;
  $("#picker-open").setAttribute("aria-expanded", String(open));
  if (open && matchMedia("(min-width: 700px)").matches) $("#team-search").focus();
}

function filterPicker() {
  const q = $("#team-search").value.trim().toLowerCase();
  for (const row of document.querySelectorAll(".pdiv")) {
    let any = false;
    const divHit = q && row.querySelector(".div").textContent.toLowerCase().includes(q);
    for (const b of row.querySelectorAll(".pchip.team")) {
      b.hidden = !!q && !divHit && !b.dataset.search.includes(q);
      any ||= !b.hidden;
    }
    row.hidden = !any;
  }
}

/** Toggle a conference, division or team in the selection. */
function toggle(current, token) {
  if (token === "all") return new Set();
  const ids = expand(token);
  const next = new Set(current);
  const allOn = current.size > 0 && ids.every((id) => current.has(id));
  if (allOn) ids.forEach((id) => next.delete(id));
  else ids.forEach((id) => next.add(id));
  return next;
}

function label(token) {
  if (league.divisionById.has(token)) return league.divisionById.get(token).name;
  if (league.teamById.has(token)) return league.teamById.get(token).name;
  return token;
}

function syncControls() {
  $("#season").value = String(state.years[0]);
  fillThrough();
  $(`input[name=mode][value=${state.mode}]`).checked = true;
  $("#explain").checked = state.explain;

  const tokens = compress(state.teams);
  $("#picker-summary").textContent = !tokens.length ? "All teams"
    : tokens.length <= 3 ? tokens.map(label).join(", ")
    : `${state.teams.size} teams`;

  // Removable chips for what is selected.
  const chosen = $("#chosen");
  chosen.replaceChildren();
  for (const t of tokens) {
    const b = btn("pchip on removable", label(t), { remove: t });
    b.setAttribute("aria-label", `Remove ${label(t)}`);
    chosen.append(b);
  }
  // One tap back to every team.
  if (tokens.length) chosen.append(btn("pchip ghost", "All teams", { remove: "__all" }));
  chosen.hidden = !tokens.length;

  // Selected state in the picker.
  for (const b of document.querySelectorAll("#picker [data-pick]")) {
    const p = b.dataset.pick;
    const on = p === "all" ? state.teams.size === 0 : state.teams.size > 0 && expand(p).every((id) => state.teams.has(id));
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
  }
}

function readControls() {
  // From and To are a plain range. Moving From past To pulls To along;
  // otherwise neither control changes the other.
  const from = Number($("#season").value);
  const to = Math.max(from, Number($("#through").value));
  const years = seasonIndex.map((e) => e.season).filter((y) => y >= from && y <= to);
  return { ...state, years, explain: $("#explain").checked, mode: document.querySelector("input[name=mode]:checked").value };
}

// ---- render ----------------------------------------------------------------

async function apply(next) {
  state = sanitize(next);
  syncControls();
  const hash = toHash(state);
  // Always write back the cleaned-up view, so the address bar (and the next
  // refresh) never holds a link the page had to correct.
  if (location.hash !== hash) history.replaceState(null, "", hash);
  try { localStorage.setItem(STORE, hash); } catch { /* private mode */ }

  const token = ++renderToken;
  const entries = state.years.map((y) => seasonIndex.find((e) => e.season === y));
  const [seasons, games] = await Promise.all([Promise.all(entries.map(loadSeason)), loadGames(entries)]);
  if (token !== renderToken) return; // a newer change won the race

  const teamIds = state.teams.size ? state.teams : teamsFor(league, { kind: "all" });

  // Following one team: the stadium tracker looks at every season still to
  // come, whatever years are on screen.
  let stadiums = null;
  if (state.teams.size === 1) {
    const focus = [...state.teams][0];
    const ahead = seasonIndex.filter((e) => e.season >= defaultYear());
    const [future, map] = await Promise.all([loadGames(ahead), loadMap().catch(() => null)]);
    if (token !== renderToken) return;
    const been = loadBeen();
    const home = league.teamById.get(focus).stadium.name;
    stadiums = {
      rows: stadiumRows(league, focus, future),
      lastSeason: seasonIndex.at(-1).season,
      map,
      onChange: () => apply(state).catch(showError),
      // Timeline dot: an upcoming road game at a stadium not ticked yet.
      // Timeline marks for road games: an orange dot for a stadium not ticked
      // yet, faded for one already seen.
      mark: (g) => {
        const name = stadiumOf(league, g);
        if (!name || name === home || isDecided(g.result)) return null;
        return been.has(name) ? "seen-stadium" : "unseen";
      },
    };
  }
  renderSchedule($("#schedule"), $("#summary"), league, {
    seasons,
    games: gamesInView(league, games, teamIds),
    teamIds,
    focus: state.teams.size === 1 ? [...state.teams][0] : null,
    explain: state.explain,
    mode: state.mode,
    stadiums,
  });
  document.title = `${titleFor(state)} · NFL Schedule`;
}

function titleFor(s) {
  const year = isAllYears(s.years) && s.years.length > 1 ? "All years" : s.years.length > 1 ? `${s.years[0]}–${s.years.at(-1)}` : String(s.years[0]);
  if (!s.teams.size) return year;
  const tokens = compress(s.teams);
  if (s.teams.size === 1) {
    const t = league.teamById.get(tokens[0]);
    return `${t.location} ${t.name} ${year}`;
  }
  return `${tokens.length <= 3 ? tokens.map(label).join(", ") : `${s.teams.size} teams`} ${year}`;
}

// ---- start -----------------------------------------------------------------

async function main() {
  // If the browser paired this script with an older cached page, the controls
  // it needs are missing. Say so instead of failing silently.
  if (!$("#picker-open") || !$("#through")) {
    $("#status").textContent = "The site was just updated. Please reload the page.";
    return;
  }
  try {
    [league, seasonIndex] = await Promise.all([loadLeague(), loadSeasonIndex()]);
  } catch (err) {
    $("#status").textContent = `Could not load data: ${err.message}`;
    return;
  }
  buildSeasonSelect();
  buildPicker();
  $("#all-years").addEventListener("click", () => apply({ ...state, years: seasonIndex.map((e) => e.season) }).catch(showError));

  $("#filters").addEventListener("change", (e) => {
    // The explanation toggle opens or closes every card without a re-render.
    if (e.target.id === "explain") {
      state.explain = e.target.checked;
      for (const d of document.querySelectorAll("details.why")) d.open = state.explain;
      history.replaceState(null, "", toHash(state));
      try { localStorage.setItem(STORE, toHash(state)); } catch { /* private mode */ }
      return;
    }
    apply(readControls()).catch(showError);
  });
  $("#filters").addEventListener("submit", (e) => e.preventDefault());
  window.addEventListener("hashchange", () => apply(fromHash(location.hash)).catch(showError));

  let saved = null;
  try { saved = localStorage.getItem(STORE); } catch { /* private mode */ }
  const start = location.hash.length > 1 ? location.hash : saved ?? "";
  await apply(fromHash(start)).catch(showError);
}

function showError(err) {
  $("#status").textContent = `Something went wrong: ${err.message}`;
}

main();
