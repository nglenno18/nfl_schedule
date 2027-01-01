import { rankMethod } from "./rank-search.js";
// Timeline view: one row per team in view, one column per week of the season.
// Each cell is that team's game that week (opponent, home/away, result) or
// its bye. Tapping a cell opens the full game card under the grid.
//
// Projected seasons have no weeks yet, so their rows list opponents only.

import { isDecided } from "./data.js";
import { gameDayInfo, chronologicalWeeks } from "./gameday.js";
import { loadInterested } from "./interested.js";
import { allStadiums, homeKey, stadiumMatch } from "./stadiums.js";

function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c != null && c !== false) e.append(c);
  return e;
}

const fmtShortUTC = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", timeZone: "UTC" });
const fmtMonthUTC = new Intl.DateTimeFormat(undefined, { month: "short", timeZone: "UTC" });

/** The first decided date of each week, from the whole league's games. */
function weekStarts(allGames, weeks) {
  const starts = new Map();
  for (const g of allGames) {
    if (!isDecided(g.week) || !isDecided(g.date)) continue;
    const cur = starts.get(g.week);
    if (!cur || g.date < cur) starts.set(g.week, g.date);
  }
  const out = [];
  for (let w = 1; w <= weeks; w++) out.push(starts.has(w) ? new Date(`${starts.get(w)}T12:00:00Z`) : null);
  return out;
}

/**
 * With stadiums picked, rows come in one group per stadium, in the order they
 * were picked: the home team first, then the teams that visit it. Each row in
 * a group shows only that stadium's games, so a team that visits two picked
 * stadiums has a row under each. Standings games that only might be at a
 * picked stadium follow in their own group. Returns [{ label, teams, games }].
 */
function stadiumGroups(league, teamIds, games, at) {
  const stadiums = allStadiums(league);
  const order = rowTeams(league, teamIds);
  const used = new Set();
  const groups = [];
  const playIn = (list) => (id) => list.some((g) => g.home === id || g.away === id);
  for (const key of at) {
    const st = stadiums.get(key);
    if (!st) continue;
    const here = games.filter((g) => stadiumMatch(league, g).key === key);
    here.forEach((g) => used.add(g.id));
    const hosts = order.filter((id) => homeKey(league, id) === key && playIn(here)(id));
    const visitors = order.filter((id) => !hosts.includes(id) && playIn(here)(id));
    if (here.length) groups.push({ label: `📍 At ${st.name}`, teams: [...hosts, ...visitors], games: here });
  }
  const rest = games.filter((g) => !used.has(g.id));
  if (rest.length) groups.push({ label: "Maybe at these stadiums (depends on standings)", teams: order.filter(playIn(rest)), games: rest });
  return groups;
}

/** Teams in view, in division order, so a division's rows sit together. */
function rowTeams(league, teamIds) {
  return league.divisions.flatMap((d) => d.teams.filter((id) => teamIds.has(id)));
}

/** Short label for an opponent: team id, or "AFC N" for an opponent slot. */
function oppCode(side) {
  if (typeof side === "string") return side;
  return side.division.replace("-", " ");
}

function addKickoff(cell, g) {
  const info = gameDayInfo(g);
  const line = el("span", `tl-game-when ${info.category}`);
  if (info.holiday) line.append(el("span", "tl-holiday-name", info.holiday));
  line.append(el("span", "tl-kickoff-time", info.day ? `${info.day} ${info.compactTime ?? "TBD"}` : "Date TBD"));
  if((!g.archive && !g.round) || g.network) line.append(el("span", "tl-network", info.network));
  cell.append(line);
}

function markGame(cell, g, starred) {
  cell.type = "button";
  cell.dataset.game = g.id;
  if (starred.has(g.id)) cell.classList.add("int");
  if (isDecided(g.venue)) {
    if (g.neutral ?? !g.archive) cell.classList.add("neutral");
    cell.title = [g.venue.name,g.venue.city].filter(Boolean).join(", ");
  }
}

