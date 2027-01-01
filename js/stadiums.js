import { addRankNotes } from "./rank-search.js";
import { gameButton } from "./game-open.js";
import { canShowHistory } from "./history-access.js";
// Stadium filter: pick one or more stadiums (on the map or in the list) and
// the schedule narrows to every future game the selected teams play there.
//
// A stadium's key is its first home team's id (MetLife = "NYG", SoFi = "LAC"),
// which keeps links short: #...&at=GB,KC.
//
// Only decided details count. A projected game is at the home team's stadium
// (international games are assigned when each schedule comes out). A standings
// game whose home team isn't known yet only "maybe" happens at a stadium.

import { localStorage, sessionStorage } from "./storage.js";

import { isDecided } from "./data.js";
import { showTile, closeTile } from "./timeline.js";
import { addVisit, removeVisit } from "./visits.js";
import { paintTeam } from "./colors.js";
import { factToggle, futureTag, futureRoofChip, changing } from "./facts.js";
import { listTools, listText } from "./backup.js";
import { sectionSummary } from "./section.js";
import { signInNote } from "./account.js";

function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c != null && c !== false) e.append(c);
  return e;
}

/** Every NFL stadium once: { key, name, city, hosts: [team ids] }, by key. */
export function allStadiums(league) {
  const byName = new Map();
  for (const t of league.teams) {
    const s = byName.get(t.stadium.name) ?? { key: t.id, name: t.stadium.name, city: t.stadium.city, hosts: [] };
    s.hosts.push(t.id);
    byName.set(s.name, s);
  }
  return new Map([...byName.values()].map((s) => [s.key, s]));
}

/** Stadium key for a team's home stadium. */
export function homeKey(league, teamId) {
  const name = league.teamById.get(teamId).stadium.name;
  return league.teams.find((t) => t.stadium.name === name).id;
}

/**
 * Where a game is played, once that's decided: its own venue, or the home
 * team's stadium once the season's schedule is out. Null otherwise.
 */
export function stadiumOf(league, g) {
  if (isDecided(g.venue)) return g.venue.name;
  if (typeof g.home !== "string") return null;
  if (g.seasonStatus === "projected") return null;
  return league.teamById.get(g.home).stadium.name;
}

/**
 * Which stadium a game is at, as a key, for filtering: a game with its own
 * (international / neutral) venue matches no NFL stadium; otherwise the home
 * team's stadium, projected seasons included. A standings game whose home team
 * isn't known yet lists the stadiums it might be at as `maybe`.
 */
export function stadiumMatch(league, g) {
  // A dated building alias is valid only when the venue register links it
  // to this map. Former facilities must not fall back to the team's new home.
  if (Object.hasOwn(g,"stadiumKey")) return {key:g.stadiumKey,maybe:[]};
  if (isDecided(g.venue)) return { key: null, maybe: [] };
  if (typeof g.home === "string") return { key: homeKey(league, g.home), maybe: [] };
  const div = league.divisionById.get(g.home.division);
  return { key: null, maybe: (div?.teams ?? []).map((id) => homeKey(league, id)) };
}

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Games still to come: not played, and not dated in the past. */
export function isUpcoming(g) {
  return !isDecided(g.result) && !(isDecided(g.date) && g.date < todayISO());
}

/**
 * Keep games at any of the stadium keys in `at` (maybes included): upcoming
 * ones, or played ones too with `includePlayed` (a view that starts in a past season).
 */
export function filterByStadium(league, games, at, includePlayed = false) {
  return games.filter((g) => {
    if (!includePlayed && !isUpcoming(g)) return false;
    const m = stadiumMatch(league, g);
    return (m.key && at.has(m.key)) || m.maybe.some((k) => at.has(k));
  });
}

/** Teams a side of a game could be: a team id, or a standings slot's division. */
const sideTeams = (league, side) => (typeof side === "string" ? [side] : league.divisionById.get(side.division)?.teams ?? []);

/**
 * Upcoming games where the selected teams (`teamIds`) play any team in `vs`,
 * home or away. A standings game counts as a maybe when the opponent's
 * division includes one of them.
 */
export function filterByOpponent(league, games, teamIds, vs, includePlayed = false) {
  const sel = (side) => typeof side !== "string" || teamIds.has(side);
  const opp = (side) => sideTeams(league, side).some((id) => vs.has(id));
  return games.filter((g) => (includePlayed || isUpcoming(g)) && ((opp(g.home) && sel(g.away)) || (opp(g.away) && sel(g.home))));
}

/** Per opponent team id: how many upcoming games the selected teams play them. */
export function opponentCounts(league, games, teamIds, includePlayed = false) {
  const n = new Map(league.teams.map((t) => [t.id, 0]));
  for (const g of includePlayed ? games : games.filter(isUpcoming)) {
    for (const [a, b] of [[g.home, g.away], [g.away, g.home]]) {
      if (typeof a === "string" && (typeof b !== "string" || teamIds.has(b))) n.set(a, n.get(a) + 1);
    }
  }
  for (const id of teamIds) if (teamIds.size < league.teams.length) n.set(id, 0); // not their own opponent
  return n;
}

