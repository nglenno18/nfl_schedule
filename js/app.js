import { withHost } from "./host17.js";
import { rankSearch } from "./rank-search.js";
import {FIRST_RANGE_YEAR, LAST_ARCHIVE_YEAR} from "./completed-seasons.js";
import {seasonPages} from "./season-pages.js";
import { canShowHistory } from "./history-access.js";
// Page logic: filters, state and URL. Rendering lives in view.js.
//
// State is { years: [season, ...], teams: Set of team ids (empty = all), explain, mode }.
// years is a run of consecutive seasons: one, or several stacked one after
// another so the view scrolls through the years to come.

import { localStorage, sessionStorage, tourPreview } from "./storage.js";

import { loadLeague, loadSeasonIndex, loadSeason, loadGames, teamsFor, gamesInView, loadMap, loadPastGames, loadFacts } from "./data.js";
import { renderSchedule, renderGameDay, showMatchup } from "./view.js";
import { closeTile } from "./timeline.js";
import { stadiumRows, filterByStadium, filterByOpponent, opponentCounts, allStadiums, homeKey } from "./stadiums.js";
import { loadVisits, visitSeasons } from "./visits.js";
import { interestedGames, interestedSeasons, renderInterested } from "./interested.js";
import { paintTeam, luminance } from "./colors.js";
import { openFromUrl, closeSharedView, addSharedToMine } from "./backup.js";
import { sharedView } from "./shared.js";
import { openSharedImport } from "./shared-import.js";
import { initAccount } from "./account.js";
import { initIntroduction } from "./intro.js";
import { mountTourPreview, TOUR_BASE_TEAM } from "./tour-preview.js";
import { renderPlayoffs } from "./playoff-view.js";
import { openRotation } from "./rotation.js";
import { openLeaguePlayoffs, standingsSeasons } from "./playoff-league.js";
import { loadFavorites, toggleFavorite } from "./favorites.js";

const $ = (sel) => document.querySelector(sel);
const STORE = "nfl-schedule:view";

