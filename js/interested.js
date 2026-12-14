// "Trip ideas": games you might travel to, marked with a star on any game
// card and shown on a map and in date order under "Trip ideas".
// Kept in this browser (localStorage), like My visits.
//
// Stored as [{ id, season, home, away }]. A projected game's id changes once
// the NFL releases the real schedule ("2027-REG-AFC-E-same-DEN" becomes
// "2027-REG-BUF-DEN"), so the teams are kept too and used to find it again.

import { isDecided, sideLabel } from "./data.js";
import { paintTeam } from "./colors.js";

const KEY = "nfl-schedule:interested";
const OPEN = "nfl-schedule:interested-open";

function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c != null && c !== false) e.append(c);
  return e;
}

export function loadInterested() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((e) => e && typeof e.id === "string") : [];
  } catch {
    return [];
  }
}

function save(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* private mode */ }
}

export const isInterested = (g) => loadInterested().some((e) => e.id === g.id);

/** Star or unstar a game. Returns true when it is now starred. */
export function toggleInterested(g) {
  const list = loadInterested();
  const on = !list.some((e) => e.id === g.id);
  save(on ? [...list, { id: g.id, season: g.season ?? Number(g.id.slice(0, 4)), home: g.home, away: g.away }] : list.filter((e) => e.id !== g.id));
  document.dispatchEvent(new CustomEvent("interested-change"));
  return on;
}

function removeEntry(id) {
  save(loadInterested().filter((e) => e.id !== id));
  document.dispatchEvent(new CustomEvent("interested-change"));
}

/** Seasons that hold starred games, so app.js can load them. */
export const interestedSeasons = () => [...new Set(loadInterested().map((e) => e.season))];

// A saved side still fits a game's side: the same team, or a team in the
// division a standings slot names (or the reverse, once a slot is filled).
function sideFits(league, saved, side) {
  if (typeof saved === "string" && typeof side === "string") return saved === side;
  if (typeof saved !== "string" && typeof side !== "string") return saved.division === side.division && saved.finish === side.finish;
  const team = typeof saved === "string" ? saved : side;
  const slot = typeof saved === "string" ? side : saved;
  return league.teamById.get(team)?.division === slot.division;
}

/**
 * The starred games found in `games` (games of the starred seasons), in date
 * order. Entries whose game id changed are found by their teams and saved
 * under the new id.
 */
export function interestedGames(league, games) {
  const list = loadInterested();
  const byId = new Map(games.map((g) => [g.id, g]));
  let changed = false;
  const found = [];
  for (const e of list) {
    let g = byId.get(e.id);
    if (!g) {
      g = games.find((x) => x.season === e.season && !found.includes(x) && sideFits(league, e.home, x.home) && sideFits(league, e.away, x.away));
      if (g) { Object.assign(e, { id: g.id, home: g.home, away: g.away }); changed = true; }
    }
    if (g && !found.includes(g)) found.push(g);
  }
  if (changed) save(list);
  return found.sort((a, b) => a.season - b.season || stamp(a) - stamp(b) || a.id.localeCompare(b.id));
}

function stamp(g) {
  if (isDecided(g.kickoff)) return new Date(g.kickoff).getTime();
  if (isDecided(g.date)) return new Date(`${g.date}T12:00:00Z`).getTime();
  return Infinity; // no date yet: after the dated games of its season
}

/** The star button that goes on a game card. */
export function starButton(g) {
  const b = el("button", "star");
  b.type = "button";
  const paint = (on) => {
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.textContent = on ? "★ Trip idea" : "☆ Trip idea";
  };
  paint(isInterested(g));
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    const on = toggleInterested(g);
    paint(on);
    // Mark the game's cells in any timeline on the page.
    document.querySelectorAll(`[data-game="${CSS.escape(g.id)}"]`).forEach((c) => c.classList.toggle("int", on));
  });
  return b;
}

// ---- the list --------------------------------------------------------------

const fmtDay = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
const fmtDayUTC = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const fmtTime = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", timeZoneName: "short" });

function whenText(g) {
  if (isDecided(g.kickoff)) {
    const d = new Date(g.kickoff);
    return `${fmtDay.format(d)} · ${fmtTime.format(d)}`;
  }
  if (isDecided(g.date)) return fmtDayUTC.format(new Date(`${g.date}T12:00:00Z`));
  return null;
}

const shortName = (league, side) => (typeof side === "string" ? league.teamById.get(side)?.name ?? side : sideLabel(league, side));

const SVGNS = "http://www.w3.org/2000/svg";
function svg(tag, attrs, ...children) {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs ?? {})) e.setAttribute(k, v);
  for (const c of children) if (c != null) e.append(c);
  return e;
}