const order = (g) => `${g.season}-${g.date ?? "99"}-${String(g.week ?? 99).padStart(2, "0")}`;

/** Per stadium: upcoming games (and maybes) among the games given, soonest first. */
export function stadiumRows(league, games, includePlayed = false) {
  const rows = new Map([...allStadiums(league).values()].map((s) => [s.key, { ...s, visits: [], maybe: [] }]));
  for (const g of includePlayed ? games : games.filter(isUpcoming)) {
    const m = stadiumMatch(league, g);
    if (m.key) rows.get(m.key).visits.push(g);
    for (const k of m.maybe) rows.get(k).maybe.push(g);
  }
  for (const r of rows.values()) {
    r.visits.sort((a, b) => order(a).localeCompare(order(b)));
    r.next = r.visits[0] ?? null;
  }
  return [...rows.values()];
}

const fmtDate = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

function nextText(g) {
  if (isDecided(g.date)) return fmtDate.format(new Date(`${g.date}T12:00:00Z`));
  if (isDecided(g.week)) return `${g.season} · Week ${g.week}`;
  return `${g.season}, date TBD`;
}

// ---- panel -----------------------------------------------------------------

const SVGNS = "http://www.w3.org/2000/svg";
function svg(tag, attrs, ...children) {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs ?? {})) e.setAttribute(k, v);
  for (const c of children) if (c) e.append(c);
  return e;
}

/**
 * The stadium filter panel.
 * opts = { rows, at: Set of keys, map, who: "the Chiefs" | "these teams",
 *          homeKeys: Map stadium key -> selected team id (its home, starred on the map),
 *          lastSeason, onToggle(key), onClear() }
 */