// Keep distant projections as division slots. The map can still identify
// the host of the specific pairing being searched.
function timelineHost(g) {
  return g.seasonStatus === "projected" && !g.rankNotes ? null : g.host17;
}

function cellFor(teamId, g, starred, hasWeeks, league, sharedHost) {
  const home = g.home === teamId;
  const opp = home ? g.away : g.home;
  const cell = el("button", `cell ${home ? "home" : "away"}`);
  markGame(cell, g, starred);
  cell.dataset.team = teamId;
  const opponent = g.rankNotes && g.searchedOpponent && typeof opp !== "string"
    ? g.searchedOpponent : league.teamById.get(opp)?.code ?? oppCode(opp);
  cell.append(el("span", "opp", `${home ? "" : "@"}${opponent}`));
  if (isDecided(g.result)) {
    const us = home ? g.result.home : g.result.away;
    const them = home ? g.result.away : g.result.home;
    const r = us > them ? "W" : us < them ? "L" : "T";
    cell.classList.add(`r-${r}`);
    cell.append(el("span", "res", hasWeeks ? `${r} ${us}–${them}` : r));
  }
  if (typeof opp !== "string") cell.title = "Opponent depends on the previous season’s standings";
  if (g.rankNotes) {
    cell.title = g.rankNotes.map(note => note.text).join(" · ");
    cell.setAttribute("aria-label",cell.textContent+" · "+cell.title);
    cell.title += "\n"+rankMethod;
    cell.classList.add("shade-"+g.rankShade);
    const note = g.rankNotes[0];
    const label = g.rankNotes.length > 1 ? "Details"
      : note.kind === "out" ? "Out" : note.kind === "long" ? "Long shot" : note.estimate;
    cell.append(el("span","res",label));
  }
  if (timelineHost(g)) {
    const host = g.host17+" hosts";
    if (!sharedHost) cell.append(el("span","res host17",host));
    cell.setAttribute("aria-label", "17th game · "+host+" · "+(cell.getAttribute("aria-label") || cell.textContent));
  }
  if (hasWeeks) addKickoff(cell, g);
  return cell;
}

/** Chronological cells are league matchups, not a team's row. Keep both teams
 * and an unambiguous away–home score on completed games. */
function matchupCell(g, starred) {
  const cell = el("button", "cell kickoff-cell");
  markGame(cell, g, starred);
  cell.append(el("span", "opp matchup-opp", oppCode(g.away), el("span", "matchup-at", "@"), oppCode(g.home)));
  if (g.host17) cell.append(el("span","res host17",g.host17+" hosts"));
  if (isDecided(g.result)) {
    const { away, home } = g.result;
    cell.append(el("span", "res matchup-score", `${away}–${home} · Final`));
  }
  addKickoff(cell, g);
  return cell;
}

/**
 * The grid's columns. Announced seasons: one per week. Projected seasons have
 * no weeks, so the columns are the formula's game types instead (6 division,
 * 4 conference rotation, 4 other-conference rotation, 2 standings, 1 17th
 * game), home games first in each group. Every team has exactly that mix, so
 * the rows line up and nothing pretends to know a week or date.
 *
 * Each column: { top, label, sub, next, pick(teamGames, teamId, byes) -> game|"bye"|null }
 */
function weekColumns(season, games, nextWeek) {
  const weeks = season.weeks ?? Math.max(...games.map((g) => g.week ?? 0));
  const starts = weekStarts(season.games, weeks);
  const cols = [];
  let lastMonth = null;
  for (let w = 1; w <= weeks; w++) {
    const d = starts[w - 1];
    const m = d ? fmtMonthUTC.format(d) : null;
    const top = m && m !== lastMonth ? m : null;
    if (m) lastMonth = m;
    cols.push({
      top, label: String(w), sub: d ? fmtShortUTC.format(d) : "TBD", next: w === nextWeek,
      pick: (mine, id, byes) => mine.find((g) => g.week === w) ?? (byes[id] === w ? "bye" : null),
    });
  }
  // Playoff weeks vary by season and are never regular-season byes.
  for (const round of ["WC", "DIV", "CON", "SB"]) {
    const rows = games.filter(g=>g.round===round);
    if (!rows.length) continue;
    const day = new Date(rows.map(g=>g.date).sort()[0]+"T12:00:00Z");
    cols.push({
      top:fmtMonthUTC.format(day), label:round, sub:fmtShortUTC.format(day),
      pick:mine=>mine.find(g=>g.round===round)
    });
  }
  return cols;
}