let league, seasonIndex;
const historicalYears = Array.from({length:FIRST_RANGE_YEAR-1920}, (_,i)=>1920+i);
const selectableYears = () => [...historicalYears, ...seasonIndex.map(e=>e.season)];
let archiveRequest;
let historyRequest, historyController, historyPending, historyRouteToken=0;
let lastHistory=null, lastSchedule=null;
const isHistoryHash=hash=>new URLSearchParams(hash.replace(/^#/,"")).get("view")==="history";
function historyReturnButton(){ $("#history-return").hidden=!lastHistory||isHistoryHash(location.hash); }
function scheduleFromHistory({back,year,team,game}){
  if(!canShowHistory() || !isHistoryHash(location.hash))return;
  lastHistory={hash:location.hash,nav:historyController?.snapshot()};
  const p=new URLSearchParams({season:String(year??defaultYear())});
  if(team)p.set(year<FIRST_RANGE_YEAR?"archiveTeam":"teams",team);
  if(game)p.set("historyGame",game);
  const hash=back?(lastSchedule??"#season=current"):"#"+p;
  history.pushState(null,"",hash);
  route(hash).catch(showError);
}
async function route(hash){
  const token=++historyRouteToken;
  if(!canShowHistory() || !isHistoryHash(hash)){
    if(historyRequest){
      historyRequest.abort();historyRequest=null;historyController=null;historyPending=null;
    }
    document.body.classList.remove("history-mode");
    $("#history-dashboard").hidden=true;
    historyReturnButton();
    return apply(fromHash(hash));
  }
  // Do not let a pending schedule/Archive render mutate the History screen.
  ++renderToken;archiveRequest?.abort();closeTile();
  document.body.classList.remove("past-only");
  document.body.classList.add("history-mode");
  const root=$("#history-dashboard");root.hidden=false;
  document.title="NFL History & Time Machine · Stadium Season";
  $("#history-open").setAttribute("aria-current","page");
  $("#history-return").hidden=true;
  if(!historyRequest){
    historyRequest=new AbortController();const request=historyRequest;
    root.replaceChildren("Loading historical catalog…");
    historyPending=import("./history.js").then(module=>module.mountHistory(root,{
      league,seasonIndex,currentYear:defaultYear(),signal:request.signal,onSchedule:scheduleFromHistory
    }));
  }
  const request=historyRequest;
  try{
    const controller=await historyPending;
    if(request.signal.aborted||token!==historyRouteToken)return;
    historyController=controller;
    controller.show(hash,history.state?.tm);
  }catch(err){
    if(request.signal.aborted||token!==historyRouteToken)return;
    historyRequest=null;historyPending=null;historyController=null;request.abort();
    const retry=btn("tm-button","Retry");retry.onclick=()=>route(location.hash).catch(showError);
    const back=btn("tm-button","Back to schedule");back.onclick=()=>scheduleFromHistory({back:true});
    root.replaceChildren("History could not load. ",retry,back);
  }
}

let state = { years: [], teams: new Set(), at: new Set(), explain: false, mode: "timeline" };
let renderToken = 0;

// ---- state <-> URL -----------------------------------------------------------

function toHash(s) {
  const p = new URLSearchParams();
  // "all" rather than a range, so a saved link keeps covering every season as new ones are added.
  // "current" likewise follows the season under way, so a saved view moves on to next season by itself.
  p.set("season", s.current ? "current" : isAllYears(s.years) && s.years.length > 1 ? "all" : s.years.length > 1 ? `${s.years[0]}-${s.years.at(-1)}` : String(s.years[0]));
  if (s.teams.size) p.set("teams", compress(s.teams).join(","));
  if (s.at?.size) p.set("at", [...s.at].join(","));
  if (s.vs?.size) p.set("vs", [...s.vs].join(","));
  if(s.mapYear)p.set("seasonMap",s.mapYear);
  if(s.archiveTeam)p.set("archiveTeam",s.archiveTeam);
  if(s.archiveOpponent)p.set("archiveOpponent",s.archiveOpponent);
  if(s.historyGame)p.set("historyGame",s.historyGame);
  return `#${p}`.replace(/%2C/g, ",");
}

function fromHash(hash) {
  const p = new URLSearchParams(hash.replace(/^#/, ""));
  const s = {};
  if (p.get("season") === "current") { s.years = [defaultYear()]; s.current = true; }
  else if (p.get("season") === "all") s.years = seasonIndex.map((e) => e.season);
  else if (p.has("season")) {
    // "2026" or a range "2026-2030" (a multi-year view, seasons stacked in order).
    const [a, b = a] = p.get("season").split("-").map(Number);
    if (a >= 1920 && b >= a && b <= seasonIndex.at(-1).season) s.years = Array.from({ length: b - a + 1 }, (_, i) => a + i);
  }
  // teams= takes any mix of conference, division and team ids. The older
  // team= / division= / conference= links still work.
  const tokens = ["teams", "team", "division", "conference"].flatMap((k) => (p.get(k) ?? "").split(",")).filter(Boolean);
  s.teams = new Set(tokens.flatMap(expand));
  s.at = new Set((p.get("at") ?? "").split(",").filter(Boolean));
  s.vs = new Set((p.get("vs") ?? "").split(",").filter(Boolean));
  if (p.has("view")) s.mode = p.get("view");
  if (p.has("why")) s.explain = p.get("why") === "1";
  s.archiveTeam=p.get("archiveTeam");
  s.archiveOpponent=p.get("archiveOpponent");
  s.mapYear=Number(p.get("seasonMap"));
  // Preserve team/opponent intent in links copied before the modern cutoff moved.
  if(s.years?.[0]>=FIRST_RANGE_YEAR && s.archiveTeam && (!s.teams.size || (s.teams.size===1 && s.teams.has(s.archiveTeam)))){
    s.teams.add(s.archiveTeam);
    if(s.archiveOpponent && !s.vs.size) s.vs=new Set(s.archiveOpponent.split(","));
  }
  s.historyGame=p.get("historyGame");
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
/**
 * A Packers fan's site: "GO PACK GO!" flashes for 5 seconds when the picker
 * is closed (Done) with the Packers picked, or when the page opens on them.
 */
let eggTimer = 0;
function hideEgg() {
  clearTimeout(eggTimer);
  $("#egg").classList.remove("fading");
  $("#egg").hidden = true;
}
// The banner shows whenever the Packers are among the picked teams.
const eggTeams = () => state.teams.has("GB");

function flashEgg() {
  hideEgg();
  if (!eggTeams() || !$("#picker").hidden) return;
  const egg = $("#egg");
  egg.hidden = false;
  fitEgg();
  eggTimer = setTimeout(() => {
    egg.classList.add("fading");
    eggTimer = setTimeout(hideEgg, 600);
  }, 5000);
}

/** Size the banner to fill one line, whatever font the phone has. */
function fitEgg() {
  const egg = $("#egg");
  if (egg.hidden) return;
  egg.style.fontSize = "100px";
  const room = egg.clientWidth - 8;
  egg.style.fontSize = `${Math.min(72, Math.floor((100 * room) / egg.scrollWidth))}px`;
}
addEventListener("resize", () => fitEgg());
document.fonts?.load('3rem "Anton Packers"', "GO PACK GO!").then(() => fitEgg()).catch(() => {});

/** A little box cheese grater, for the Bears chip (drawn here, no logos). */
function cheeseGrater() {
  const s = document.createElement("span");
  s.className = "cheesehead";
  s.setAttribute("aria-hidden", "true");
  s.innerHTML = '<svg viewBox="0 0 22 26" width="0.95em" height="1.15em"><path d="M8 1.5h6v3H8z" fill="#8a9099"/><path d="M5 5h12l3 19.5H2z" fill="#d7dbe0" stroke="#6b7280" stroke-width="1.3" stroke-linejoin="round"/><g fill="#5b6470"><circle cx="8.5" cy="10" r="1.1"/><circle cx="13.5" cy="10" r="1.1"/><circle cx="7.5" cy="15" r="1.1"/><circle cx="11" cy="15" r="1.1"/><circle cx="14.5" cy="15" r="1.1"/><circle cx="7" cy="20" r="1.1"/><circle cx="11" cy="20" r="1.1"/><circle cx="15" cy="20" r="1.1"/></g></svg>';
  return s;
}

/** A little cheesehead wedge, drawn here (no logos). */
function cheesehead() {
  const s = document.createElement("span");
  s.className = "cheesehead";
  s.setAttribute("aria-hidden", "true");
  s.innerHTML = '<svg viewBox="0 0 32 22" width="1.5em" height="1.05em"><path d="M2 19 L16 3 L30 14 L30 19 Z" fill="#ffc72c" stroke="#b8860b" stroke-width="1.5" stroke-linejoin="round"/><path d="M2 19 L30 14" stroke="#e0a800" stroke-width="1.2"/><circle cx="11" cy="15" r="1.8" fill="#d99a00"/><circle cx="18" cy="11.5" r="1.4" fill="#d99a00"/><circle cx="23" cy="16.5" r="1.6" fill="#d99a00"/><circle cx="15" cy="17.5" r="1" fill="#d99a00"/></svg>';
  return s;
}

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
  const known = new Set(selectableYears());
  let years = (s.years ?? []).filter((y) => known.has(y));
  // The planning window is independent of the live NFL season.
  if (!years.length) years = seasonIndex.map(e => e.season).filter(y => y >= 2026 && y <= 2040);
  if (!years.length) years = [defaultYear()];
  let current = !!s.current;
  if (years.length !== 1 || years[0] !== defaultYear()) current = false;
  let teams = new Set([...(s.teams ?? [])].filter((id) => league.teamById.has(id)));
  if (teams.size === league.teams.length) teams = new Set(); // everything = all
  const stadiums = allStadiums(league);
  const at = new Set([...(s.at ?? [])].filter((k) => stadiums.has(k)));
  const vs = new Set([...(s.vs ?? [])].filter((id) => league.teamById.has(id)));
  const archiveTeam=years[0]<FIRST_RANGE_YEAR&&/^[a-zA-Z0-9_-]{1,32}$/.test(s.archiveTeam??"")?s.archiveTeam:"";
  const archiveOpponent=archiveTeam ? [...new Set((s.archiveOpponent??"").split(",")
    .filter(id=>id!==archiveTeam && /^[a-zA-Z0-9_-]{1,32}$/.test(id)))].slice(0,31).join(",") : "";
  const mapYear=years.includes(s.mapYear) && s.mapYear>=FIRST_RANGE_YEAR && s.mapYear<=LAST_ARCHIVE_YEAR ? s.mapYear : null;
  const historyGame=canShowHistory() && /^[a-zA-Z0-9_-]{1,100}$/.test(s.historyGame??"")?s.historyGame:"";
  return { years, current, teams, at, vs, mapYear, archiveTeam, archiveOpponent, historyGame, explain: !!s.explain, mode: "timeline" };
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
  sel.replaceChildren();
  for (const y of selectableYears()) sel.append(new Option(String(y), y));
}

/** "To" lists the start season and every later one; nothing else depends on it. */
function fillThrough() {
  const sel = $("#through");
  const from = state.years[0];
  sel.replaceChildren();
  for (const y of selectableYears()) if (y >= from) sel.append(new Option(String(y), y));
  sel.value = String(state.years.at(-1));
  $("#all-years").classList.toggle("on", isAllYears(state.years));
  $("#this-season").classList.toggle("on", state.years.length === 1 && state.years[0] === defaultYear());
}

const isAllYears = (years) => years.length === seasonIndex.length && years[0] === seasonIndex[0].season;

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
  // Favorites on top. Edit turns every team into a star toggle until Done editing.
  const favs = document.createElement("div");
  favs.className = "pdiv favs";
  favs.id = "picker-favs";
  const favHead = btn("pchip div fav-head", "Favorites", {});
  favHead.prepend(Object.assign(document.createElement("span"), { className: "fav-st", textContent: "★" }));
  favHead.setAttribute("aria-pressed", "false");
  favHead.setAttribute("aria-label", "Edit favorites");
  favHead.addEventListener("click", () => setFavEditing(!favEditing()));
  favs.append(favHead,
    Object.assign(document.createElement("p"), { className: "fav-note", textContent: "Tap any team to add or remove it. You can also tap ☆ on a game or a team's schedule." }),
    Object.assign(document.createElement("div"), { className: "pteams", id: "picker-fav-teams" }));
  root.append(favs);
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
        b.append(favStar());
        paintTeam(b, t);
        teams.append(b);
      }
      row.append(teams);
      root.append(row);
    }
  }

  $("#picker").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pick]");
    if (!b) return;
    // Editing favorites: a team tap stars or unstars it; picks stay as they are.
    if (favEditing()) {
      if (league.teamById.has(b.dataset.pick)) toggleFavorite(b.dataset.pick);
      return;
    }
    const teams=toggle(state.teams,b.dataset.pick);
    apply({ ...state,teams,archiveTeam:state.years[0]<FIRST_RANGE_YEAR&&teams.size===1?[...teams][0]:"",archiveOpponent:"" }).catch(showError);
  });
  $("#picker-open").addEventListener("click", () => setPickerOpen($("#picker").hidden));
  $("#picker-done").addEventListener("click", () => setPickerOpen(false));
  $("#team-search").addEventListener("input", filterPicker);
  $("#team-search").addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const hits = [...document.querySelectorAll(".pdiv:not(.favs) .pchip.team:not([hidden])")].filter(b=>b.getClientRects().length);
    if (hits.length === 1) { hits[0].click(); e.target.value = ""; filterPicker(); }
  });
  $("#chosen").addEventListener("click", onChipRemove);
  $("#chosen-teams").addEventListener("click", onChipRemove);
}