/** Where a game is: { name, city, key } (key = stadium key for one of the 30), or null if not known yet. */
function placeOf(league, g, homeKey) {
  if (isDecided(g.venue)) return { name: g.venue.name, city: g.venue.city, key: null };
  if (typeof g.home !== "string") return null;
  const st = league.teamById.get(g.home).stadium;
  return { name: st.name, city: st.city, key: homeKey(league, g.home) };
}

/**
 * "Trip ideas": starred games on a map (numbered gold pins, visited
 * stadiums in gray) and as team-color cards in date order, grouped by season.
 * `games` comes from interestedGames().
 */
export function renderInterested(league, games, { today, map, visits = {}, homeKey }) {
  const box = el("details", "int-box");
  box.open = sessionStorage.getItem(OPEN) === "1";
  box.addEventListener("toggle", () => sessionStorage.setItem(OPEN, box.open ? "1" : "0"));
  box.append(el("summary", null, `★ Trip ideas · ${games.length}`));

  if (!games.length) {
    box.append(el("p", "muted", "Tap any game, then ☆ Trip idea, to keep it here. Projected games work too: they keep their place once the NFL sets the date."));
    return box;
  }

  const been = (key) => !!key && (visits[key] ?? []).length > 0;
  const items = games.map((g, i) => ({ g, n: i + 1, place: placeOf(league, g, homeKey), past: isDecided(g.result) || (isDecided(g.date) && g.date < today) }));

  // Quick tallies: games, stadiums, and stadiums you haven't been to.
  const keys = new Set(items.map((it) => it.place?.key).filter(Boolean));
  const fresh = [...keys].filter((k) => !been(k)).length;
  const stats = el("div", "int-stats",
    el("span", "int-stat", `★ ${games.length} game${games.length === 1 ? "" : "s"}`),
    el("span", "int-stat", `${keys.size} stadium${keys.size === 1 ? "" : "s"}`));
  if (fresh) stats.append(el("span", "int-stat new", `${fresh} new to you`));
  box.append(stats);

  if (map) box.append(tripMap(league, items, map, visits));

  box.append(tripCalendar(league, items, been, today));
  return box;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "YYYY-MM" a game falls in, in the viewer's time zone when the kickoff is known. */
function monthOf(g) {
  if (isDecided(g.kickoff)) {
    const d = new Date(g.kickoff);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }
  return isDecided(g.date) ? g.date.slice(0, 7) : null;
}

/** One trip card, sized for a calendar column. */
function tripCard(league, { g, n, place, past }, been) {
  const card = el("div", `int-card${past ? " past" : ""}`);
  if (place && !isDecided(g.venue)) paintTeam(card, league.teamById.get(g.home));
  const when = whenText(g) ?? (isDecided(g.week) ? `Week ${g.week} · date TBD` : "Date not set yet");
  const r = g.result;
  const matchup = `${shortName(league, g.away)} @ ${shortName(league, g.home)}`;
  const score = isDecided(r) ? ` · ${r.away}–${r.home}${r.overtime ? " OT" : ""}` : "";
  const del = el("button", "int-del", "×");
  del.type = "button";
  del.setAttribute("aria-label", `Remove ${matchup}`);
  del.addEventListener("click", () => removeEntry(g.id));
  const band = el("div", "int-band", el("span", "int-num", String(n)), el("b", null, place ? place.name : "Stadium depends on the standings"), del);
  const tag = place?.key ? el("span", `int-badge ${been(place.key) ? "been" : "new"}`, been(place.key) ? "✓ Been here" : "New stadium") : null;
  card.append(band, el("div", "int-body",
    el("div", "int-matchup", matchup + score),
    el("div", "int-when", when),
    place?.city ? el("div", "int-when", place.city) : null,
    tag));
  return card;
}

/**
 * The calendar: seasons side by side, swiped sideways. A season with dates
 * gets a column for each month that holds a trip; a projected season has no dates yet, so its trips share one
 * "date not set yet" column until the NFL releases the schedule.
 */
function tripCalendar(league, items, been, today) {
  const seasons = [...new Set(items.map((it) => it.g.season))];
  const nowMonth = today.slice(0, 7);
  const jump = el("div", "int-years");
  const track = el("div", "int-track");
  const scroller = el("div", "int-cal", track);
  const blocks = new Map();

  for (const season of seasons) {
    const its = items.filter((it) => it.g.season === season);
    const dated = its.filter((it) => monthOf(it.g));
    const undated = its.filter((it) => !monthOf(it.g));
    const projected = its[0].g.seasonStatus === "projected";
    const block = el("div", "int-season-block");
    block.append(el("div", "int-season-h", `${season} season${projected ? " · projected" : ""}`));
    const cols = el("div", "int-cols");

    if (dated.length) {
      // Only the months that hold a trip.
      const months = [...new Set(dated.map((it) => monthOf(it.g)))].sort();
      for (const m of months) {
        const col = el("div", `int-col${m === nowMonth ? " now" : ""}`);
        col.dataset.month = m;
        col.append(el("div", "int-col-h", MONTHS[Number(m.slice(5)) - 1], el("small", null, m === nowMonth ? "Now" : m.slice(0, 4))));
        const slot = el("div", "int-slot");
        for (const it of dated.filter((it) => monthOf(it.g) === m)) slot.append(tripCard(league, it, been));
        col.append(slot);
        cols.append(col);
      }
    }
    if (undated.length) {
      const col = el("div", "int-col tbd");
      col.append(el("div", "int-col-h", dated.length ? "Date TBD" : `Sep ${season} – Jan ${season + 1}`, el("small", null, dated.length ? "" : "Dates out ~May")));
      const slot = el("div", "int-slot row");
      for (const it of undated) slot.append(tripCard(league, it, been));
      col.append(slot);
      cols.append(col);
    }
    block.append(cols);
    track.append(block);
    blocks.set(season, block);

    const b = el("button", "pchip", `${season} · ${its.length}`);
    b.type = "button";
    b.addEventListener("click", () => {
      scroller.scrollTo({ left: block.offsetLeft - track.offsetLeft, behavior: "smooth" });
      jump.querySelectorAll(".pchip").forEach((x) => x.classList.toggle("on", x === b));
    });
    jump.append(b);
  }

  // Start at the first trip still to come (or the current month), not at the oldest one.
  requestAnimationFrame(() => {
    const next = items.find((it) => !it.past);
    const block = next ? blocks.get(next.g.season) : null;
    if (!block) return;
    const m = monthOf(next.g);
    const target = (m && block.querySelector(`[data-month="${m}"]`)) || block;
    scroller.scrollLeft = Math.max(0, target.offsetLeft - track.offsetLeft - 8);
    jump.querySelectorAll(".pchip")[seasons.indexOf(next.g.season)]?.classList.add("on");
  });

  const wrap = el("div", "int-cal-wrap", jump, scroller);
  if (seasons.length > 1 || items.length > 2) wrap.append(el("p", "muted int-hint", "Swipe sideways through the seasons, or tap a year to jump."));
  return wrap;
}

/** The map: a numbered gold star per stadium with trip ideas, visited stadiums in gray. */
function tripMap(league, items, map, visits) {
  const root = svg("svg", { viewBox: `0 0 ${map.width} ${map.height}`, role: "img", "aria-label": "Map of your trip ideas" });
  root.append(svg("path", { d: map.land, class: "land" }), svg("path", { d: map.borders, class: "borders" }));
  const at = (name) => map.stadiums[name];
  const nameOfKey = (key) => league.teamById.get(key).stadium.name;

  // Visited stadiums first, underneath.
  for (const key of Object.keys(visits)) {
    if (!(visits[key] ?? []).length || !league.teamById.get(key)) continue;
    const p = at(nameOfKey(key));
    if (p) root.append(svg("circle", { class: "int-been", cx: p[0], cy: p[1], r: 11 }));
  }
  // One pin per stadium, carrying every trip number there.
  const byPlace = new Map();
  for (const it of items) {
    if (!it.place || !at(it.place.name)) continue;
    const list = byPlace.get(it.place.name) ?? [];
    list.push(it);
    byPlace.set(it.place.name, list);
  }
  for (const [name, its] of byPlace) {
    const [x, y] = at(name);
    const label = its.length > 2 ? `${its[0].n}+` : its.map((it) => it.n).join(",");
    const r = 20 + Math.max(0, label.length - 1) * 5;
    const pin = svg("g", { class: `int-pin${its.every((it) => it.past) ? " past" : ""}`, transform: `translate(${x} ${y})` },
      svg("title", null, `${name}: ${its.map((it) => `${it.n}. ${shortName(league, it.g.away)} @ ${shortName(league, it.g.home)}`).join("; ")}`),
      svg("circle", { r }),
      svg("text", null, label));
    root.append(pin);
  }
  const wrap = el("div", "int-map", root);
  wrap.append(el("div", "int-legend muted",
    el("span", null, el("i", "sw gold"), "Trip idea"),
    el("span", null, el("i", "sw gray"), "Stadium you've visited")));
  return wrap;
}