const GROUPS = [
  ["division", "Division", 3, 3],
  ["conference_rotation", "Conference rotation", 2, 2],
  ["interconference_rotation", "Other conference", 2, 2],
  ["conference_standings", "Standings", 1, 1],
  ["interconference_17th", "17th game", 0, 0],
];
const oppKey = (g, id) => { const o = g.home === id ? g.away : g.home; return typeof o === "string" ? o : `~${o.division}`; };

function typeColumns() {
  const cols = [];
  for (const [type, name, homes, aways] of GROUPS) {
    // Each team's games of this type, home first, then by opponent.
    const ordered = (mine, id) => mine
      .filter((g) => g.matchup === type)
      .sort((a, b) => (b.home === id) - (a.home === id) || oppKey(a, id).localeCompare(oppKey(b, id)));
    const n = homes + aways || 1;
    for (let i = 0; i < n; i++) {
      cols.push({
        top: i === 0 ? name : null,
        label: homes + aways ? (i < homes ? "Home" : "Away") : "Home/Away",
        sub: null, group: type,
        pick: (mine, id) => {
          // Keep home games under "Home" and away games under "Away", even
          // when a filter leaves only some of them (else an away game slides left).
          const all = ordered(mine, id);
          if (!(homes + aways)) return all[i] ?? null;
          const h = all.filter((g) => g.home === id), a = all.filter((g) => g.home !== id);
          if (h.length > homes || a.length > aways) return all[i] ?? null;
          return (i < homes ? h[i] : a[i - homes]) ?? null;
        },
      });
    }
  }
  return cols;
}

/**
 * opts: { teamIds, focus, explain, nextWeek, card(game, teamId) -> element }
 */
let gameDayOrder = false;

export function renderTimeline(league, season, games, opts) {
  const wrap = el("div", "timeline");
  const canSort = opts.canGameDay && games.some((g) => isDecided(g.week));
  const content = el("div", "tl-content");
  if (canSort) {
    const toggle = el("button", "tl-gameday-switch", el("span", "tl-switch-track"), el("span", null, "Game Day"));
    toggle.type = "button";
    toggle.setAttribute("role", "switch");
    toggle.setAttribute("aria-checked", String(gameDayOrder));
    const info = el("button", "tl-gameday-info", "i");
    info.type = "button";
    info.setAttribute("aria-label", "About Game Day sorting");
    info.setAttribute("aria-expanded", "false");
    const description = el("span", "tl-gameday-description",
      "Sort every week's games by day and kickoff time, including completed games. Turn it off to restore the division-grouped team timeline.");
    description.id = `gameday-help-${season.season}`;
    info.setAttribute("aria-describedby", description.id);
    info.setAttribute("aria-controls", description.id);
    info.addEventListener("click", () => {
      const open = info.getAttribute("aria-expanded") !== "true";
      info.setAttribute("aria-expanded", String(open));
      description.classList.toggle("open", open);
    });
    info.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        info.setAttribute("aria-expanded", "false");
        description.classList.remove("open");
      }
    });
    const toolbar = el("div", "tl-gameday-toolbar", toggle, el("div", "tl-gameday-help", info, description));
    if (opts.gameDayToolbarHost) {
      opts.gameDayToolbarHost.append(toolbar);
      wrap.classList.add("with-game-day-header");
    } else wrap.append(toolbar);
    toggle.addEventListener("click", () => {
      closeTile();
      // Preserve the first visible week when switching layouts, rather than
      // resetting to the upcoming week or treating a particular column as the sort key.
      const scroller = content.querySelector(".tl-scroll");
      const sidebar = content.querySelector(".tl-team");
      const edge = scroller?.getBoundingClientRect().left + (sidebar?.offsetWidth ?? 0);
      const visible = [...content.querySelectorAll(".tl-week[data-week]")].find((c) => c.getBoundingClientRect().right > edge + 2);
      gameDayOrder = !gameDayOrder;
      toggle.setAttribute("aria-checked", String(gameDayOrder));
      content.replaceChildren(renderTimelineGrid(league, season, games, {
        ...opts, gameDay: gameDayOrder, anchorWeek: visible?.dataset.week,
      }));
    });
  }
  content.append(renderTimelineGrid(league, season, games, { ...opts, gameDay: canSort && gameDayOrder }));
  wrap.append(content);
  return wrap;
}

