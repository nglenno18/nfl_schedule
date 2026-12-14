// "Interested" games: games you might go to or want to watch, marked with a
// star on any game card and listed in date order in "Interested games".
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
    b.textContent = on ? "★ Interested" : "☆ Interested";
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

/**
 * "Interested games": a collapsible, date-ordered timeline of starred games,
 * grouped by season. `games` comes from interestedGames().
 */
export function renderInterested(league, games, { today }) {
  const box = el("details", "int-box");
  box.open = sessionStorage.getItem(OPEN) === "1";
  box.addEventListener("toggle", () => sessionStorage.setItem(OPEN, box.open ? "1" : "0"));
  const upcoming = games.filter((g) => !isDecided(g.result) && !(isDecided(g.date) && g.date < today)).length;
  box.append(el("summary", null, `★ Interested games · ${games.length}${games.length ? ` · ${upcoming} still to come` : ""}`));

  if (!games.length) {
    box.append(el("p", "muted", "Tap any game, then ☆ Interested, to keep it here. Projected games work too: they keep their place once the NFL sets the date."));
    return box;
  }

  const list = el("ol", "int-list");
  let season = null;
  for (const g of games) {
    if (g.season !== season) {
      season = g.season;
      list.append(el("li", "int-season", `${season} season${g.seasonStatus === "projected" ? " · projected" : ""}`));
    }
    const past = isDecided(g.result) || (isDecided(g.date) && g.date < today);
    const item = el("li", `int-game${past ? " past" : ""}`);
    if (typeof g.home === "string") paintTeam(item, league.teamById.get(g.home));

    const when = whenText(g) ?? (isDecided(g.week) ? `Week ${g.week} · date TBD` : "Date not set yet");
    const r = g.result;
    const matchup = `${shortName(league, g.away)} @ ${shortName(league, g.home)}`;
    const score = isDecided(r) ? ` · ${r.away}–${r.home}${r.overtime ? " OT" : ""}` : "";
    const where = isDecided(g.venue)
      ? [g.venue.name, g.venue.city].filter(Boolean).join(", ")
      : typeof g.home === "string"
        ? `${league.teamById.get(g.home).stadium.name}, ${league.teamById.get(g.home).stadium.city}`
        : "Stadium depends on the standings";

    const del = el("button", "int-del", "×");
    del.type = "button";
    del.setAttribute("aria-label", `Remove ${matchup}`);
    del.addEventListener("click", () => removeEntry(g.id));

    item.append(
      el("span", "int-dot"),
      el("div", "int-text",
        el("div", "int-when", when),
        el("div", "int-matchup", matchup + score),
        el("div", "int-where muted", where)),
      del,
    );
    list.append(item);
  }
  box.append(list);
  return box;
}