/** Remove a team, stadium (@key) or opponent (!id) chip, wherever it was tapped. */
function onChipRemove(e) {
  const b = e.target.closest("[data-remove]");
  if (!b) return;
  if (b.dataset.remove.startsWith("@")) {
    const at = new Set(state.at);
    at.delete(b.dataset.remove.slice(1));
    return apply({ ...state, at }).catch(showError);
  }
  if (b.dataset.remove.startsWith("!")) {
    const vs = new Set(state.vs);
    vs.delete(b.dataset.remove.slice(1));
    return apply({ ...state, vs }).catch(showError);
  }
  if (b.dataset.remove === "__all") return apply({ ...state, teams: new Set() }).catch(showError);
  const drop = new Set(expand(b.dataset.remove));
  apply({ ...state, teams: new Set([...state.teams].filter((id) => !drop.has(id))) }).catch(showError);
}

const favEditing = () => $("#picker").classList.contains("fav-editing");

function setFavEditing(on) {
  $("#picker").classList.toggle("fav-editing", on);
  const head = $("#picker-favs .fav-head");
  head.setAttribute("aria-pressed", String(on));
  head.setAttribute("aria-label", on ? "Done editing favorites" : "Edit favorites");
  drawFavorites();
}

const favStar = () => Object.assign(document.createElement("span"), { className: "fav-mark", ariaHidden: "true" });

/** The Favorites row on top of the picker, and the star on every team while editing. */
function drawFavorites() {
  const favs = new Set(loadFavorites());
  const box = $("#picker-fav-teams");
  if (!box) return;
  box.replaceChildren();
  for (const d of league.divisions) for (const id of d.teams) {
    if (!favs.has(id)) continue;
    const t = league.teamById.get(id);
    const b = btn("pchip team", t.name, { pick: id, search: `${t.id} ${t.location} ${t.name}`.toLowerCase() });
    b.prepend(Object.assign(document.createElement("b"), { textContent: `${id} ` }));
    b.append(favStar());
    paintTeam(b, t);
    box.append(b);
  }
  if (!favs.size) box.append(Object.assign(document.createElement("p"), { className: "fav-empty", textContent: "Tap ✎ Edit, or ☆ on a game or a team's schedule, to keep teams here." }));
  for (const b of document.querySelectorAll("#picker-divs .pchip.team")) {
    const on = favs.has(b.dataset.pick);
    b.querySelector(".fav-mark").textContent = on ? "★" : "☆";
    b.classList.toggle("fav", on);
  }
  markPicked();
  filterPicker();
}