function renderTimelineGrid(league, season, games, opts) {
  const wrap = el("div", "tl-grid-wrap");
  const teams = rowTeams(league, opts.teamIds);
  const hasWeeks = games.some((g) => isDecided(g.week));
  // A view of several teams lists each projected standings game once, from
  // the side whose home team is known. Each row here is one team's season,
  // so bring back the other side ("@AFC W") for the team playing away.
  if (!hasWeeks && !opts.filtered) {
    const have = new Set(games.map((g) => g.id));
    const back = (season.games ?? []).filter((g) => !have.has(g.id) && (opts.teamIds.has(g.home) || opts.teamIds.has(g.away)));
    games = [...games, ...back.map((g) => ({ ...g, season: season.season, seasonStatus: season.status }))];
  }
  const byId = new Map(games.map((g) => [g.id, g]));
  const cols = hasWeeks ? weekColumns(season, games, opts.nextWeek) : typeColumns();
  // A stadium filter shows only matching games: byes would just be noise.
  const hosts = new Set(games.map(timelineHost).filter(Boolean));
  const sharedHost = !hasWeeks && hosts.size === 1 ? [...hosts][0] : null;
  if (!hasWeeks && hosts.size) {
    const column = cols.find(c => c.group === "interconference_17th");
    column.label = sharedHost ? sharedHost+" hosts" : "Host by row";
  }
  const byes = opts.filtered ? {} : season.byes ?? {};

  const starred = new Set(loadInterested().map((e) => e.id));
  const gameDay = hasWeeks && opts.gameDay;
  const grid = el("div", `tl-grid${hasWeeks ? " by-date" : " by-type"}${gameDay ? " by-kickoff" : ""}`);
  grid.style.setProperty("--weeks", cols.length);
  if (!hasWeeks && hosts.size) grid.classList.add("with-host17");

  // Header rows: month (or game type), then week number and start date (or home/away).
  if (!gameDay) grid.append(el("div", "tl-corner tl-month-row"));
  for (const c of cols) grid.append(el("div", `tl-month${c.top ? " start" : ""}`, c.top));
  if (!gameDay) grid.append(el("div", "tl-corner", hasWeeks ? "Week" : "Game"));
  for (const c of cols) {
    const header = el("div", `tl-week${c.next ? " next" : ""}`,
      hasWeeks ? el("span", "n", gameDay ? `Week ${c.label}` : c.label) : el("span", "d", c.label),
      c.sub ? el("span", "d", c.sub) : null);
    if (hosts.size && c.group === "interconference_17th") header.classList.add("host17");
    if (hasWeeks) header.dataset.week = c.label;
    grid.append(header);
  }

  if (gameDay) {
    const columns = chronologicalWeeks(games, cols.length);
    const depth = Math.max(0, ...columns.map((column) => column.length));
    // One chronological column per week. Rows have no fixed team meaning.
    for (let i = 0; i < depth; i++) {
      for (let w = 0; w < cols.length; w++) {
        const g = columns[w][i];
        const slot = g ? matchupCell(g, starred) : el("div", "cell empty");
        if (cols[w].next) slot.classList.add("next");
        grid.append(slot);
      }
    }
  } else {
    // One row per team. Picked stadiums group the rows under each stadium.
    const groups = opts.at?.size ? stadiumGroups(league, opts.teamIds, games, opts.at) : [{ label: null, teams, games }];
    for (const { label: groupLabel, teams: groupTeams, games: groupGames } of groups) {
      if (groupLabel) grid.append(el("div", "tl-group", el("span", null, groupLabel)));
      for (const id of groupTeams) {
        if (opts.filtered && !groupGames.some((g) => g.home === id || g.away === id)) continue;
        const t = league.teamById.get(id);
        const label = el("div", "tl-team", el("span", "code", t.code ?? id), el("span", "name", t.name));
        label.title = `${t.location} ${t.name}`;
        grid.append(label);
        const mine = groupGames.filter((g) => g.home === id || g.away === id);
        for (const c of cols) {
          const g = c.pick(mine, id, byes);
          const cancelled = !opts.filtered && season.cancelled?.[id] === Number(c.label);
          const slot = cancelled ? el("div", "cell cancelled", "Canceled")
            : g === "bye" ? el("div", "cell bye", "BYE")
            : g ? cellFor(id, g, starred, hasWeeks, league, sharedHost) : el("div", "cell empty");
          if (c.next) slot.classList.add("next");
          grid.append(slot);
        }
      }
    }
  }
  const scroller = el("div", "tl-scroll", grid);
  wrap.append(scroller);
  if (opts.legend !== false) wrap.append(legend(!hasWeeks, gameDay));
  // With a map filter on, start at the first matching game in this grid
  // (games before it in the season don't match); otherwise at the week up next.
  if (opts.anchorWeek) {
    requestAnimationFrame(() => {
      const col = [...grid.querySelectorAll(".tl-week[data-week]")].find((c) => c.dataset.week === opts.anchorWeek);
      const first = grid.querySelector(".tl-team");
      if (col) {
        const base = scroller.getBoundingClientRect().left - scroller.scrollLeft;
        scroller.scrollLeft = Math.max(0, col.getBoundingClientRect().left - base - (first?.offsetWidth ?? 0));
      }
    });
  } else if (opts.filtered) {
    requestAnimationFrame(() => {
      const cells = [...grid.querySelectorAll(".cell[data-game]")];
      const first = grid.querySelector(".tl-team");
      if (!cells.length) return;
      const base = scroller.getBoundingClientRect().left - scroller.scrollLeft;
      const left = Math.min(...cells.map((c) => c.getBoundingClientRect().left - base));
      const colW = cells[0].offsetWidth;
      scroller.scrollLeft = Math.max(0, left - (first?.offsetWidth ?? 0) - colW / 2);
    });
  } else if (opts.nextWeek) {
    requestAnimationFrame(() => {
      const col = grid.querySelector(".tl-week.next");
      const first = grid.querySelector(".tl-team");
      if (col) {
        const base = scroller.getBoundingClientRect().left - scroller.scrollLeft;
        scroller.scrollLeft = Math.max(0, col.getBoundingClientRect().left - base - (first?.offsetWidth ?? 0) - col.offsetWidth * 2);
      }
    });
  }
  if (hasWeeks) {
    const loose = games.filter((g) => !isDecided(g.week));
    if (loose.length) wrap.append(el("p", "muted", `${loose.length} game(s) have no week yet.`));
  }

  wrap.addEventListener("click", (e) => {
    const cell = e.target.closest("[data-game]");
    if (!cell) return;
    e.stopPropagation(); // the document-level listener would close the tile at once
    showTile(cell, opts.card(byId.get(cell.dataset.game), cell.dataset.team));
  });

  return wrap;
}

