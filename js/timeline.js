// Timeline view: one row per team in view, one column per week of the season.
// Each cell is that team's game that week (opponent, home/away, result) or
// its bye. Tapping a cell opens the full game card under the grid.
//
// Projected seasons have no weeks yet, so their rows list opponents only.

import { isDecided } from "./data.js";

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

/** Teams in view, in division order, so a division's rows sit together. */
function rowTeams(league, teamIds) {
  return league.divisions.flatMap((d) => d.teams.filter((id) => teamIds.has(id)));
}

/** Short label for an opponent: team id, or "AFC N" for an opponent slot. */
function oppCode(side) {
  if (typeof side === "string") return side;
  return side.division.replace("-", " ");
}

function cellFor(teamId, g) {
  const home = g.home === teamId;
  const opp = home ? g.away : g.home;
  const cell = el("button", `cell ${home ? "home" : "away"}`);
  cell.type = "button";
  cell.dataset.game = g.id;
  cell.dataset.team = teamId;
  cell.append(el("span", "opp", `${home ? "" : "@"}${oppCode(opp)}`));
  if (isDecided(g.result)) {
    const us = home ? g.result.home : g.result.away;
    const them = home ? g.result.away : g.result.home;
    const r = us > them ? "W" : us < them ? "L" : "T";
    cell.classList.add(`r-${r}`);
    cell.append(el("span", "res", r));
  }
  if (typeof opp !== "string") cell.title = "Opponent depends on next season's standings";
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
        pick: (mine, id) => ordered(mine, id)[i] ?? null,
      });
    }
  }
  return cols;
}

/**
 * opts: { teamIds, focus, explain, nextWeek, card(game, teamId) -> element }
 */
export function renderTimeline(league, season, games, opts) {
  const wrap = el("div", "timeline");
  const detail = el("div", "tl-detail");
  const byId = new Map(games.map((g) => [g.id, g]));
  const teams = rowTeams(league, opts.teamIds);
  const hasWeeks = games.some((g) => isDecided(g.week));
  const cols = hasWeeks ? weekColumns(season, games, opts.nextWeek) : typeColumns();
  const byes = season.byes ?? {};

  const grid = el("div", `tl-grid${hasWeeks ? "" : " by-type"}`);
  grid.style.setProperty("--weeks", cols.length);

  // Header rows: month (or game type), then week number and start date (or home/away).
  grid.append(el("div", "tl-corner tl-month-row"));
  for (const c of cols) grid.append(el("div", `tl-month${c.top ? " start" : ""}`, c.top));
  grid.append(el("div", "tl-corner", hasWeeks ? "Week" : "Game"));
  for (const c of cols) {
    grid.append(el("div", `tl-week${c.next ? " next" : ""}`,
      hasWeeks ? el("span", "n", c.label) : el("span", "d", c.label),
      c.sub ? el("span", "d", c.sub) : null));
  }

  // One row per team.
  for (const id of teams) {
    const t = league.teamById.get(id);
    const label = el("div", "tl-team", el("span", "code", id), el("span", "name", t.name));
    label.title = `${t.location} ${t.name}`;
    grid.append(label);
    const mine = games.filter((g) => g.home === id || g.away === id);
    for (const c of cols) {
      const g = c.pick(mine, id, byes);
      const slot = g === "bye" ? el("div", "cell bye", "BYE") : g ? cellFor(id, g) : el("div", "cell empty");
      if (c.next) slot.classList.add("next");
      grid.append(slot);
    }
  }
  const scroller = el("div", "tl-scroll", grid);
  wrap.append(scroller);
  if (opts.legend !== false) wrap.append(legend(!hasWeeks));
  // Start scrolled to the week that is up next, so mid-season opens on "now".
  if (opts.nextWeek) {
    requestAnimationFrame(() => {
      const col = grid.querySelector(".tl-week.next");
      const first = grid.querySelector(".tl-team");
      if (col && first) scroller.scrollLeft = Math.max(0, col.offsetLeft - first.offsetWidth - col.offsetWidth * 2);
    });
  }
  if (hasWeeks) {
    const loose = games.filter((g) => !isDecided(g.week));
    if (loose.length) wrap.append(el("p", "muted", `${loose.length} game(s) have no week yet.`));
  }

  wrap.addEventListener("click", (e) => {
    const cell = e.target.closest("[data-game]");
    if (!cell) return;
    wrap.querySelectorAll(".selected").forEach((c) => c.classList.remove("selected"));
    cell.classList.add("selected");
    const g = byId.get(cell.dataset.game);
    const close = el("button", "tl-close", "Close");
    close.type = "button";
    close.addEventListener("click", () => { detail.replaceChildren(); cell.classList.remove("selected"); });
    detail.replaceChildren(opts.card(g, cell.dataset.team), close);
    detail.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  wrap.append(detail);
  return wrap;
}

function legend(projected) {
  const l = el("div", "tl-legend muted");
  l.append(el("span", null, el("i", "sw home"), " Home"), el("span", null, el("i", "sw away"), " Away (@)"));
  if (!projected) l.append(el("span", null, el("i", "sw r-W"), " Win"), el("span", null, el("i", "sw r-L"), " Loss"), el("span", null, el("i", "sw bye"), " Bye"));
  l.append(el("span", null, "Tap a game for details"));
  return l;
}
