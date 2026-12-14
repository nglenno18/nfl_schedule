// Page logic: filters, state and URL. Rendering lives in view.js.
//
// State is { years: [season], kind, id, explain }. Only one year is picked in
// the UI today; `years` is a list so a multi-year view for a team or division
// can be added by letting the user pick more than one.

import { loadLeague, loadSeasonIndex, loadSeason, loadGames, teamsFor, gamesInView } from "./data.js";
import { renderSchedule } from "./view.js";

const $ = (sel) => document.querySelector(sel);
const STORE = "nfl-schedule:view";

let league, seasonIndex;
let state = { years: [], kind: "all", id: null, explain: false, mode: "timeline" };
let renderToken = 0;

// ---- state <-> URL -----------------------------------------------------------

function toHash(s) {
  const p = new URLSearchParams();
  p.set("season", s.years.join(","));
  if (s.kind !== "all" && s.id) p.set(s.kind, s.id);
  if (s.mode === "list") p.set("view", "list");
  if (s.explain) p.set("why", "1");
  return `#${p}`;
}

function fromHash(hash) {
  const p = new URLSearchParams(hash.replace(/^#/, ""));
  const s = {};
  if (p.has("season")) s.years = p.get("season").split(",").map(Number).filter(Boolean);
  for (const kind of ["team", "division", "conference"]) {
    if (p.has(kind)) Object.assign(s, { kind, id: p.get(kind) });
  }
  if (p.has("view")) s.mode = p.get("view");
  if (p.has("why")) s.explain = p.get("why") === "1";
  return s;
}

/** Drop anything the data does not know about, and fill in defaults. */
function sanitize(s) {
  const known = new Set(seasonIndex.map((e) => e.season));
  let years = (s.years ?? []).filter((y) => known.has(y));
  if (!years.length) years = [defaultYear()];
  let { kind = "all", id = null } = s;
  if (!["all", "conference", "division", "team"].includes(kind)) kind = "all";
  const ids = optionsFor(kind).map((o) => o.id);
  if (kind !== "all" && !ids.includes(id)) id = ids[0] ?? null;
  return { years, kind, id: kind === "all" ? null : id, explain: !!s.explain, mode: s.mode === "list" ? "list" : "timeline" };
}

/** The season under way, else the latest one with real games, else the first. */
function defaultYear() {
  const live = seasonIndex.find((e) => e.status === "in_progress" || e.status === "announced");
  const real = seasonIndex.filter((e) => e.status !== "projected").at(-1);
  return (live ?? real ?? seasonIndex[0]).season;
}

// ---- filter controls -------------------------------------------------------

function optionsFor(kind) {
  if (kind === "conference") return league.conferences.map((c) => ({ id: c.id, label: c.id }));
  if (kind === "division") return league.divisions.map((d) => ({ id: d.id, label: d.name }));
  if (kind === "team") {
    return [...league.teams]
      .sort((a, b) => a.location.localeCompare(b.location) || a.name.localeCompare(b.name))
      .map((t) => ({ id: t.id, label: `${t.location} ${t.name}`, group: t.division }));
  }
  return [];
}

const STATUS_LABEL = { projected: "projected", announced: "official", in_progress: "in progress", final: "final" };

function buildSeasonSelect() {
  const sel = $("#season");
  for (const e of seasonIndex) {
    const o = new Option(`${e.season} · ${STATUS_LABEL[e.status] ?? e.status}`, e.season);
    sel.append(o);
  }
}

function fillPick(kind) {
  const sel = $("#pick");
  sel.replaceChildren();
  const opts = optionsFor(kind);
  if (kind === "team") {
    // Group teams by division so the list is quick to scan on a phone.
    for (const div of league.divisions) {
      const g = document.createElement("optgroup");
      g.label = div.name;
      for (const o of opts.filter((o) => o.group === div.id).sort((a, b) => a.label.localeCompare(b.label))) g.append(new Option(o.label, o.id));
      sel.append(g);
    }
  } else {
    for (const o of opts) sel.append(new Option(o.label, o.id));
  }
  $("#pick-label").textContent = { conference: "Conference", division: "Division", team: "Team" }[kind] ?? "";
}

function syncControls() {
  $("#season").value = String(state.years[0]);
  $(`input[name=kind][value=${state.kind}]`).checked = true;
  const wrap = $("#pick-wrap");
  wrap.hidden = state.kind === "all";
  if (!wrap.hidden) {
    if ($("#pick").dataset.kind !== state.kind) {
      fillPick(state.kind);
      $("#pick").dataset.kind = state.kind;
    }
    $("#pick").value = state.id;
  }
  $("#explain").checked = state.explain;
  $(`input[name=mode][value=${state.mode}]`).checked = true;
}

function readControls() {
  const kind = document.querySelector("input[name=kind]:checked").value;
  // Switching scope keeps a sensible pick: a team's own division or conference.
  let id = state.id;
  if (kind !== state.kind) id = carryOver(state.kind, state.id, kind);
  else if (kind !== "all") id = $("#pick").value;
  return { years: [Number($("#season").value)], kind, id, explain: $("#explain").checked, mode: document.querySelector("input[name=mode]:checked").value };
}

function carryOver(fromKind, fromId, toKind) {
  if (!fromId) return remembered[toKind] ?? null;
  if (fromKind === "team") {
    const t = league.teamById.get(fromId);
    if (toKind === "division") return t.division;
    if (toKind === "conference") return t.conference;
  }
  if (fromKind === "division" && toKind === "conference") return league.divisionById.get(fromId).conference;
  return remembered[toKind] ?? null;
}
// The last pick per scope, so flipping Team -> All -> Team returns to the same team.
const remembered = {};

// ---- render ----------------------------------------------------------------

async function apply(next, { push = true } = {}) {
  state = sanitize(next);
  if (state.id) remembered[state.kind] = state.id;
  syncControls();
  const hash = toHash(state);
  if (push && location.hash !== hash) history.replaceState(null, "", hash);
  try { localStorage.setItem(STORE, hash); } catch { /* private mode */ }

  const token = ++renderToken;
  const entries = state.years.map((y) => seasonIndex.find((e) => e.season === y));
  const [seasons, games] = await Promise.all([Promise.all(entries.map(loadSeason)), loadGames(entries)]);
  if (token !== renderToken) return; // a newer change won the race

  const teamIds = teamsFor(league, { kind: state.kind, id: state.id });
  renderSchedule($("#schedule"), $("#summary"), league, {
    seasons,
    games: gamesInView(league, games, teamIds),
    teamIds,
    focus: state.kind === "team" ? state.id : null,
    explain: state.explain,
    mode: state.mode,
  });
  document.title = `${titleFor(state)} · NFL Schedule`;
}

function titleFor(s) {
  const year = s.years.join(", ");
  if (s.kind === "team") {
    const t = league.teamById.get(s.id);
    return `${t.location} ${t.name} ${year}`;
  }
  if (s.kind === "division") return `${league.divisionById.get(s.id).name} ${year}`;
  if (s.kind === "conference") return `${s.id} ${year}`;
  return `${year}`;
}

// ---- start -----------------------------------------------------------------

async function main() {
  try {
    [league, seasonIndex] = await Promise.all([loadLeague(), loadSeasonIndex()]);
  } catch (err) {
    $("#status").textContent = `Could not load data: ${err.message}`;
    return;
  }
  buildSeasonSelect();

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
  window.addEventListener("hashchange", () => apply(fromHash(location.hash), { push: false }).catch(showError));

  let saved = null;
  try { saved = localStorage.getItem(STORE); } catch { /* private mode */ }
  const start = location.hash.length > 1 ? location.hash : saved ?? "";
  await apply(fromHash(start)).catch(showError);
}

function showError(err) {
  $("#status").textContent = `Something went wrong: ${err.message}`;
}

main();