export function renderStadiumPanel(league, opts) {
  const { rows, at, map, who, homeKeys, lastSeason, onToggle, onClear, results = [], includePlayed = false, visits = {}, visitGames = [], onVisitsChange = () => {}, findVisitGames = null,
    vs = new Set(), oppCounts = new Map(), onToggleVs = () => {}, facts = null, teamPicked = true, onModeSwitch = null } = opts;
  const filtering = at.size > 0 || vs.size > 0;
  const historyLink=r=>{
    const a=el("a","tm-card-link","City history");
    a.href="#"+new URLSearchParams({view:"history",mode:"city",entity:r.city.split(", ")[0]});
    return a;
  };
  const box = el("details", "stadiums");
  box.open = filtering || sessionStorage.getItem("nfl-schedule:stadiums-open") !== "0";
  box.addEventListener("toggle", () => sessionStorage.setItem("nfl-schedule:stadiums-open", box.open ? "1" : "0"));

  // "Huntington Bank Field (Browns)": the home team makes the stadium obvious.
  const names = [...at].map((k) => rows.find((r) => r.key === k)).filter(Boolean)
    .map((r) => `${r.name} (${r.hosts.map((id) => league.teamById.get(id).name).join(" & ")})`);
  const opps = [...vs].map((id) => league.teamById.get(id).name);
  const joinUp = (xs, many) => (xs.length <= 2 ? xs.join(" and ") : `${xs.length} ${many}`);
  box.append(el("summary", null,
    el("span", "st-title", "Stadium Map"),
    el("span", "st-count", includePlayed ? "Filter by current stadium or franchise" : filtering
      ? `Every future game ${who} play${vs.size ? ` vs ${joinUp(opps, "teams")}` : ""}${at.size ? ` at ${joinUp(names, "stadiums")}` : ""}`
      : `Tap the map to see every future game ${who} play at a stadium or against a team`)));

  // What a tap on the map does: games at a stadium, or games against its team.
  let mode = sessionStorage.getItem("nfl-schedule:map-mode") === "vs" ? "vs" : "at";
  const seg = el("div", "st-mode st-map-choice");
  seg.setAttribute("role", "radiogroup");
  seg.setAttribute("aria-label", "Tapping the map shows");
  for (const [m, text] of [["at", "At this stadium"], ["vs", "Vs this team"]]) {
    const b = el("button", mode === m ? "on" : "", text);
    b.type = "button";
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(mode === m));
    b.addEventListener("click", () => {
      if (m === mode) return;
      sessionStorage.setItem("nfl-schedule:map-mode", m);
      mode = m;
      // Each mode keeps its own picks: switching sets the other mode's aside.
      if (onModeSwitch) return onModeSwitch(m);
      for (const x of seg.querySelectorAll("button")) {
        const on = x === b;
        x.classList.toggle("on", on);
        x.setAttribute("aria-checked", String(on));
      }
      mapBox.replaceWith((mapBox = drawMap()));
      pickVs.hidden = mode !== "vs";
    });
    seg.append(b);
  }
  box.append(seg);

  // Opponent dropdown: the same as tapping a team on the map in "vs" mode.
  const pickVs = el("select", "st-vs-select");
  pickVs.setAttribute("aria-label", "Add an opponent");
  pickVs.append(new Option(vs.size ? "Add another opponent…" : "Opponent: any team", ""));
  for (const d of league.divisions) {
    const og = document.createElement("optgroup");
    og.label = d.name;
    for (const id of d.teams) {
      const t = league.teamById.get(id);
      const n = oppCounts.get(id) ?? 0;
      const o = new Option(`${vs.has(id) ? "✓ " : ""}${t.location} ${t.name}${n ? ` · ${n} ${includePlayed ? (n===1?"game":"games") : "upcoming"}` : ""}`, id);
      og.append(o);
    }
    pickVs.append(og);
  }
  pickVs.addEventListener("change", () => { if (pickVs.value) onToggleVs(pickVs.value); });
  // Only offered in "Vs this team" mode; picking stadiums doesn't need it.
  pickVs.hidden = mode !== "vs";
  box.append(pickVs);

  // Map first, so it stays put while stadiums are tapped; the matches follow.
  const drawMap = () => (map ? renderMap(league, rows, at, map, homeKeys, visits, mode === "vs" ? { vs, oppCounts, onToggle: onToggleVs } : null, onToggle, includePlayed) : el("div"));
  let mapBox = drawMap();
  box.append(mapBox);

  if (filtering) {
    const clear = el("button", "pchip ghost st-clear", "Clear map filters");
    clear.type = "button";
    clear.addEventListener("click", onClear);
    // The matches right here, next to the map, so there's no scrolling to see them.
    const byKey = new Map(rows.map((r) => [r.key, r]));
    const sortedResults = [...results].sort((a, b) => order(a).localeCompare(order(b)));
    const ul = el("ul", "st-results");
    for (const g of sortedResults.slice(0, 25)) {
      const m = stadiumMatch(league, g);
      const maybe = m.maybe.filter(k => (!at.size || at.has(k)) &&
        (!g.rankNotes || g.rankNotes.some(note => homeKey(league,note.opponent) === k)) &&
        (!g.searchedOpponent || homeKey(league,g.searchedOpponent) === k));
      const where = isDecided(g.venue) ? g.venue.name : m.key ? byKey.get(m.key).name : `maybe ${maybe.map((k) => byKey.get(k).name).join(" / ")}`;
      const name = (side) => (typeof side === "string" ? g.teamNames?.[side] ?? league.teamById.get(side).name : `${league.divisionById.get(side.division).name} team`);
      const score = isDecided(g.result) ? ` ${g.result.away}–${g.result.home}` : "";
      const when = g.host17 && g.seasonStatus === "projected" ? g.season : nextText(g);
      const heading = g.host17 ? `${when} · 17th game · ${g.host17} hosts` : when;
      const pairing = g.searchedOpponent
        ? (g.rankNotes ? "" : ` · Possible ${typeof g.away === "string" ? g.away : g.searchedOpponent} @ ${g.host17}`)
        : ` · ${name(g.away)} @ ${name(g.home)}${score}`;
      ul.append(el("li", m.key || isDecided(g.venue) ? null : "maybe", gameButton(g, "st-result-open", el("b", null, heading), pairing+" · ", el("span", "muted", where))));
      addRankNotes(ul.lastElementChild,g);
    }
    if (sortedResults.length > 25) ul.append(el("li", "muted", `+ ${sortedResults.length - 25} more below`));
    const kind = includePlayed ? "" : "upcoming ";
    // A facts card for each stadium picked on the map.
    if (facts && at.size) {
      const cards = el("div", "sf-picked");
      for (const k of at) {
        const r = byKey.get(k);
        const c = r && factToggle(league, facts, r, { title: true, mapPick: true, storeKey: `map-${k}` });
        if (c) {cards.append(c);if(canShowHistory())cards.append(historyLink(r));}
      }
      if (cards.childElementCount) box.append(cards);
    }
    // The list of matching games only once a team is picked: for all 32 teams it's just noise.
    // Collapsed until you open it; then it stays the way you left it.
    if (teamPicked) {
      const res = el("details", "st-results-box");
      res.open = sessionStorage.getItem("nfl-schedule:results-open") === "1";
      res.addEventListener("toggle", () => sessionStorage.setItem("nfl-schedule:results-open", res.open ? "1" : "0"));
      const where = at.size ? ` at ${joinUp([...at].map((k) => byKey.get(k)?.name).filter(Boolean), "stadiums")}` : "";
      const against = vs.size ? ` vs ${joinUp(opps, "teams")}` : "";
      res.append(el("summary", "st-results-h", `${sortedResults.length} ${kind}game${sortedResults.length === 1 ? "" : "s"}${against}${where}${includePlayed ? " in these seasons" : ""}`), ul);
      // A stadium pick is only games played there. Say so, and where to look for games against its team.
      if (at.size && !vs.size) {
        const hostNames = [...new Set([...at].flatMap((k) => byKey.get(k)?.hosts ?? []))].map((id) => league.teamById.get(id).name);
        res.append(el("p", "st-at-note muted", `Only games played at this stadium. For every game against the ${joinUp(hostNames, "teams")}, wherever it's played, tap the map for Games vs this team.`));
      }
      box.append(res);
    }
    box.append(clear);
  }


  // "Game Plan" (js/interested.js) fills this once its seasons are loaded.
  box.append(Object.assign(el("div", "st-trips-slot"), { id: "trip-slot" }));


  // Collapsible list: the same choices as the map, with the next game there.
  const listBox = el("details", "st-listbox sec sec-list");
  listBox.open = sessionStorage.getItem("nfl-schedule:stadium-list-open") === "1";
  listBox.addEventListener("toggle", () => sessionStorage.setItem("nfl-schedule:stadium-list-open", listBox.open ? "1" : "0"));
  const withGames = rows.filter((r) => r.visits.length).length;
  listBox.append(sectionSummary("☰", "Stadium List", `${withGames} of ${rows.length} on the schedule through ${lastSeason}`,
    el("span", "st-list-hint", " · Show which")));
  const row = (r) => {
    const tick = Object.assign(document.createElement("input"), { type: "checkbox", checked: at.has(r.key) });
    tick.setAttribute("aria-label", `Filter to ${r.name}`);
    tick.addEventListener("change", () => onToggle(r.key));
    const hosts = homeKeys.has(r.key) ? "Home" : r.hosts.map((id) => league.teamById.get(id).name).join(" & ");
    const when = includePlayed && r.visits.length ? el("span","st-next",r.visits.length+(r.visits.length===1?" game":" games")+" in these seasons") : r.next
      ? el("span", "st-next", `Next: ${nextText(r.next)}`, r.visits.length > 1 ? el("span", "muted", ` · ${r.visits.length} games through ${lastSeason}`) : null)
      : r.maybe.length
        ? el("span", "st-next maybe", `Maybe ${r.maybe[0].season} (depends on standings)`)
        : el("span", "st-next none", `None through ${lastSeason}`);
    const li = el("li", `st-row${at.has(r.key) ? " on" : ""}`,
      el("label", "st-check", tick),
      el("div", "st-body",
        el("div", "st-name", r.name, el("span", "st-hosts", hosts)),
        el("div", "st-city muted", r.city, futureTag(facts?.stadiums[r.name]) ? el("span", `sf-tag sf-${facts.stadiums[r.name].future.status}`, futureTag(facts.stadiums[r.name])) : null,
          futureRoofChip(facts?.stadiums[r.name])),
        when,
        visits[r.key]?.length ? el("span", "st-next been", `Visited: ${visits[r.key].map(dayText).join(", ")}`) : null,
        factToggle(league, facts, r, { storeKey: `list-${r.key}` }),canShowHistory()?historyLink(r):null));
    paintTeam(li, league.teamById.get(r.hosts[0]));
    return li;
  };
  // Show: every stadium, or only those with a new stadium or big renovation coming.
  const changes = changing(facts, rows);
  let show = changes.length && sessionStorage.getItem("nfl-schedule:stadium-list-show") === "changes" ? "changes" : "all";
  if (changes.length) {
    const seg = el("div", "st-mode st-list-show");
    seg.setAttribute("role", "radiogroup");
    seg.setAttribute("aria-label", "Stadiums to list");
    seg.append(el("span", "muted", "Show:"));
    for (const [m, text] of [["all", "All stadiums"], ["changes", `Stadium changes (${changes.length})`]]) {
      const b = el("button", `pchip${show === m ? " on" : ""}`, text);
      b.type = "button";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(show === m));
      b.addEventListener("click", () => {
        sessionStorage.setItem("nfl-schedule:stadium-list-show", m);
        show = m;
        for (const x of seg.querySelectorAll("button")) { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", String(x === b)); }
        drawGroups();
      });
      seg.append(b);
    }
    listBox.append(seg);
  }
  const groupsBox = el("div", "st-groups");
  listBox.append(groupsBox);
  // Three groups, so the "27 of 30" (and the 3 that aren't) are easy to see.
  const byNext = (a, b) => (a.next ? order(a.next) : "~").localeCompare(b.next ? order(b.next) : "~") || a.name.localeCompare(b.name);
  const groups = [
    [`On the schedule (${withGames})`, "Soonest first", rows.filter((r) => r.visits.length).sort(byNext)],
    [`Maybe (${rows.filter((r) => !r.visits.length && r.maybe.length).length})`, "Only if the standings line up", rows.filter((r) => !r.visits.length && r.maybe.length).sort((a, b) => a.name.localeCompare(b.name))],
    [`Not on the schedule through ${lastSeason} (${rows.filter((r) => !r.visits.length && !r.maybe.length).length})`, null, rows.filter((r) => !r.visits.length && !r.maybe.length).sort((a, b) => a.name.localeCompare(b.name))],
  ];
  const changeGroups = [[`Stadium changes (${changes.length})`, "New stadiums and big renovations, soonest first", changes]];
  function drawGroups() {
    groupsBox.replaceChildren();
    for (const [title, sub, items] of show === "changes" ? changeGroups : groups) {
      if (!items.length) continue;
      groupsBox.append(el("h4", "st-group", title, sub ? el("span", "muted", ` · ${sub}`) : null));
      const list = el("ol", "st-list");
      for (const r of items) list.append(row(r));
      groupsBox.append(list);
    }
  }
  drawGroups();
  box.append(listBox);
  box.append(renderVisits(league, rows, visits, visitGames, onVisitsChange, facts, findVisitGames));
  return box;
}

