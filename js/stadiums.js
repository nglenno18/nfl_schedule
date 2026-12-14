// Stadium tracker: for one team, every NFL stadium and the next time the team
// plays there, so a fan following the team can plan to see them all.
//
// Only decided details count. A dated game gives a date; a projected season
// gives just the year; a standings game whose opponent isn't known yet only
// makes a stadium a "maybe". "Been there" ticks are kept in this browser.

import { isDecided } from "./data.js";
import { showTile } from "./timeline.js";

const STORE = "nfl-schedule:been";

function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c != null && c !== false) e.append(c);
  return e;
}

export function loadBeen() {
  try { return new Set(JSON.parse(localStorage.getItem(STORE) ?? "[]")); } catch { return new Set(); }
}
function saveBeen(set) {
  try { localStorage.setItem(STORE, JSON.stringify([...set])); } catch { /* private mode */ }
}

/** Every NFL stadium once, with the team(s) that call it home. */
export function allStadiums(league) {
  const byName = new Map();
  for (const t of league.teams) {
    const s = byName.get(t.stadium.name) ?? { name: t.stadium.name, city: t.stadium.city, hosts: [] };
    s.hosts.push(t.id);
    byName.set(s.name, s);
  }
  return byName;
}

/**
 * Where a game is played, when that's decided: its own venue, or the home
 * team's stadium once the season's schedule is out. Null for projected games
 * (international games are assigned at the schedule release) and for games
 * whose home team isn't known yet.
 */
export function stadiumOf(league, g) {
  if (isDecided(g.venue)) return g.venue.name;
  if (typeof g.home !== "string") return null;
  if (g.seasonStatus === "projected") return null;
  return league.teamById.get(g.home).stadium.name;
}

/** Same, but for projected seasons too: the stadium the formula expects. */
function expectedStadium(league, g) {
  if (isDecided(g.venue)) return g.venue.name;
  if (typeof g.home !== "string") return null;
  return league.teamById.get(g.home).stadium.name;
}

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Games still to come: not played, and not dated in the past. */
const upcoming = (g, today) => !isDecided(g.result) && !(isDecided(g.date) && g.date < today);

/**
 * One row per stadium for `teamId`, from upcoming games in `games`
 * (each tagged with season and seasonStatus), soonest first.
 */
export function stadiumRows(league, teamId, games) {
  const today = todayISO();
  const stadiums = allStadiums(league);
  const rows = new Map([...stadiums.values()].map((s) => [s.name, { ...s, visits: [], maybe: [] }]));
  const mine = games.filter((g) => (g.home === teamId || g.away === teamId) && upcoming(g, today));

  for (const g of mine) {
    const name = expectedStadium(league, g);
    if (name) {
      if (!rows.has(name)) rows.set(name, { name, city: g.venue?.city ?? "", hosts: [], visits: [], maybe: [], neutral: true });
      rows.get(name).visits.push(g);
    } else if (typeof g.home !== "string") {
      // Standings game at a team from this division, not known yet.
      for (const id of league.divisionById.get(g.home.division)?.teams ?? []) {
        rows.get(league.teamById.get(id).stadium.name).maybe.push(g);
      }
    }
  }
  const order = (g) => `${g.season}-${g.date ?? "99"}-${String(g.week ?? 99).padStart(2, "0")}`;
  for (const r of rows.values()) {
    r.visits.sort((a, b) => order(a).localeCompare(order(b)));
    r.maybe.sort((a, b) => order(a).localeCompare(order(b)));
    r.home = r.hosts.includes(teamId);
    r.next = r.visits[0] ?? null;
    r.nextMaybe = !r.next || (r.maybe[0] && r.maybe[0].season < r.next.season) ? r.maybe[0] ?? null : null;
    r.sortKey = r.next ? order(r.next) : r.nextMaybe ? `${order(r.nextMaybe)}~` : "~";
  }
  return [...rows.values()].sort((a, b) => a.sortKey.localeCompare(b.sortKey) || a.name.localeCompare(b.name));
}

const fmtDate = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

function nextText(g) {
  if (isDecided(g.date)) {
    const d = fmtDate.format(new Date(`${g.date}T12:00:00Z`));
    return isDecided(g.week) ? `${d} · Week ${g.week}` : d;
  }
  if (isDecided(g.week)) return `${g.season} · Week ${g.week}, date TBD`;
  return `${g.season} season, date TBD`;
}

/**
 * The tracker panel. `lastSeason` is the last season in the data, for the
 * "not on the schedule" line. onChange() runs after a "been there" tick.
 */