function setPickerOpen(open) {
  if (!open) setFavEditing(false);
  $("#picker").hidden = !open;
  $("#picker-open").setAttribute("aria-expanded", String(open));
  if (open) hideEgg();
  else flashEgg();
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
    // An empty Favorites row keeps its hint, except while searching.
    row.hidden = !any && (!!q || !row.classList.contains("favs"));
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

  const tokens = compress(state.teams);
  // No team yet: the picker asks for one, since everything follows it.
  // The label shows only once teams are picked: before that the button itself says "Choose Your Teams".
  $("#picker-label").textContent = "Your Teams";
  $("#picker-label").hidden = !tokens.length;
  $("#picker-open").classList.toggle("empty", !tokens.length);
  // Whole divisions and conferences by name, plus any loose teams.
  $("#picker-summary").textContent = !tokens.length ? "🏈 Choose Your Teams" : tokens.map(label).join(", ");

  // One removable chip per team, in team colors, right under the picker.
  const teamChips = $("#chosen-teams");
  teamChips.replaceChildren();
  for (const d of league.divisions) for (const id of d.teams) {
    if (!state.teams.has(id)) continue;
    const team = league.teamById.get(id);
    const b = btn("pchip on removable", team.name, { remove: id });
    paintTeam(b, team);
    if (id === "GB") b.prepend(cheesehead());
    if (id === "CHI") b.prepend(cheeseGrater());
    b.setAttribute("aria-label", `Remove ${team.name}`);
    teamChips.append(b);
  }
  teamChips.hidden = state.teams.size < 2;

  // Stadium and opponent chips.
  const chosen = $("#chosen");
  chosen.replaceChildren(...filterChips());
  chosen.hidden = !state.at.size && !state.vs.size;
  if (!eggTeams()) hideEgg();
  paintSections(state.teams.size === 1 ? league.teamById.get([...state.teams][0]) : null);

  drawFavorites();
}

/** Selected state in the picker. */
function markPicked() {
  for (const b of document.querySelectorAll("#picker [data-pick]")) {
    const p = b.dataset.pick;
    const on = p === "all" ? state.teams.size === 0 : state.teams.size > 0 && expand(p).every((id) => state.teams.has(id));
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
  }
}

/** One removable chip per picked stadium ("At Lambeau Field") and opponent ("vs Bears"). */
function filterChips() {
  const chips = [];
  for (const k of state.at) {
    const st = allStadiums(league).get(k);
    // "At <stadium>", never the team first: this is games played there, not games vs them.
    const b = btn("pchip on removable st-chip", `📍 At ${st.name}`, { remove: `@${k}` });
    paintTeam(b, league.teamById.get(st.hosts[0]));
    b.setAttribute("aria-label", `Remove stadium ${st.name}`);
    chips.push(b);
  }
  for (const id of state.vs) {
    const t = league.teamById.get(id);
    const b = btn("pchip on removable vs-chip", `vs ${t.name}`, { remove: `!${id}` });
    paintTeam(b, t);
    b.setAttribute("aria-label", `Remove opponent ${t.name}`);
    chips.push(b);
  }
  return chips;
}

/**
 * The stadium and opponent picks again, pinned to the top of the screen while
 * the schedule scrolls by, so a long timeline never hides what it's narrowed to.
 */
function filterBar() {
  const bar = document.createElement("div");
  bar.className = "filter-bar";
  bar.setAttribute("role", "region");
  bar.setAttribute("aria-label", "Schedule narrowed to");
  const label = document.createElement("span");
  label.className = "fb-label";
  label.textContent = state.at.size && state.vs.size ? "Only games" : state.at.size ? "Only games at" : "Only games vs";
  const chips = document.createElement("div");
  chips.className = "fb-chips";
  chips.append(...filterChips());
  const clear = btn("fb-clear", "Clear", {});
  clear.setAttribute("aria-label", "Clear stadium and opponent filters");
  clear.addEventListener("click", () => apply({ ...state, at: new Set(), vs: new Set() }).catch(showError));
  bar.append(label, chips, clear);
  bar.addEventListener("click", onChipRemove);
  return bar;
}

/**
 * With All teams, a stadium pick shows every team's games there. Say so, and
 * offer the team picker for "when does my team play here".
 */
function allTeamsNote() {
  const p = document.createElement("p");
  p.className = "fb-note";
  const where = state.at.size === 1 ? "this stadium" : state.at.size ? "these stadiums" : "these opponents";
  p.append(`Showing every team's games ${state.at.size ? "at" : "vs"} ${where}. `);
  const pick = btn("fb-pick", "Choose Your Teams", {});
  pick.addEventListener("click", () => {
    scrollTo({ top: 0, behavior: "smooth" });
    setPickerOpen(true);
  });
  p.append(pick, ` to see when your team plays ${state.at.size ? "here" : "them"}.`);
  return p;
}

function readControls() {
  // From and To are a plain range. Moving From past To pulls To along;
  // otherwise neither control changes the other.
  const from = Number($("#season").value);
  const to = from < FIRST_RANGE_YEAR && state.years[0] >= FIRST_RANGE_YEAR ? from : Math.max(from, Number($("#through").value));
  const years = selectableYears().filter((y) => y >= from && y <= to);
  const pick=document.body.classList.contains("past-only")?$("#past-team")?.value:null;
  const carry=from>=FIRST_RANGE_YEAR && pick && league.teamById.has(pick);
  const teams=carry?new Set([pick]):state.teams;
  const vs=carry?new Set(($("#past-opponent")?.value??"").split(",").filter(Boolean)):state.vs;
  return { ...state, teams, vs, years, current: false, mapYear:null, archiveTeam:$("#past-team")?.value??"", archiveOpponent:$("#past-opponent")?.value??"", historyGame:"" };
}

// ---- render ----------------------------------------------------------------