/** Spread pins that sit on top of each other (Baltimore and Washington are 9px apart). */
function declutter(points, minSep) {
  const pos = points.map((p) => ({ ...p, x: p.x0, y: p.y0 }));
  for (let it = 0; it < 80; it++) {
    let moved = false;
    for (let i = 0; i < pos.length; i++) {
      for (let j = i + 1; j < pos.length; j++) {
        const a = pos[i], b = pos[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d >= minSep) continue;
        if (d < 0.01) { dx = 1; dy = 0; d = 1; }
        const push = (minSep - d) / 2;
        a.x -= (dx / d) * push; a.y -= (dy / d) * push;
        b.x += (dx / d) * push; b.y += (dy / d) * push;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return pos;
}

// A five-point star, outer radius 15, centred on 0,0.
const STAR = (() => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 6.5 : 15;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join("L")}Z`;
})();

function renderMap(league, rows, at, map, homeKeys, visits, vsMode, onToggle, includePlayed) {
  const wrap = el("div", "st-map");
  const root = svg("svg", { viewBox: `0 0 ${map.width} ${map.height}`, role: "group", "aria-label": "Stadium map: tap a stadium to filter" });
  root.append(svg("path", { d: map.land, class: "land" }), svg("path", { d: map.borders, class: "borders" }));
  const placed = declutter(rows.filter((r) => map.stadiums[r.name]).map((r) => ({ r, x0: map.stadiums[r.name][0], y0: map.stadiums[r.name][1] })), 34);
  const leaders = svg("g", { class: "leaders" });
  root.append(leaders);
  const pins = [];
  for (const p of placed) {
    const { r } = p;
    let on = at.has(r.key);
    let st = on ? "on" : r.visits.length ? "has" : r.maybe.length ? "maybe" : "none";
    if (vsMode) {
      on = r.hosts.some((id) => vsMode.vs.has(id));
      st = on ? "on" : r.hosts.some((id) => vsMode.oppCounts.get(id)) ? "has" : "none";
    }
    const been = (visits[r.key] ?? []).length > 0;
    const label = `${r.name} (${r.hosts.map((id) => league.teamById.get(id).name).join(" & ")})`;
    if (Math.hypot(p.x - p.x0, p.y - p.y0) > 3) {
      leaders.append(svg("line", { x1: p.x0, y1: p.y0, x2: p.x, y2: p.y }), svg("circle", { cx: p.x0, cy: p.y0, r: 3 }));
    }
    const g = svg("g", { class: `pin ${st}${been ? " been" : ""}`, transform: `translate(${p.x} ${p.y})`, tabindex: "0", role: "checkbox", "aria-checked": String(on), "aria-label": label, "data-key": r.key },
      svg("title", null), svg("circle", { r: 9, class: "dot" }));
    if (been) g.append(svg("circle", { r: 14, class: "ring" }));
    // A selected team's home: a big star in its colours, unlike every other pin.
    if (homeKeys.has(r.key)) {
      g.classList.add("home");
      const star = svg("path", { class: "home-star", d: STAR });
      const t = league.teamById.get(homeKeys.get(r.key));
      star.style.fill = t.colors[0];
      star.style.stroke = t.colors[1] ?? "#fff";
      g.append(svg("g", { class: "home-star-wrap" }, star));
    }
    const count=vsMode ? r.hosts.reduce((n,id)=>n+(vsMode.oppCounts.get(id)??0),0) : r.visits.length;
    g.querySelector("title").textContent = `${label}: ${count} ${includePlayed?"":"upcoming "}game${count === 1 ? "" : "s"}${been ? " · visited" : ""}`;
    if (on || homeKeys.has(r.key)) {
      const t = svg("text", { y: -16, "text-anchor": "middle" });
      const picked = vsMode ? r.hosts.filter((id) => vsMode.vs.has(id)) : [];
      const show = picked.length ? picked : r.hosts;
      // A selected pin says what it filters: "vs Broncos" (the team) or
      // "@ Broncos stadium" (games played there, whoever is playing).
      const teams = show.map((id) => league.teamById.get(id).name).join(" & ");
      t.textContent = on ? (vsMode ? `vs ${teams}` : `@ ${teams} stadium`) : show.join("/");
      g.append(t);
    }
    if (on) paintTeam(g, league.teamById.get((vsMode ? r.hosts.filter((id) => vsMode.vs.has(id)) : r.hosts)[0]));
    g.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      if (!vsMode) onToggle(r.key);
      else if (r.hosts.length === 1) vsMode.onToggle(r.hosts[0]);
      else showTile(g, chooser(league, [r], at, visits, vsMode, onToggle, includePlayed));
    });
    root.append(g);
    pins.push({ r, g, x: p.x, y: p.y });
  }
  for (const p of [...root.querySelectorAll(".pin.on")]) root.append(p); // selected on top

  // One tap handler for the whole map: find the pins near the finger. One
  // clear winner toggles straight away; pins too close to tell apart (the
  // Northeast on a phone) open a short list to pick from.
  root.addEventListener("click", (e) => {
    e.stopPropagation();
    const ctm = root.getScreenCTM();
    if (!ctm) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const scale = root.getBoundingClientRect().width / map.width; // screen px per map unit
    const near = pins
      .map((p) => ({ ...p, d: Math.hypot(p.x - pt.x, p.y - pt.y) * scale }))
      .filter((p) => p.d <= 28)
      .sort((a, b) => a.d - b.d);
    if (!near.length) { closeTile(); return; }
    const clear = near.length === 1 || near[1].d - near[0].d > 14;
    if (clear && !vsMode) { closeTile(); onToggle(near[0].r.key); return; }
    if (clear && near[0].r.hosts.length === 1) { closeTile(); vsMode.onToggle(near[0].r.hosts[0]); return; }
    // Close together, or a shared stadium (MetLife, SoFi) in "vs" mode: pick from a list.
    showTile(near[0].g, chooser(league, (clear ? near.slice(0, 1) : near.filter((p) => p.d - near[0].d <= 14).slice(0, 5)).map((p) => p.r), at, visits, vsMode, onToggle, includePlayed));
  });
  wrap.append(root);
  const legend = el("div", "tl-legend muted st-legend");
  legend.append(...[
    homeKeys.size ? el("span", null, el("b", "home-sw", "★"), homeKeys.size === 1 ? " Your team's home" : " Your teams' homes") : null,
    el("span", null, el("i", "pin-sw on"), " Selected"),
    el("span", null, el("i", "pin-sw has"), includePlayed ? " Matching games" : vsMode ? " Plays them in the future" : " Has upcoming games"),
    vsMode ? null : el("span", null, el("i", "pin-sw maybe"), " Maybe (standings)"),
    el("span", null, el("i", "pin-sw none"), " None scheduled"),
    el("span", null, el("i", "pin-sw been"), " Visited"),
    el("span", null, vsMode ? "Tap a team to see games against them; tap again to remove" : "Tap stadiums to filter; tap again to remove")].filter(Boolean));
  wrap.append(legend);
  return wrap;
}

/** Pick one of several close-together stadiums (or, in "vs" mode, their teams). */
function chooser(league, rows, at, visits, vsMode, onToggle, includePlayed) {
  const box = el("div", "st-chooser");
  box.append(el("p", "st-chooser-h", vsMode ? "Games vs which team?" : "Games at which stadium?"));
  const choice = (on, name, sub, extra, act) => {
    const b = el("button", `st-choice${on ? " on" : ""}`, el("span", "st-choice-name", name), el("span", "st-choice-sub muted", sub, extra), el("span", "st-choice-act", on ? "Remove" : "Filter"));
    b.type = "button";
    b.setAttribute("aria-pressed", String(on));
    b.addEventListener("click", () => { closeTile(); act(); });
    box.append(b);
    return b;
  };
  for (const r of rows) {
    const been = (visits[r.key] ?? []).length;
    const seen = been ? ` · Visited ${been}×` : "";
    if (vsMode) {
      for (const id of r.hosts) {
        const t = league.teamById.get(id);
        const n = vsMode.oppCounts.get(id) ?? 0;
        paintTeam(choice(vsMode.vs.has(id), `vs ${t.location} ${t.name}`, `${n} ${includePlayed?"":"upcoming "}game${n === 1 ? "" : "s"} · ${r.name}`, seen, () => vsMode.onToggle(id)), t);
      }
    } else {
      const hosts = r.hosts.map((id) => league.teamById.get(id).name).join(" & ");
      const b = choice(at.has(r.key), r.name, `Home of the ${hosts} · ${includePlayed && r.visits.length ? r.visits.length+(r.visits.length===1?" game":" games") : r.next ? `Next: ${nextText(r.next)}` : r.maybe.length ? `Maybe ${r.maybe[0].season}` : "None scheduled"}`, seen, () => onToggle(r.key));
      paintTeam(b, league.teamById.get(r.hosts[0]));
    }
  }
  return box;
}

const fmtDay = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const dayText = (date) => fmtDay.format(new Date(`${date}T12:00:00Z`));

/** The game at a stadium on a date, if the data has one. */
function gameAt(league, games, key, date) {
  return games.find((g) => g.date === date && (g.stadiumKey ?? stadiumMatch(league, g).key) === key) ?? null;
}

function gameText(league, g) {
  const t = (id) => g.teamNames?.[id] ?? league.teamById.get(id).name;
  const r = g.result;
  return isDecided(r) ? `${t(g.away)} ${r.away} @ ${t(g.home)} ${r.home}` : `${t(g.away)} @ ${t(g.home)}`;
}

/** "My visits": add the days you went, see them per stadium. */
function renderVisits(league, rows, visits, visitGames, onVisitsChange, facts = null, findVisitGames = null) {
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const keys = Object.keys(visits).filter((k) => byKey.has(k) && visits[k].length);
  const box = el("details", "st-visits sec sec-visits");
  box.open = sessionStorage.getItem("nfl-schedule:visits-open") === "1";
  box.addEventListener("toggle", () => sessionStorage.setItem("nfl-schedule:visits-open", box.open ? "1" : "0"));
  box.append(sectionSummary("⚑", "My Visits", `${keys.length} of ${rows.length} stadiums`));
  if (keys.length) box.append(signInNote() ?? "");

  // Add a visit: a button first; the fields show only after it is tapped, and
  // start empty so nothing is picked for you. Pick a stadium or a team, and the
  // day you went. A stadium with a game that day, or with no game near it,
  // saves right away. Otherwise the game closest to that day is shown to
  // confirm: a team needs one, a stadium offers it in place of the day typed.
  const adding = el("div", "st-visit-add");
  const open = el("button", "pchip ghost st-visit-open", "+ Add a visit");
  open.type = "button";
  open.setAttribute("aria-expanded", "false");
  const form = el("form", "st-visit-form");
  form.hidden = true;
  const pick = el("select");
  pick.required = true;
  pick.append(Object.assign(document.createElement("option"), { value: "", textContent: "Choose a stadium or team…", disabled: true, selected: true }));
  const stGroup = Object.assign(document.createElement("optgroup"), { label: "Stadiums" });
  for (const r of [...rows].sort((a, b) => a.name.localeCompare(b.name))) {
    stGroup.append(Object.assign(document.createElement("option"), { value: `s:${r.key}`, textContent: `${r.name} (${r.hosts.join("/")})` }));
  }
  const tmGroup = Object.assign(document.createElement("optgroup"), { label: "Teams (the game you saw)" });
  for (const t of [...league.teams].sort((a, b) => `${a.location} ${a.name}`.localeCompare(`${b.location} ${b.name}`))) {
    tmGroup.append(Object.assign(document.createElement("option"), { value: `t:${t.id}`, textContent: `${t.location} ${t.name}` }));
  }
  pick.append(stGroup, tmGroup);
  const day = Object.assign(document.createElement("input"), { type: "date", required: true });
  const add = el("button", "pchip on", "Add visit");
  add.type = "submit";
  const cancel = el("button", "pchip", "Cancel");
  cancel.type = "button";
  const label = (text, field, id) => {
    field.id = id;
    const l = el("label", "st-visit-label", text);
    l.htmlFor = id;
    return l;
  };
  const note = el("p", "st-visit-note muted");
  note.setAttribute("role", "status");
  const fields = el("div", "st-visit-fields",
    label("Stadium or team", pick, "st-visit-pick"), pick,
    label("Day you went", day, "st-visit-day"), day, note,
    el("div", "st-visit-form-btns", add, cancel));
  const confirm = el("div", "st-visit-confirm");
  confirm.hidden = true;
  const show = (on) => {
    form.hidden = !on;
    open.hidden = on;
    open.setAttribute("aria-expanded", String(on));
    if (on) pick.focus();
    else { form.reset(); fields.hidden = false; confirm.hidden = true; note.textContent = ""; open.focus(); }
  };
  open.addEventListener("click", () => show(true));
  cancel.addEventListener("click", () => show(false));
  form.append(el("div", "st-visit-form-title", "Add a visit"), fields, confirm);
  const save = (key, date) => { addVisit(key, date); onVisitsChange(); };
  const keyOf = (g) => g.stadiumKey ?? stadiumMatch(league, g).key;
  const daysApart = (a, b) => Math.round(Math.abs(Date.parse(a) - Date.parse(b)) / 864e5);
  /** Ask about one game: yes saves it; the other button does what `other` says. */
  const ask = (question, g, yesText, other) => {
    const r = byKey.get(keyOf(g));
    const yes = el("button", "pchip on", yesText);
    yes.type = "button";
    yes.addEventListener("click", () => save(r.key, g.date));
    const no = el("button", "pchip", other.text);
    no.type = "button";
    no.addEventListener("click", other.run);
    confirm.replaceChildren(
      el("div", "st-visit-label", question),
      el("div", "st-visit-game-pick",
        el("div", "st-visit-when", dayText(g.date)),
        el("div", "", gameText(league, g)),
        el("div", "muted", `${r.name} · ${r.city}`)),
      el("div", "st-visit-form-btns", yes, no));
    paintTeam(confirm.children[1], league.teamById.get(g.home));
    fields.hidden = true;
    confirm.hidden = false;
    yes.focus();
  };
  const back = () => { confirm.hidden = true; fields.hidden = false; pick.focus(); };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!pick.value || !day.value) return;
    const [kind, id] = pick.value.split(":");
    const date = day.value;
    note.textContent = "";
    add.disabled = true;
    let games = [];
    try { games = findVisitGames ? await findVisitGames(date) : visitGames; } catch { /* offline: no lookup */ }
    add.disabled = false;
    const near = (ok, span) => games
      .filter((g) => isDecided(g.date) && ok(g) && byKey.has(keyOf(g)) && daysApart(g.date, date) <= span)
      .sort((a, b) => daysApart(a.date, date) - daysApart(b.date, date))[0];
    if (kind === "s") {
      const g = near((g) => keyOf(g) === id, 3);
      if (!g || g.date === date) return save(id, date);
      return ask(`No NFL game at ${byKey.get(id).name} that day. Was it this one?`, g, "Yes, that game",
        { text: `No, keep ${dayText(date)}`, run: () => save(id, date) });
    }
    const t = league.teamById.get(id);
    const g = near((g) => g.home === id || g.away === id, 7);
    if (!g) {
      note.textContent = `No ${t.name} game at an NFL stadium within a week of ${dayText(date)}. Check the day, or pick the stadium instead.`;
      return;
    }
    ask(g.date === date ? "Is this the game?" : `Closest ${t.name} game to ${dayText(date)}. Is this it?`, g, "Yes, add it",
      { text: "No, go back", run: back });
  });
  adding.append(open, form);
  box.append(adding);

  // Every visit in the order it happened, with the game played there that day.
  const all = keys.flatMap((k) => visits[k].map((d) => ({ k, d }))).sort((a, b) => a.d.localeCompare(b.d) || a.k.localeCompare(b.k));
  // For "Copy list" (js/backup.js): one line per visit.
  listText.visits = () => all.map(({ k, d }) => {
    const r = byKey.get(k);
    const g = gameAt(league, visitGames, k, d);
    return `${dayText(d)} · ${r.name}, ${r.city}${g ? ` · ${gameText(league, g)}` : ""}`;
  });
  if (!keys.length) {
    box.append(el("p", "muted st-visit-empty", "Log the days you went to a stadium. They're saved in this browser only."));
    box.append(listTools());
    return box;
  }
  // Oldest or newest first; each visit keeps its number in the order it happened.
  const newest = localStorage.getItem("nfl-schedule:visits-order") === "desc";
  const sortBar = el("div", "st-mode st-visit-order", el("span", "muted", "Order:"));
  sortBar.setAttribute("role", "radiogroup");
  sortBar.setAttribute("aria-label", "Order visits");
  for (const [v, text] of [["asc", "Oldest first"], ["desc", "Newest first"]]) {
    const on = (v === "desc") === newest;
    const b = el("button", `pchip${on ? " on" : ""}`, text);
    b.type = "button";
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(on));
    b.addEventListener("click", () => {
      try { localStorage.setItem("nfl-schedule:visits-order", v); } catch { /* private mode */ }
      onVisitsChange();
    });
    sortBar.append(b);
  }
  const ol = el("ol", "st-visit-list");
  const numbered = all.map((v, i) => ({ ...v, n: i + 1 }));
  for (const { k, d, n } of newest ? numbered.reverse() : numbered) {
    const r = byKey.get(k);
    const g = gameAt(league, visitGames, k, d);
    const del = el("button", "st-visit-del", "×");
    del.type = "button";
    del.setAttribute("aria-label", `Remove visit to ${r.name} on ${d}`);
    del.addEventListener("click", () => { removeVisit(k, d); onVisitsChange(); });
    const host = r.hosts.map((id) => league.teamById.get(id).name).join(" & ");
    const li = el("li", "st-visit",
      el("div", "st-visit-text",
        el("div", "st-visit-when", dayText(d)),
        el("div", "st-name", r.name, el("span", "st-hosts", `${host} · ${r.city}`)),
        g ? gameButton(g, "st-visit-game", gameText(league, g)) : el("div", "st-visit-game muted", "No NFL game there that day"),
        factToggle(league, facts, r, { storeKey: `visit-${k}-${d}`, showTag: true })),
      del);
    li.dataset.n = n;
    paintTeam(li, league.teamById.get(r.hosts[0]));
    ol.append(li);
  }
  box.append(el("h4", "st-group", `Stadiums visited (${all.length})`), sortBar, ol, listTools());
  return box;
}