export function renderStadiums(league, teamId, rows, lastSeason, onChange, map) {
  const team = league.teamById.get(teamId);
  const been = loadBeen();
  const nflRows = rows.filter((r) => !r.neutral || r.next);
  const total = nflRows.filter((r) => !r.neutral).length;
  const seen = nflRows.filter((r) => !r.neutral && been.has(r.name)).length;

  const box = el("details", "stadiums");
  box.open = sessionStorage.getItem("nfl-schedule:stadiums-closed") !== "1";
  box.addEventListener("toggle", () => sessionStorage.setItem("nfl-schedule:stadiums-closed", box.open ? "0" : "1"));
  const bar = el("span", "st-bar", el("span", "st-fill"));
  bar.firstChild.style.width = `${(seen / total) * 100}%`;
  box.append(el("summary", null,
    el("span", "st-title", `Stadium tracker: follow the ${team.name}`),
    el("span", "st-count", `${seen} of ${total} stadiums seen`), bar));

  const hide = el("label", "toggle st-hide", Object.assign(document.createElement("input"), { type: "checkbox", checked: localStorage.getItem("nfl-schedule:hide-seen") !== "0" }), el("span", null, "Hide stadiums I've been to"));
  const list = el("ol", "st-list");
  const draw = () => {
    list.replaceChildren();
    for (const r of nflRows) {
      if (hide.firstChild.checked && been.has(r.name)) continue;
      const tick = Object.assign(document.createElement("input"), { type: "checkbox", checked: been.has(r.name) });
      tick.setAttribute("aria-label", `I've been to ${r.name}`);
      tick.addEventListener("change", () => {
        tick.checked ? been.add(r.name) : been.delete(r.name);
        saveBeen(been);
        onChange();
      });
      const hosts = r.home ? "Home" : r.neutral ? "Neutral site" : r.hosts.map((id) => league.teamById.get(id).name).join(" & ");
      const when = r.next
        ? el("span", "st-next", nextText(r.next), r.visits.length > 1 && !r.home ? el("span", "muted", ` · ${r.visits.length} visits through ${lastSeason}`) : null)
        : r.nextMaybe
          ? el("span", "st-next maybe", `Maybe ${r.nextMaybe.season}: depends on ${r.nextMaybe.season - 1} standings`)
          : el("span", "st-next none", `Not on the schedule through ${lastSeason}`);
      const li = el("li", `st-row${been.has(r.name) ? " seen" : ""}${r.home ? " home" : ""}`,
        el("label", "st-check", tick),
        el("div", "st-body",
          el("div", "st-name", r.name, el("span", "st-hosts", hosts)),
          el("div", "st-city muted", r.city),
          when));
      const open = el("button", "st-open", "When?");
      open.type = "button";
      open.setAttribute("aria-label", `When the ${team.name} play at ${r.name}`);
      open.addEventListener("click", (e) => { e.stopPropagation(); showTile(open, stadiumCard(league, team, r, been, lastSeason, onChange)); });
      li.append(open);
      list.append(li);
    }
  };
  hide.firstChild.addEventListener("change", () => {
    localStorage.setItem("nfl-schedule:hide-seen", hide.firstChild.checked ? "1" : "0");
    draw();
  });
  draw();
  if (map) box.append(renderMap(league, team, nflRows, been, lastSeason, map, onChange));

  // The list sits under the map, folded away until wanted.
  const togo = nflRows.filter((r) => !r.neutral && !been.has(r.name)).length;
  const listBox = el("details", "st-listbox");
  listBox.open = sessionStorage.getItem("nfl-schedule:stadium-list-open") === "1";
  listBox.addEventListener("toggle", () => sessionStorage.setItem("nfl-schedule:stadium-list-open", listBox.open ? "1" : "0"));
  listBox.append(
    el("summary", null, `Stadium list · ${togo} to go${seen ? `, ${seen} seen` : ""}`),
    el("p", "muted st-note", `Next time the ${team.name} play at each stadium, soonest first. Projected seasons give the year only; international games are assigned when each schedule comes out. Tick a stadium once you've been: it drops off this list, turns green on the map, and its games fade on the timeline. Ticks are saved in this browser.`),
    hide, list);
  box.append(listBox);
  return box;
}

// ---- map -------------------------------------------------------------------

const SVGNS = "http://www.w3.org/2000/svg";
function svg(tag, attrs, ...children) {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs ?? {})) e.setAttribute(k, v);
  for (const c of children) if (c) e.append(c);
  return e;
}