async function apply(next,requestedPage) {
  if(canShowHistory() && isHistoryHash(location.hash))return;
  $("#history-open")?.removeAttribute("aria-current");
  state = sanitize(next);
  syncControls();
  const hash = toHash(state);
  // Always write back the cleaned-up view, so the address bar (and the next
  // refresh) never holds a link the page had to correct.
  if (location.hash !== hash) history.replaceState(null, "", hash);
  try { localStorage.setItem(STORE, hash); } catch { /* private mode */ }

  const token = ++renderToken;
  archiveRequest?.abort();
  const request = archiveRequest = new AbortController();
  const past = state.mapYear ? [state.mapYear] : state.years.filter(y=>y<FIRST_RANGE_YEAR);
  const entries = state.mapYear ? [] : seasonIndex.filter(e=>state.years.includes(e.season));
  const archive = $("#past");
  $("#archive-picks").replaceChildren();
  const priorFilters = archive.dataset.schedule === hash
    ? Object.fromEntries(["year","conference","division","team","opponent","site"].map(key => [key, $("#past-"+key)?.value])) : {};
  archive.dataset.schedule = hash;
  const brandLink = $(".brand a");
  if (brandLink) {
    const params = new URLSearchParams({view:"history",year:Math.min(state.years[0],defaultYear())});
    if (state.teams.size===1) {
      params.set("mode","franchise");
      params.set("entity",[...state.teams][0]);
    }
    brandLink.href = "#"+params;
  }
  delete $("#season-pages").dataset.refreshLists;
  const previousPage=Number(requestedPage??$("#page-season")?.value);
  const keepPage=!!requestedPage || state.years.join(",")===$("#season-pages").dataset.range;
  $("#season-pages").dataset.range=state.years.join(",");
  const pages=seasonPages(state.years,keepPage && state.years.includes(previousPage)?previousPage:state.years[0],state.mapYear);
  let selected;
  if(state.mapYear){
    const back=btn("return-results","‹ Back to results");
    const bar=$("#season-pages");
    bar.hidden=false;
    bar.replaceChildren(back);
    back.onclick=()=>{
      const teams=selected?.id ? new Set([selected.id]) : state.teams;
      const vs=selected?.id ? new Set(selected.opponent.split(",").filter(Boolean)) : state.vs;
      const year=state.mapYear;
      apply({...state,mapYear:null,teams,vs,historyGame:""},year).then(()=>{
        document.querySelector('.season-map-open[data-map-year="'+year+'"]')?.focus();
      }).catch(showError);
    };
  }
  pages.selected=(id,opponent,group)=>{selected={id,opponent,group};};
  pages.switchEra=historical=>{
    setPickerOpen(false);
    if(!historical){
      if(selected && (!selected.id||league.teamById.has(selected.id))){
        const teams=new Set(selected.id?[selected.id]:selected.group.filter(id=>league.teamById.has(id)));
        const vs=new Set(selected.opponent.split(",").filter(id=>league.teamById.has(id)));
        if($("#season-pages").dataset.refreshLists || [...teams].join()!==[...state.teams].join()||[...vs].join()!==[...state.vs].join()){
          apply({...state,teams,vs,archiveTeam:selected.id,archiveOpponent:selected.opponent},pages.year).catch(showError);
          return;
        }
      }
      if($("#season-pages").dataset.refreshLists){
        apply(state,pages.year).catch(showError);
        return;
      }
      syncControls();
    }
  };
  archive.replaceChildren();
  archive.hidden = !state.mapYear && pages.year>=FIRST_RANGE_YEAR;
  if (past.length) {
    closeTile();
    const focus = state.historyGame ? "" : state.archiveTeam || (state.teams.size===1 ? [...state.teams][0] : state.teams.size?"":priorFilters.team??"");
    archive.textContent = "Loading historical results…";
    import("./historical.js").then(module=>{
      if (!request.signal.aborted) return module.renderArchive(archive,past,focus,request.signal,priorFilters.year ? "" : state.historyGame,{opponent:state.historyGame?"":state.archiveOpponent||[...state.vs].join(","),...priorFilters},league,pages);
    }).catch(()=>{
      if (request.signal.aborted) return;
      const retry = document.createElement("button");
      retry.textContent = "Retry";
      retry.onclick = ()=>apply(state).catch(showError);
      archive.replaceChildren("Historical results unavailable. ",retry);
    });
    if (!entries.length) {
      document.title = past[0]+" · Stadium Season";
      return;
    }
  }
  const [seasons, games] = await Promise.all([Promise.all(entries.map(loadSeason)), loadGames(entries)]);
  if (token !== renderToken) return; // a newer change won the race

  const teamIds = state.teams.size ? state.teams : teamsFor(league, { kind: "all" });

  // Stadium filter: works from every season still to come, for whatever
  // teams are selected, so the map and list can say where they play next.
  // The map and stadium list cover the seasons picked (only those still to
  // come). From the default single season they look at every season ahead,
  // since tapping the map widens the view to those.
  const lastYear = isDefaultYears() ? seasonIndex.at(-1).season : state.years.at(-1);
  const ahead = seasonIndex.filter((e) => e.season >= Math.max(defaultYear(), state.years[0]) && e.season <= lastYear);
  const visits = loadVisits();
  const visitEntries = seasonIndex.filter((e) => visitSeasons(visits).includes(e.season));
  // Visits from before the first season file look up older results instead.
  const needPast = visitSeasons(visits).some((y) => y < seasonIndex[0].season);
  const [future, map, recentVisitGames, pastGames, facts] = await Promise.all([
    loadGames(ahead),
    loadMap().catch(() => null),
    loadGames(visitEntries),
    needPast ? loadPastGames().catch(() => []) : [],
    loadFacts().catch(() => null),
  ]);
  const visitGames = [...recentVisitGames, ...pastGames.filter(g=>g.season<FIRST_RANGE_YEAR)];
  // Games within a week or so of a day, for adding a visit by team or to check a stadium's day.
  const findVisitGames = async (date) => {
    const y = Number(date.slice(0, 4)) - (Number(date.slice(5, 7)) <= 2 ? 1 : 0);
    const entries = seasonIndex.filter((e) => Math.abs(e.season - y) <= 1);
    const [recent, past] = await Promise.all([loadGames(entries), y <= seasonIndex[0].season ? loadPastGames() : []]);
    return [...recent, ...past.filter(g=>g.season<FIRST_RANGE_YEAR)];
  };
  if (token !== renderToken) return;
  const focus = state.teams.size === 1 ? [...state.teams][0] : null;
  const who = focus ? `the ${league.teamById.get(focus).name}` : state.teams.size ? "these teams" : "NFL teams";
  const includePlayed = entries[0].season < defaultYear();
  const mapGames = gamesInView(league, includePlayed ? games : future, teamIds);
  const stadiumPanel = {
    includePlayed,
    rows: stadiumRows(league, mapGames, includePlayed),
    at: state.at,
    map,
    facts,
    who,
    homeKeys: new Map([...state.teams].map((id) => [homeKey(league, id), id])),
    lastSeason: lastYear,
    onToggle: (key) => apply(toggleStadium(key)).catch(showError),
    onClear: () => apply({ ...state, at: new Set(), vs: new Set() }).catch(showError),
    vs: state.vs,
    oppCounts: opponentCounts(league, mapGames, teamIds, includePlayed),
    onToggleVs: (id) => apply(toggleOpponent(id)).catch(showError),
    visits,
    visitGames,
    findVisitGames,
    onVisitsChange: () => apply(state).catch(showError),
    teamPicked: state.teams.size > 0,
    onModeSwitch: (m) => apply(switchMapMode(m)).catch(showError),
  };
  // A view that starts in a past season shows those seasons' played games too.
  let shown = gamesInView(league, games, teamIds);
  if (state.at.size) shown = filterByStadium(league, shown, state.at, includePlayed);
  if (state.vs.size) shown = filterByOpponent(league, shown, teamIds, state.vs, includePlayed);
  if (state.at.size || state.vs.size) {
    const live = seasonIndex.find(e => e.status === "in_progress");
    if (live && shown.some(g => g.season === live.season+1 && g.matchup === "interconference_17th" && (g.home?.finish || g.away?.finish))) {
      const current = await loadSeason(live).catch(() => null);
      if (token !== renderToken) return;
      shown = await rankSearch(league, current, shown, state.at, state.vs);
      if (token !== renderToken) return;
    }
    shown = shown.map(g => withHost(league,g,state.at,state.vs));
    Object.assign(stadiumPanel, { results: shown, includePlayed });
  }

  renderSchedule($("#schedule"), $("#summary"), league, {
    seasons,
    currentYear: defaultYear(),
    games: shown,
    filtered: state.at.size > 0 || state.vs.size > 0,
    at: state.at,
    teamIds,
    focus: state.teams.size === 1 ? [...state.teams][0] : null,
    explain: state.explain,
    mode: state.mode,
    stadiumPanel, signal:request.signal,
    openSeasonMap: year => apply({...state,mapYear:year,historyGame:""}).then(()=>{
      $("#season-pages .return-results")?.focus();
    }).catch(showError),
  });
  pages.show(pages.year);
  if (state.at.size || state.vs.size) {
    // The bar and its All teams note stay pinned together while the schedule scrolls.
    const stick = document.createElement("div");
    stick.className = "filter-stick";
    stick.append(filterBar(), ...(state.teams.size ? [] : [allTeamsNote()]));
    $("#schedule").prepend(stick);
  }
  if(state.historyGame){
    const cell=[...$("#schedule").querySelectorAll("[data-game]")].find(el=>el.dataset.game===state.historyGame);
    if(cell){cell.scrollIntoView({block:"center",inline:"center"});cell.click();}
  }
  document.title = `${titleFor(state)} · Stadium Season`;
  await Promise.all([showInterested(), showPlayoffs()]);
}

