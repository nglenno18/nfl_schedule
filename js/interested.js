import { gameButton } from "./game-open.js";
// "Game Plan": games you might travel to, marked with a ticket on any game
// card and shown on a calendar under "Game Plan", below My visits.
// Kept in this browser (localStorage), like My visits.
//
// Stored as [{ id, season, home, away }]. A projected game's id changes once
// the NFL releases the real schedule ("2027-REG-AFC-E-same-DEN" becomes
// "2027-REG-BUF-DEN"), so the teams are kept too and used to find it again.

import { localStorage, sessionStorage } from "./storage.js";

import { isDecided, sideLabel } from "./data.js";
import { paintTeam } from "./colors.js";
import { listTools, listText } from "./backup.js";
import { sectionSummary, ticketIcon } from "./section.js";
import { sharedView } from "./shared.js";
import { signInNote } from "./account.js";

const KEY = "nfl-schedule:interested";
const OPEN = "nfl-schedule:interested-open";

function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c != null && c !== false) e.append(c);
  return e;
}

/** The Game Plan on show: a shared view's while one is open (js/shared.js), else yours. */
export function loadInterested() {
  const s = sharedView();
  return s ? structuredClone(s.plan) : loadOwnInterested();
}

export function saveInterested(list) {
  const s = sharedView();
  if (s) { s.plan = list; return; } // a shared view is never saved
  saveOwnInterested(list);
}

/** Your own Game Plan, kept in this browser, whatever is on show. */
export function loadOwnInterested() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((e) => e && typeof e.id === "string") : [];
  } catch {
    return [];
  }
}

export function saveOwnInterested(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* private mode */ }
  document.dispatchEvent(new CustomEvent("lists-saved", { detail: { kind: "plan" } })); // account.js syncs it when signed in
}

export const isInterested = (g) => loadInterested().some((e) => e.id === g.id);

/** Star or unstar a game. Returns true when it is now starred. */
export function toggleInterested(g) {
  // A shared view's Game Plan can't be changed: say so (js/app.js) and keep the star as it was.
  if (sharedView()) { document.dispatchEvent(new CustomEvent("shared-locked")); return isInterested(g); }
  const list = loadInterested();
  const on = !list.some((e) => e.id === g.id);
  saveInterested(on ? [...list, { id: g.id, season: g.season ?? Number(g.id.slice(0, 4)), home: g.home, away: g.away }] : list.filter((e) => e.id !== g.id));
  document.dispatchEvent(new CustomEvent("interested-change"));
  return on;
}

function removeEntry(id) {
  if (sharedView()) { document.dispatchEvent(new CustomEvent("shared-locked")); return; }
  saveInterested(loadInterested().filter((e) => e.id !== id));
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
    // A dated playoff result must never resolve to a regular-season rematch.
    if (!g && !/^\d{4}-\d{2}-\d{2}-/.test(e.id)) {
      g = games.find((x) => x.type!=="POST" && x.season === e.season && !found.includes(x) && sideFits(league, e.home, x.home) && sideFits(league, e.away, x.away));
      if (g) { Object.assign(e, { id: g.id, home: g.home, away: g.away }); changed = true; }
    }
    if (g && !found.includes(g)) found.push(g);
  }
  if (changed) saveInterested(list);
  return found.sort((a, b) => a.season - b.season || stamp(a) - stamp(b) || a.id.localeCompare(b.id));
}

function stamp(g) {
  if (isDecided(g.kickoff)) return new Date(g.kickoff).getTime();
  if (isDecided(g.date)) return new Date(`${g.date}T12:00:00Z`).getTime();
  return Infinity; // no date yet: after the dated games of its season
}