/** A stadium's marker state, for its colour. */
function status(r, been) {
  if (r.home) return "home";
  if (been.has(r.name)) return "seen";
  if (r.next && (isDecided(r.next.date) || isDecided(r.next.week))) return "dated";
  if (r.next) return "projected";
  if (r.nextMaybe) return "maybe";
  return "none";
}

const STATUS_TEXT = {
  home: "Home stadium",
  seen: "Been there",
  dated: "Next visit is dated",
  projected: "Visit planned, date TBD",
  maybe: "Maybe (standings)",
  none: "No visit through",
};

function renderMap(league, team, rows, been, lastSeason, map, onChange) {
  const wrap = el("div", "st-map");
  const root = svg("svg", { viewBox: `0 0 ${map.width} ${map.height}`, role: "img", "aria-label": `Map of NFL stadiums for the ${team.name}` });
  root.append(svg("path", { d: map.land, class: "land" }), svg("path", { d: map.borders, class: "borders" }));
  // Draw far-off stadiums first so the soonest ones sit on top.
  for (const r of [...rows].reverse()) {
    const xy = map.stadiums[r.name];
    if (!xy) continue;
    const st = status(r, been);
    const label = `${r.name} (${r.hosts.map((id) => league.teamById.get(id).name).join(" & ")})`;
    const g = svg("g", { class: `pin ${st}`, transform: `translate(${xy[0]} ${xy[1]})`, tabindex: "0", role: "button", "aria-label": label },
      svg("title", null), svg("circle", { r: 22, class: "hit" }), svg("circle", { r: r.home ? 11 : 9, class: "dot" }));
    g.querySelector("title").textContent = label;
    if (r.home || st === "dated") g.append(svg("text", { y: -15, "text-anchor": "middle" }));
    if (g.querySelector("text")) g.querySelector("text").textContent = r.hosts.join("/");
    const open = (e) => { e.stopPropagation(); showTile(g, stadiumCard(league, team, r, been, lastSeason, onChange)); };
    g.addEventListener("click", open);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(e); } });
    root.append(g);
  }
  wrap.append(root);
  const legend = el("div", "tl-legend muted st-legend");
  for (const k of ["home", "dated", "projected", "maybe", "none", "seen"]) {
    legend.append(el("span", null, el("i", `pin-sw ${k}`), ` ${STATUS_TEXT[k]}${k === "none" ? ` ${lastSeason}` : ""}`));
  }
  legend.append(el("span", null, "Tap a stadium"));
  wrap.append(legend);
  return wrap;
}

/** Tile content: every upcoming game for this team at this stadium. */
function stadiumCard(league, team, r, been, lastSeason, onChange) {
  const card = el("article", "game st-card");
  const hosts = r.home ? `${team.name} home` : r.hosts.map((id) => league.teamById.get(id).name).join(" & ");
  card.append(el("div", "matchup", el("span", "team", r.name)), el("div", "meta", el("span", null, r.city), el("span", "chip", hosts)));
  // Tick it right here, from the map.
  if (!r.home) {
    const on = been.has(r.name);
    const b = el("button", `pchip st-been-btn${on ? " on" : ""}`, on ? "✓ Been here" : "Mark as been here");
    b.type = "button";
    b.setAttribute("aria-pressed", String(on));
    b.addEventListener("click", () => {
      on ? been.delete(r.name) : been.add(r.name);
      saveBeen(been);
      onChange?.();
    });
    card.append(b);
  }
  const list = el("ul", "st-visits");
  const LIMIT = 12;
  for (const g of r.visits.slice(0, LIMIT)) {
    const opp = g.home === team.id ? g.away : g.home;
    const vs = typeof opp === "string" ? `${g.home === team.id ? "vs" : "@"} ${league.teamById.get(opp).name}` : "";
    list.append(el("li", null, el("b", null, nextText(g)), vs ? ` · ${vs}` : null));
  }
  if (r.visits.length > LIMIT) list.append(el("li", "muted", `+ ${r.visits.length - LIMIT} more through ${lastSeason}`));
  for (const g of r.maybe) {
    const div = league.divisionById.get(g.home.division).name;
    list.append(el("li", "maybe", el("b", null, `Maybe ${g.season}`), ` · if ${r.hosts.map((id) => league.teamById.get(id).name).join(" or ")} finish in the same place in the ${div} as the ${team.name} do in theirs in ${g.season - 1}`));
  }
  if (!list.childElementCount) list.append(el("li", "none", `The ${team.name} don't play here through ${lastSeason}.`));
  card.append(el("p", "st-visits-h muted", r.home ? "Upcoming home games" : `When the ${team.name} play here`), list);
  return card;
}