/**
 * "Playoff Picture": one section per picked team (up to 4), in the second half
 * of a season, and only while the picked seasons include the one being played.
 */
async function showPlayoffs() {
  const entry = seasonIndex.find((e) => e.status === "in_progress" && state.years.includes(e.season));
  const season = entry ? await loadSeason(entry).catch(() => null) : null;
  renderPlayoffs($("#playoffs"), league, season, [...state.teams]);
}

/** "Game Plan": the starred games, from whichever seasons hold them. */
let interestedToken = 0;
let lastPicked = null; // stadium key last added on the map, for Game Plan to jump to
async function showInterested() {
  const token = ++interestedToken;
  const entries = seasonIndex.filter((e) => interestedSeasons().includes(e.season));
  const games = await loadGames(entries);
  if (token !== interestedToken) return;
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  $("#trip-slot")?.replaceChildren(renderInterested(league, interestedGames(league, games), { today, visits: loadVisits(), homeKey, focusKey: lastPicked }));
  lastPicked = null;
}

// The map filter widens the view to every season to come, but only from the
// default single-season view: a range you picked yourself stays as it is.
const isDefaultYears = () => state.years.length === 1 && state.years[0] === defaultYear();
const futureYears = () => seasonIndex.map((e) => e.season).filter((y) => y >= defaultYear());

/**
 * Add or remove a stadium from the filter. Picking the first stadium also
 * widens the default season to everything still to come, since the point is
 * "every future game there"; the From/To controls show the change.
 */
function toggleStadium(key) {
  const at = new Set(state.at);
  at.has(key) ? at.delete(key) : at.add(key);
  // Game Plan jumps to its first trip at a stadium you just picked.
  lastPicked = at.has(key) ? key : null;
  let years = state.years;
  if (!state.at.size && !state.vs.size && at.size && isDefaultYears()) years = futureYears();
  return { ...state, at, years };
}

/**
 * The map's two modes keep separate picks. Switching to one sets the other's
 * picks aside (for this tab) and brings back what this one had before.
 */
const PARKED = "nfl-schedule:map-parked";
function switchMapMode(m) {
  let parked = {};
  try { parked = JSON.parse(sessionStorage.getItem(PARKED) ?? "{}"); } catch { /* ignore */ }
  const [leaving, coming] = m === "vs" ? ["at", "vs"] : ["vs", "at"];
  parked[leaving] = [...(state[leaving] ?? [])];
  const back = new Set(parked[coming] ?? []);
  delete parked[coming];
  try { sessionStorage.setItem(PARKED, JSON.stringify(parked)); } catch { /* private mode */ }
  return { ...state, [leaving]: new Set(), [coming]: new Set([...(state[coming] ?? []), ...back]) };
}