function legend(projected, gameDay) {
  const l = el("div", "tl-legend muted");
  if (!gameDay) {
    l.append(el("span", null, el("i", "sw home"), " Home"), el("span", null, el("i", "sw away"), " Away (@)"));
    if (!projected) l.append(el("span", null, el("i", "sw r-W"), " Win"), el("span", null, el("i", "sw r-L"), " Loss"), el("span", null, el("i", "sw bye"), " Bye"));
  }
  if (!projected) l.append(el("span", null, el("i", "sw saturday"), " Saturday"), el("span", null, el("i", "sw holiday"), " Holiday"));
  l.append(el("span", null, el("i", "sw neutral"), " International / neutral site"));
  l.append(el("span", null, "Tap a game to see why they play"));
  return l;
}

// ---- floating game tile ----------------------------------------------------
// Tapping a game opens its card in a tile that floats over the page: next to
// the game on wide screens, as a sheet along the bottom on phones. The page
// never scrolls. Tap outside, press Esc or tap Close to dismiss it.

let tile = null;
let tileCell = null;
let tileObserver;

function closeTile() {
  if (!tile) return;
  tileObserver?.disconnect();
  tileObserver = null;
  tile.close?.();
  tile.remove();
  tile = null;
  tileCell?.classList.remove("selected");
  tileCell = null;
}

