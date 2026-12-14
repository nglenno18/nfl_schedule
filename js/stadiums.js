// Stadium filter: pick one or more stadiums (on the map or in the list) and
// the schedule narrows to every future game the selected teams play there.
//
// A stadium's key is its first home team's id (MetLife = "NYG", SoFi = "LAC"),
// which keeps links short: #...&at=GB,KC.
//
// Only decided details count. A projected game is at the home team's stadium
// (international games are assigned when each schedule comes out). A standings
// game whose home team isn't known yet only "maybe" happens at a stadium.

import { isDecided } from "./data.js";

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

/** Keep upcoming games at any of the stadium keys in `at` (maybes included). */
export function filterByStadium(league, games, at) {
  return games.filter((g) => {
    if (!isUpcoming(g)) return false;
    const m = stadiumMatch(league, g);
    return (m.key && at.has(m.key)) || m.maybe.some((k) => at.has(k));
  });
}

const order = (g) => `${g.season}-${g.date ?? "99"}-${String(g.week ?? 99).padStart(2, "0")}`;

/** Per stadium: upcoming games (and maybes) among the games given, soonest first. */
export function stadiumRows(league, games) {
  const rows = new Map([...allStadiums(league).values()].map((s) => [s.key, { ...s, visits: [], maybe: [] }]));
  for (const g of games.filter(isUpcoming)) {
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
 *          homeKeys: Set (home stadiums of the selected teams, labelled),
 *          lastSeason, onToggle(key), onClear() }
 */
export function renderStadiumPanel(league, opts) {
  const { rows, at, map, who, homeKeys, lastSeason, onToggle, onClear, results = [] } = opts;
  const box = el("details", "stadiums");
  box.open = at.size > 0 || sessionStorage.getItem("nfl-schedule:stadiums-open") !== "0";
  box.addEventListener("toggle", () => sessionStorage.setItem("nfl-schedule:stadiums-open", box.open ? "1" : "0"));

  const names = [...at].map((k) => rows.find((r) => r.key === k)?.name).filter(Boolean);
  box.append(el("summary", null,
    el("span", "st-title", "Stadiums"),
    el("span", "st-count", at.size
      ? `Every future game ${who} play at ${names.length <= 2 ? names.join(" and ") : `${names.length} stadiums`}`
      : `Tap stadiums to see every future game ${who} play there`)));

  // Map first, so it stays put while stadiums are tapped; the matches follow.
  if (map) box.append(renderMap(league, rows, at, map, homeKeys, onToggle));

  if (at.size) {
    const clear = el("button", "pchip ghost st-clear", "Show all stadiums");
    clear.type = "button";
    clear.addEventListener("click", onClear);
    // The matches right here, next to the map, so there's no scrolling to see them.
    const byKey = new Map(rows.map((r) => [r.key, r]));
    const sortedResults = [...results].sort((a, b) => order(a).localeCompare(order(b)));
    const ul = el("ul", "st-results");
    for (const g of sortedResults.slice(0, 25)) {
      const m = stadiumMatch(league, g);
      const where = m.key ? byKey.get(m.key).name : `maybe ${m.maybe.filter((k) => at.has(k)).map((k) => byKey.get(k).name).join(" / ")}`;
      const name = (side) => (typeof side === "string" ? league.teamById.get(side).name : `${league.divisionById.get(side.division).name} team`);
      ul.append(el("li", m.key ? null : "maybe", el("b", null, nextText(g)), ` · ${name(g.away)} @ ${name(g.home)} · `, el("span", "muted", where)));
    }
    if (sortedResults.length > 25) ul.append(el("li", "muted", `+ ${sortedResults.length - 25} more below`));
    if (!sortedResults.length) ul.append(el("li", "muted", `No upcoming games there through ${lastSeason}.`));
    box.append(el("p", "st-results-h", `${sortedResults.length} upcoming game${sortedResults.length === 1 ? "" : "s"}`), ul, clear);
  }


  // Collapsible list: the same choices as the map, with the next game there.
  const listBox = el("details", "st-listbox");
  listBox.open = sessionStorage.getItem("nfl-schedule:stadium-list-open") === "1";
  listBox.addEventListener("toggle", () => sessionStorage.setItem("nfl-schedule:stadium-list-open", listBox.open ? "1" : "0"));
  const withGames = rows.filter((r) => r.visits.length).length;
  listBox.append(el("summary", null, `Stadium list · ${withGames} of ${rows.length} on the schedule through ${lastSeason}`));
  const list = el("ol", "st-list");
  const sorted = [...rows].sort((a, b) => (a.next ? order(a.next) : "~").localeCompare(b.next ? order(b.next) : "~") || a.name.localeCompare(b.name));
  for (const r of sorted) {
    const tick = Object.assign(document.createElement("input"), { type: "checkbox", checked: at.has(r.key) });
    tick.setAttribute("aria-label", `Filter to ${r.name}`);
    tick.addEventListener("change", () => onToggle(r.key));
    const hosts = homeKeys.has(r.key) ? "Home" : r.hosts.map((id) => league.teamById.get(id).name).join(" & ");
    const when = r.next
      ? el("span", "st-next", `Next: ${nextText(r.next)}`, r.visits.length > 1 ? el("span", "muted", ` · ${r.visits.length} games through ${lastSeason}`) : null)
      : r.maybe.length
        ? el("span", "st-next maybe", `Maybe ${r.maybe[0].season} (depends on standings)`)
        : el("span", "st-next none", `None through ${lastSeason}`);
    list.append(el("li", `st-row${at.has(r.key) ? " on" : ""}`,
      el("label", "st-check", tick),
      el("div", "st-body",
        el("div", "st-name", r.name, el("span", "st-hosts", hosts)),
        el("div", "st-city muted", r.city),
        when)));
  }
  listBox.append(list);
  box.append(listBox);
  return box;
}

function renderMap(league, rows, at, map, homeKeys, onToggle) {
  const wrap = el("div", "st-map");
  const root = svg("svg", { viewBox: `0 0 ${map.width} ${map.height}`, role: "group", "aria-label": "Stadium map: tap a stadium to filter" });
  root.append(svg("path", { d: map.land, class: "land" }), svg("path", { d: map.borders, class: "borders" }));
  for (const r of rows) {
    const xy = map.stadiums[r.name];
    if (!xy) continue;
    const on = at.has(r.key);
    const st = on ? "on" : r.visits.length ? "has" : r.maybe.length ? "maybe" : "none";
    const label = `${r.name} (${r.hosts.map((id) => league.teamById.get(id).name).join(" & ")})`;
    const g = svg("g", { class: `pin ${st}`, transform: `translate(${xy[0]} ${xy[1]})`, tabindex: "0", role: "checkbox", "aria-checked": String(on), "aria-label": label },
      svg("title", null), svg("circle", { r: 22, class: "hit" }), svg("circle", { r: 9, class: "dot" }));
    g.querySelector("title").textContent = `${label}: ${r.visits.length} upcoming game${r.visits.length === 1 ? "" : "s"}`;
    if (on || homeKeys.has(r.key)) {
      const t = svg("text", { y: -16, "text-anchor": "middle" });
      t.textContent = r.hosts.join("/");
      g.append(t);
    }
    const toggle = (e) => { e.stopPropagation(); onToggle(r.key); };
    g.addEventListener("click", toggle);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(e); } });
    root.append(g);
  }
  for (const p of [...root.querySelectorAll(".pin.on")]) root.append(p); // selected on top
  wrap.append(root);
  const legend = el("div", "tl-legend muted st-legend");
  legend.append(
    el("span", null, el("i", "pin-sw on"), " Selected"),
    el("span", null, el("i", "pin-sw has"), " Has upcoming games"),
    el("span", null, el("i", "pin-sw maybe"), " Maybe (standings)"),
    el("span", null, el("i", "pin-sw none"), " None scheduled"),
    el("span", null, "Tap stadiums to filter; tap again to remove"));
  wrap.append(legend);
  return wrap;
}