/** Add or remove an opponent; like stadiums, the first one widens to every season to come. */
function toggleOpponent(id) {
  const vs = new Set(state.vs);
  vs.has(id) ? vs.delete(id) : vs.add(id);
  let years = state.years;
  if (!state.vs.size && !state.at.size && vs.size && isDefaultYears()) years = futureYears();
  return { ...state, vs, years };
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
  if (!$("#picker-open") || !$("#through") || !$("#game-day-shortcut")) {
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
  // The shortcut is deliberately outside the filters: always the complete,
  // unfiltered current season, loaded only when the user opens Game Day.
  const shortcut = $("#game-day-shortcut");
  const gameDayPanel = $("#game-day-panel");
  shortcut.addEventListener("toggle", async () => {
    if (!shortcut.open) { closeTile(); return; }
    const entry = seasonIndex.find((e) => e.season === defaultYear());
    gameDayPanel.textContent = "Loading upcoming games…";
    try {
      const season = entry ? await loadSeason(entry) : null;
      if (shortcut.open) renderGameDay(gameDayPanel, league, season);
    } catch (err) {
      gameDayPanel.textContent = "Could not load upcoming games. Close and reopen Game Day to retry.";
    }
  });
  const openLinkedIntroduction = tourPreview ? null : initIntroduction($("#intro-open"));
  if (tourPreview) $("#intro-open").hidden = true;
  document.addEventListener("open-matchup", e => showMatchup(league, e.target, e.detail));
  $("#all-years").addEventListener("click", () => apply({ ...state, years: seasonIndex.map((e) => e.season), mapYear:null, historyGame:"", current: false }).catch(showError));
  $("#rotation-open").addEventListener("click", () => {
    // Opens on the first season in view, with the picked team's (or whole division's) pairs outlined.
    const ids = [...state.teams];
    const div = ids.length && league.divisions.find((d) => ids.every((id) => d.teams.includes(id)));
    openRotation(league, state.years[0] ?? defaultYear(), div?.id).catch(showError);
  });
  // Playoff Standings: finished seasons, and the one being played from its halfway point.
  standingsSeasons(seasonIndex).then((entries) => {
    $("#playoffs-open").hidden = !entries.length;
    $("#playoffs-open").addEventListener("click", () => {
      // Opens on the latest season with standings that's in view (or before it); picked teams are outlined.
      const last = Math.max(...state.years, 0);
      const at = entries.filter((e) => e.season <= last).at(-1) ?? entries.at(-1);
      openLeaguePlayoffs(league, entries, at.season, new Set(state.teams)).catch(showError);
    });
  }).catch(showError);
  $("#this-season").addEventListener("click", () => apply({ ...state, years: [defaultYear()], mapYear:null, historyGame:"", current: true }).catch(showError));

  $("#filters").addEventListener("change", (e) => {
    apply(readControls()).catch(showError);
  });
  $("#filters").addEventListener("submit", (e) => e.preventDefault());
  document.addEventListener("interested-change", () => showInterested().catch(showError));
  document.addEventListener("favorites-change", drawFavorites);
  // Lists changed on another device (or merged in at sign-in): redraw.
  // An account notification updates the modern lists. Replacing the public
  // archive here would discard its selected game and an open stadium viewer.
  // Owner access has its own revocation and route handler below.
  function refreshLists(){
    if(document.body.classList.contains("past-only")) {
      $("#season-pages").dataset.refreshLists="yes";
      return;
    }
    apply(state).catch(showError);
  }
  document.addEventListener("lists-synced",refreshLists);
  document.addEventListener("account-change",refreshLists);
  document.addEventListener("shared-locked", nudgeSharedBar);
  window.addEventListener("hashchange", (event) => {
    const oldHash=new URL(event.oldURL).hash;
    if(isHistoryHash(location.hash)&&!isHistoryHash(oldHash))lastSchedule=oldHash;
    if(!isHistoryHash(location.hash)&&historyController){
      lastHistory=historyController.checkpoint();
    }
    route(location.hash).catch(showError);
  });
  if(!tourPreview){
    document.addEventListener("history-access-change", () => {
      const allowed = canShowHistory();
      $("#history-nav").hidden = !allowed;
      $(".brand a")?.remove();
      if (allowed) {
        const logo = document.createElement("a");
        logo.href = "#view=history";
        logo.setAttribute("aria-label","Open Stadium Season History");
        $(".brand").append(logo);
      }
      if (!allowed) {
        lastHistory = lastSchedule = null;
        closeTile();
        document.querySelectorAll(".tm-card-link, .tm-card-links").forEach(el => el.remove());
        route(location.hash).catch(showError);
        $("#history-dashboard").replaceChildren();
        return;
      }
      const target = pendingStart && location.hash === initialPublicHash ? pendingStart : location.hash;
      if (isHistoryHash(target)) history.replaceState(null, "", target);
      pendingStart = null;
      route(target).catch(showError);
    });
    $("#history-open").onclick=()=>{
      if(!canShowHistory() || isHistoryHash(location.hash))return;
      lastSchedule=location.hash;
      history.pushState(null,"","#view=history");
      route(location.hash).catch(showError);
      scrollTo(0,0);
    };
    $("#history-return").onclick=()=>{
      if(!canShowHistory() || !lastHistory)return;
      history.pushState({tm:lastHistory.nav},"",lastHistory.hash);
      route(location.hash).catch(showError);
    };
  }

  const shared = openFromUrl();
  if (shared?.error) flashNote("That share link looks damaged, so there's nothing to show.");
  drawSharedBar();

  let saved = null;
  try {
    saved = localStorage.getItem(STORE);
    // Upgrade the previous automatic views once, retaining team and map picks.
    // A URL always takes precedence, including explicit "This season" links.
    const marker = STORE + ":planning-2040";
    if (!tourPreview && !localStorage.getItem(marker)) {
      const params = new URLSearchParams((saved ?? "").replace(/^#/, ""));
      if (["current","2026-2037"].includes(params.get("season"))) {
        params.delete("season");
        saved = "#" + params;
      }
      localStorage.setItem(marker, "1");
    }
  } catch { /* private mode */ }
  const start = tourPreview ? `#season=current&teams=${TOUR_BASE_TEAM}` : location.hash.length > 1 ? location.hash : saved ?? "";
  // Render immediately even if Firebase is blocked. Restore an owner deep link
  // only for the initial account and only while the viewer has not navigated.
  const initial = fromHash(start);
  let pendingStart = isHistoryHash(start) || initial.historyGame ? start : null;
  document.addEventListener("history-auth-ready", () => { pendingStart = null; }, { once: true });
  const firstRender = route(start);
  const initialPublicHash = location.hash;
  await firstRender.catch(showError);
  flashEgg();
  openLinkedIntroduction?.();
  if (tourPreview) {
    await initAccount($("#account")); // preview-only sign-in button, no Firebase
    mountTourPreview({ league, seasonIndex, currentYear: defaultYear(), apply });
  } else initAccount($("#account")).catch(() => { /* lists stay in this browser */ });
}

/**
 * With one team picked, the Game Plan and My Visits icons take its colors
 * (Game Plan: secondary, My Visits: primary). Otherwise the CSS defaults stay.
 */
function paintSections(team) {
  const root = document.documentElement.style;
  const names = ["--sp", "--sp-fg", "--sv", "--sv-fg", "--sp-d", "--sp-d-fg", "--sp-d-ring", "--sv-d", "--sv-d-fg", "--sv-d-ring"];
  if (!team?.colors?.length) { names.forEach((n) => root.removeProperty(n)); return; }
  const [a, c = a] = team.colors;
  // Text on a colour: the other team colour when it is dark enough to read, else black or white.
  const fg = (bg, other) => (luminance(bg) > 0.35 ? (luminance(other) < 0.12 ? other : "#111") : "#fff");
  const set = (name, bg, other) => { root.setProperty(name, bg); root.setProperty(`${name}-fg`, fg(bg, other)); };
  set("--sp", c, a);
  set("--sv", a, c);
  // On a dark page a near-black circle disappears: outline it, and draw the
  // icon, in the other colour, so the two sections still look different.
  const setDark = (name, bg, other) => {
    const black = luminance(bg) < 0.02 && luminance(other) >= 0.02;
    set(name, bg, other);
    if (black) root.setProperty(`${name}-fg`, other);
    if (black) root.setProperty(`${name}-ring`, other); else root.removeProperty(`${name}-ring`);
  };
  setDark("--sp-d", c, a);
  setDark("--sv-d", a, c);
}

/** A note under the header for a few seconds. */
function flashNote(msg) {
  const note = $("#restored");
  note.textContent = msg;
  note.hidden = false;
  clearTimeout(flashNote.t);
  flashNote.t = setTimeout(() => { note.hidden = true; }, 8000);
}

const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

/**
 * While a share link is open, a bar says whose lists are on show and offers to
 * select games or visits to add to your lists, or go back. Whoever is
 * signed in here, nothing of theirs changes until they pick Add.
 */
/** Someone tried to change a shared view's lists: the bar says why nothing changed, for a few seconds. */
function nudgeSharedBar() {
  const bar = $("#shared-bar");
  const view = sharedView();
  const text = bar.querySelector(".shared-text");
  if (!view || !text) return;
  const whose = view.backup ? "a backup link's" : view.from ? `${view.from}'s` : "someone else's";
  if (!nudgeSharedBar.was) nudgeSharedBar.was = [...text.childNodes];
  text.replaceChildren(`These are ${whose} lists, so they can't be changed here. Tap Back to my lists to change your own.`);
  bar.classList.remove("nudge");
  void bar.offsetWidth; // restart the flash
  bar.classList.add("nudge");
  clearTimeout(nudgeSharedBar.t);
  nudgeSharedBar.t = setTimeout(() => {
    if (nudgeSharedBar.was && text.isConnected) text.replaceChildren(...nudgeSharedBar.was);
    nudgeSharedBar.was = null;
    bar.classList.remove("nudge");
  }, 5000);
}

function drawSharedBar() {
  clearTimeout(nudgeSharedBar.t);
  nudgeSharedBar.was = null;
  const bar = $("#shared-bar");
  bar.classList.remove("nudge");
  const view = sharedView();
  document.body.classList.toggle("viewing-shared", !!view);
  if (!view) { bar.hidden = true; bar.replaceChildren(); return; }
  const games = view.plan.length;
  const stadiums = Object.keys(view.visits).length;
  const whose = view.backup ? "a backup link's" : view.from ? `${view.from}'s` : "a shared";
  const what = [games ? `Game Plan (${plural(games, "game")})` : null, stadiums ? `visits (${plural(stadiums, "stadium")})` : null].filter(Boolean).join(" and ") || "Game Plan and visits (empty)";
  const text = document.createElement("p");
  text.className = "shared-text";
  text.append("You're looking at ", Object.assign(document.createElement("b"), { textContent: `${whose} ${what}` }), ". Your own lists aren't changed.");
  const btn = (label, cls, onClick) => {
    const b = Object.assign(document.createElement("button"), { type: "button", className: `int-tool ${cls}`, textContent: label });
    b.addEventListener("click", onClick);
    return b;
  };
  const leave = () => { drawSharedBar(); apply(state).catch(showError); };
  const actions = document.createElement("div");
  actions.className = "shared-actions";
  if (games || stadiums) {
    const add = btn("Choose what to save", "shared-add", async () => {
      add.disabled = true;
      try {
        // Resolve projected game IDs before the selector snapshots their labels and IDs.
        const entries = seasonIndex.filter((e) => view.plan.some((g) => g.season === e.season));
        const allGames = await loadGames(entries).catch(() => []);
        if (sharedView() !== view) return;
        const resolved = interestedGames(league, allGames);
        openSharedImport(league, view, resolved, (selection) => {
          if (sharedView() !== view) return;
          const { visitsAdded, gamesAdded } = addSharedToMine(selection);
          const added = [gamesAdded ? plural(gamesAdded, "Game Plan game") : null, visitsAdded ? plural(visitsAdded, "visit") : null].filter(Boolean);
          flashNote(added.length ? `Added ${added.join(" and ")} to your lists.` : "Your lists already had the selected items.");
          leave();
        });
      } catch (err) {
        showError(err);
      } finally {
        add.disabled = false;
      }
    });
    add.setAttribute("aria-haspopup", "dialog");
    actions.append(add);
  }
  actions.append(btn("Back to my lists", "shared-close", () => { closeSharedView(); leave(); }));
  bar.replaceChildren(text, actions);
  bar.hidden = false;
}

function showError(err) {
  $("#status").textContent = `Something went wrong: ${err.message}`;
}

main();