/** The Game Plan button that goes on a game card (class "star" from when it was a star). */
export function starButton(g) {
  const b = el("button", "star");
  b.type = "button";
  const paint = (on) => {
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.replaceChildren(ticketIcon(), on ? " In Game Plan" : " Add to Game Plan");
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

/** Convex hull of points [[x, y], ...] (monotone chain). */
function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const out = [];
    for (const q of list) {
      while (out.length >= 2 && cross(out.at(-2), out.at(-1), q) <= 0) out.pop();
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return [...half(p), ...half([...p].reverse())];
}

const pinAt = (pin) => (pin.getAttribute("transform").match(/translate\(([-\d.]+)[ ,]([-\d.]+)\)/) ?? []).slice(1).map(Number);

/**
 * Light up a trip on the stadium map: its gold number (as on the card) on its
 * stadium, and for a standings game, a shaded region around the stadiums of
 * the division the opponent comes from (`region`: their stadium keys). When
 * that opponent hosts, each of those stadiums gets the number, dashed.
 * Nothing given clears it.
 */
/** Fold up the stadium card and games list under the map (they stay expandable). */
function collapseMapPicks() {
  document.querySelectorAll(".sf-picked details[open], .st-results-box[open]").forEach((d) => { d.open = false; });
}

function highlightPin(key, { region = [], num = "", reveal = false } = {}) {
  document.querySelectorAll(".st-map .pin.trip-hi, .st-map .pin.trip-maybe").forEach((p) => {
    p.classList.remove("trip-hi", "trip-maybe");
    p.querySelectorAll(".trip-ring, .trip-badge").forEach((x) => x.remove());
  });
  document.querySelectorAll(".st-map .trip-region").forEach((r) => r.remove());
  const pinOf = (k) => document.querySelector(`.st-map .pin[data-key="${CSS.escape(k)}"]`);
  const badge = (pin, maybe) => {
    const g = document.createElementNS(SVGNS, "g");
    g.setAttribute("class", `trip-badge${maybe ? " maybe" : ""}`);
    const c = document.createElementNS(SVGNS, "circle");
    c.setAttribute("r", "13");
    const t = document.createElementNS(SVGNS, "text");
    t.textContent = num;
    g.append(c, t);
    pin.append(g);
    pin.parentNode.append(pin); // draw it on top of its neighbours
  };
  const shown = [];

  const area = region.map(pinOf).filter(Boolean);
  if (area.length) {
    const root = area[0].ownerSVGElement;
    const pts = hull([...new Map(area.map((p) => [p.dataset.key, pinAt(p)])).values()]);
    const shape = document.createElementNS(SVGNS, "path");
    shape.setAttribute("class", "trip-region");
    shape.setAttribute("d", `M${pts.map((q) => q.join(",")).join("L")}Z`);
    root.querySelector(".borders").after(shape);
    for (const p of area) {
      p.classList.add("trip-maybe");
      if (!key) badge(p, true); // the game could be at any of these
      else {
        const ring = document.createElementNS(SVGNS, "circle");
        ring.setAttribute("class", "trip-ring maybe");
        ring.setAttribute("r", "17");
        p.prepend(ring);
      }
      shown.push(p);
    }
  }
  const pin = key ? pinOf(key) : null;
  if (pin) {
    pin.classList.add("trip-hi");
    badge(pin, false);
    shown.push(pin);
  }
  if (reveal && shown.length) {
    const map = shown[0].closest(".st-map");
    const r = map.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) map.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

/** Where a game is: { name, city, key } (key = stadium key for one of the 30), or null if not known yet. */
function placeOf(league, g, homeKey) {
  if (isDecided(g.venue)) return { name: g.venue.name, city: g.venue.city, key: null };
  if (typeof g.home !== "string") return null;
  const st = league.teamById.get(g.home).stadium;
  return { name: st.name, city: st.city, key: homeKey(league, g.home) };
}

/**
 * "Game Plan": starred games as team-color cards on a calendar you swipe
 * sideways, shown under My visits. Tapping a trip, or scrolling it into
 * view, lights up its stadium on the stadium map. `games` comes from interestedGames().
 */
export function renderInterested(league, games, { today, visits = {}, homeKey, focusKey = null }) {
  const box = el("details", "int-box sec sec-plan");
  box.open = sessionStorage.getItem(OPEN) === "1";
  box.addEventListener("toggle", () => sessionStorage.setItem(OPEN, box.open ? "1" : "0"));
  box.append(sectionSummary(ticketIcon(), "Game Plan", games.length
    ? `${games.length} game${games.length === 1 ? "" : "s"} · Add more from the Timeline`
    : "Add a game to your Game Plan from the Timeline"));
  // Opening it folds up what sits between the map and the plan, then brings
  // the map to the top so both fit on one phone screen.
  box.querySelector("summary").addEventListener("click", () => {
    if (box.open) return; // it is closing
    collapseMapPicks();
    requestAnimationFrame(() => box.closest(".stadiums")?.querySelector(".st-map")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  });

  if (games.length) box.append(signInNote() ?? "");
  if (!games.length) {
    box.append(el("p", "muted", "Tap any game, then Add to Game Plan, to keep it here. Projected games work too: they keep their place once the NFL sets the date."));
    box.append(toolbar(league, [], homeKey));
    return box;
  }

  const been = (key) => !!key && (visits[key] ?? []).length > 0;
  const items = games.map((g, i) => ({ g, n: i + 1, place: placeOf(league, g, homeKey), past: isDecided(g.result) || (isDecided(g.date) && g.date < today) }));

  // Quick tallies: games, stadiums, and stadiums you haven't been to.
  const keys = new Set(items.map((it) => it.place?.key).filter(Boolean));
  const fresh = [...keys].filter((k) => !been(k)).length;
  const stats = el("div", "int-stats",
    el("span", "int-stat", ticketIcon(), ` ${games.length} game${games.length === 1 ? "" : "s"}`),
    el("span", "int-stat", `${keys.size} stadium${keys.size === 1 ? "" : "s"}`));
  if (fresh) stats.append(el("span", "int-stat new", `${fresh} new to you`));
  box.append(stats);


  box.append(tripCalendar(league, items, been, today, homeKey, focusKey));
  box.append(toolbar(league, items, homeKey));
  return box;
}

/** One game as a plain line of text: when · matchup · where. */
function gameLine(league, { g, place }) {
  const slotName = (side) => `${league.divisionById.get(side.division)?.name ?? side.division} team`;
  const name = (side) => (typeof side === "string" ? shortName(league, side) : slotName(side));
  const when = whenText(g) ?? (isDecided(g.week) ? `${g.season} Week ${g.week}, date TBD` : `${g.season} season, date not set yet`);
  const where = place ? [place.name, place.city].filter(Boolean).join(", ") : typeof g.home !== "string" ? `${slotName(g.home).replace(/ team$/, "")} stadium, TBD` : "Stadium TBD";
  const r = g.result;
  const score = isDecided(r) ? ` (${r.away}–${r.home}${r.overtime ? " OT" : ""})` : "";
  return `${when} · ${name(g.away)} @ ${name(g.home)}${score} · ${where}`;
}

/** The copy buttons (js/backup.js); Copy list includes this list's games. */
function toolbar(league, items) {
  listText.plan = () => items.map((it) => gameLine(league, it));
  return listTools();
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
function tripCard(league, { g, n, place, past }, been, homeKey) {
  const card = el("div", `int-card${past ? " past" : ""}`);
  if (place && !isDecided(g.venue)) paintTeam(card, league.teamById.get(g.home));
  const slotSide = [g.home, g.away].find((x) => typeof x !== "string");
  const region = slotSide ? [...new Set((league.divisionById.get(slotSide.division)?.teams ?? []).map((id) => homeKey(league, id)))] : [];
  card.dataset.num = n;
  if (place?.key) card.dataset.key = place.key;
  if (region.length) card.dataset.region = region.join(",");
  if (place?.key || region.length) {
    card.dataset.pin = "1";
    card.tabIndex = 0;
    card.title = "Show on the map";
  }
  const when = whenText(g) ?? (isDecided(g.week) ? `Week ${g.week} · date TBD` : "Date not set yet");
  const r = g.result;
  // A standings game's opponent isn't known yet: name the division and who it could be.
  const slotName = (side) => `${league.divisionById.get(side.division)?.name ?? side.division} team`;
  const name = (side) => (typeof side === "string" ? shortName(league, side) : slotName(side));
  const matchup = `${name(g.away)} @ ${name(g.home)}`;
  const score = isDecided(r) ? ` · ${r.away}–${r.home}${r.overtime ? " OT" : ""}` : "";
  const slot = [g.home, g.away].find((x) => typeof x !== "string");
  const known = [g.home, g.away].find((x) => typeof x === "string");
  let maybe = null;
  if (slot) {
    const ids = league.divisionById.get(slot.division)?.teams ?? [];
    const finish = known && slot.finish === "same" ? `Same finish as the ${league.teamById.get(known).name}` : "Decided by the standings";
    const chips = el("div", "int-opps");
    for (const id of ids) {
      const chip = el("span", "int-opp", league.teamById.get(id).name);
      paintTeam(chip, league.teamById.get(id));
      chips.append(chip);
    }
    maybe = el("div", "int-maybe", el("div", "int-maybe-h", "Could be"), chips, el("div", "int-maybe-note", finish));
  }
  const del = el("button", "int-del", "×");
  del.type = "button";
  del.setAttribute("aria-label", `Remove ${matchup}`);
  del.addEventListener("click", () => removeEntry(g.id));
  const band = el("div", "int-band", el("span", "int-num", String(n)), el("b", null, place ? place.name : slot === g.home ? `${slotName(slot).replace(/ team$/, "")} stadium, TBD` : "Stadium depends on the standings"), del);
  const tag = place?.key ? el("span", `int-badge ${been(place.key) ? "been" : "new"}`, been(place.key) ? "✓ Been here" : "New stadium") : null;
  card.append(band, el("div", "int-body",
    gameButton(g, "int-matchup", matchup + score),
    maybe,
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
function tripCalendar(league, items, been, today, homeKey, focusKey) {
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
    block.dataset.season = season;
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
        for (const it of dated.filter((it) => monthOf(it.g) === m)) slot.append(tripCard(league, it, been, homeKey));
        col.append(slot);
        cols.append(col);
      }
    }
    if (undated.length) {
      const col = el("div", "int-col tbd");
      col.append(el("div", "int-col-h", dated.length ? "Date TBD" : `Sep ${season} – Jan ${season + 1}`, el("small", null, dated.length ? "" : "Dates out ~May")));
      const slot = el("div", "int-slot row");
      for (const it of undated) slot.append(tripCard(league, it, been, homeKey));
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

  // A stadium just tapped on the map: jump to its first trip still to come
  // (or its first trip at all), and light it up. Otherwise start at the first
  // trip still to come, not at the oldest one.
  requestAnimationFrame(() => {
    if (focusKey) {
      const cards = [...track.querySelectorAll(".int-card[data-pin]")];
      const at = (c) => c.dataset.key === focusKey;
      const could = (c) => (c.dataset.region ?? "").split(",").includes(focusKey);
      const live = (c) => !c.classList.contains("past");
      const card = cards.find((c) => at(c) && live(c)) ?? cards.find(at) ?? cards.find((c) => could(c) && live(c)) ?? cards.find(could);
      if (card) {
        scroller.scrollLeft += card.getBoundingClientRect().left - scroller.getBoundingClientRect().left - 8;
        pick(card, false, false); // a stadium pick: mark the card, keep the map as picked
        return;
      }
    }
    const next = items.find((it) => !it.past);
    const block = next ? blocks.get(next.g.season) : null;
    if (!block) return;
    const m = monthOf(next.g);
    const target = (m && block.querySelector(`[data-month="${m}"]`)) || block;
    scroller.scrollLeft = Math.max(0, target.offsetLeft - track.offsetLeft - 8);
    jump.querySelectorAll(".pchip")[seasons.indexOf(next.g.season)]?.classList.add("on");
  });

  // Tap or focus a trip: light up its stadium (and bring the map into view
  // on a tap). Scrolling lights up the first trip in view.
  let pickedAt = 0;
  const pick = (card, reveal, onMap = true) => {
    if (card) pickedAt = Date.now();
    track.querySelectorAll(".int-card.hi").forEach((c) => c.classList.remove("hi"));
    if (!card) return highlightPin(null);
    card.classList.add("hi");
    if (onMap) highlightPin(card.dataset.key, { region: card.dataset.region?.split(",") ?? [], num: card.dataset.num, reveal });
    else highlightPin(null);
    const season = Number(card.closest(".int-season-block")?.dataset.season);
    jump.querySelectorAll(".pchip").forEach((x, i) => x.classList.toggle("on", seasons[i] === season));
  };
  track.addEventListener("click", (e) => {
    const card = e.target.closest(".int-card[data-pin]");
    if (card && !e.target.closest(".int-del")) { collapseMapPicks(); pick(card, true); }
  });
  track.addEventListener("focusin", (e) => {
    const card = e.target.closest(".int-card[data-pin]");
    if (card) pick(card, false);
  });
  let settle = 0;
  scroller.addEventListener("scroll", () => {
    clearTimeout(settle);
    settle = setTimeout(() => {
      if (Date.now() - pickedAt < 800) return; // a tap just chose one: keep it
      const left = scroller.getBoundingClientRect().left;
      const cards = [...track.querySelectorAll(".int-card[data-pin]")];
      pick(cards.find((c) => c.getBoundingClientRect().right > left + 24) ?? null, false);
    }, 120);
  }, { passive: true });

  const wrap = el("div", "int-cal-wrap", jump, scroller);
  if (seasons.length > 1 || items.length > 2) wrap.append(el("p", "muted int-hint", "Swipe sideways, or tap a year to jump. The trip in view lights up on the map."));
  return wrap;
}