/** Open `card` in the floating tile next to `cell` (any element). */
function showTile(cell, card) {
  closeTile();
  tileCell = cell;
  cell.classList.add("selected");
  const close = el("button", "tile-close", "×");
  close.type = "button";
  close.setAttribute("aria-label", "Close");
  close.addEventListener("click", closeTile);
  const matchup = card.classList.contains("match-sheet");
  tile = el(matchup ? "dialog" : "div", matchup ? "tile sheet matchup-dialog" : "tile", close, card);
  if (matchup) {
    tile.setAttribute("aria-label", "Why they play");
    tile.addEventListener("click", e => {
      if (e.target !== tile) return;
      const r = tile.getBoundingClientRect();
      if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right) closeTile();
    });
    tile.addEventListener("cancel", e => {
      e.preventDefault();
      const back = card.querySelector(".match-detail:not([hidden]) button");
      if (back) back.click();
      else closeTile();
    });
  }
  tile.setAttribute("role", "dialog");
  tile.addEventListener("click", (e) => e.stopPropagation());
  document.body.append(tile);
  tile.showModal?.();
  placeTile();
  // Non-modal tour tiles may acquire a photo after first layout.
  if(!matchup && typeof ResizeObserver!=="undefined"){
    tileObserver=new ResizeObserver(placeTile);
    tileObserver.observe(tile);
  }
}

function placeTile() {
  if (!tile || !tileCell || tile.open) return;
  const sheet = window.innerWidth < 600;
  tile.classList.toggle("sheet", sheet);
  if (sheet) {
    tile.style.left = tile.style.top = "";
    return;
  }
  const r = tileCell.getBoundingClientRect();
  const w = tile.offsetWidth, h = tile.offsetHeight, gap = 8, pad = 12;
  const below = r.bottom + gap + h <= window.innerHeight - pad;
  const top = below ? r.bottom + gap : Math.max(pad, r.top - gap - h);
  const left = Math.min(Math.max(pad, r.left + r.width / 2 - w / 2), window.innerWidth - w - pad);
  tile.style.top = `${top}px`;
  tile.style.left = `${left}px`;
}

document.addEventListener("click", closeTile);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !tile?.open) closeTile(); });
window.addEventListener("resize", placeTile);
// Keep a floating tile next to its game while the page or grid scrolls.
document.addEventListener("scroll", () => {
  if (!tile || tile.classList.contains("sheet")) return;
  const r = tileCell.getBoundingClientRect();
  if (r.bottom < 0 || r.top > window.innerHeight) closeTile();
  else placeTile();
}, { capture: true, passive: true });
/** Close any open tile, e.g. before the schedule is redrawn. */
export { closeTile, showTile };
