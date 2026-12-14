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
 * opts: { teamIds, focus, explain, nextWeek, card(game) -> element }
 */
export function renderTimeline(league, season, games, opts) {
  const wrap = el("div", "timeline");
  const detail = el("div", "tl-detail");
  const byId = new Map(games.map((g) => [g.id, g]));
  const teams = rowTeams(league, opts.teamIds);
  const hasWeeks = games.some((g) => isDecided(g.week));

  if (!hasWeeks) {
    wrap.append(projectedRows(league, teams, games));
  } else {
    const weeks = season.weeks ?? Math.max(...games.map((g) => g.week ?? 0));
    const starts = weekStarts(season.games, weeks);
    const byes = season.byes ?? {};

    const grid = el("div", "tl-grid");
    grid.style.setProperty("--weeks", weeks);

    // Header rows: months, then week number and start date.
    grid.append(el("div", "tl-corner tl-month-row"));
    let lastMonth = null;
    for (let w = 1; w <= weeks; w++) {
      const d = starts[w - 1];
      const m = d ? fmtMonthUTC.format(d) : null;
      const show = m && m !== lastMonth;
      if (m) lastMonth = m;
      grid.append(el("div", `tl-month${show ? " start" : ""}`, show ? m : null));
    }
    grid.append(el("div", "tl-corner", "Week"));
    for (let w = 1; w <= weeks; w++) {
      const d = starts[w - 1];
      grid.append(el("div", `tl-week${w === opts.nextWeek ? " next" : ""}`,
        el("span", "n", String(w)),
        el("span", "d", d ? fmtShortUTC.format(d) : "TBD")));
    }

    // One row per team.
    for (const id of teams) {
      const t = league.teamById.get(id);
      const label = el("div", "tl-team", el("span", "code", id), el("span", "name", t.name));
      label.title = `${t.location} ${t.name}`;
      grid.append(label);
      const mine = games.filter((g) => g.home === id || g.away === id);
      for (let w = 1; w <= weeks; w++) {
        const g = mine.find((x) => x.week === w);
        const slot = g ? cellFor(id, g) : byes[id] === w ? el("div", "cell bye", "BYE") : el("div", "cell empty");
        if (w === opts.nextWeek) slot.classList.add("next");
        grid.append(slot);
      }
    }
    const scroller = el("div", "tl-scroll", grid);
    wrap.append(scroller, legend());
    // Start scrolled to the week that is up next, so mid-season opens on "now".
    if (opts.nextWeek) {
      requestAnimationFrame(() => {
        const col = grid.querySelector(".tl-week.next");
        const first = grid.querySelector(".tl-team");
        if (col && first) scroller.scrollLeft = Math.max(0, col.offsetLeft - first.offsetWidth - col.offsetWidth * 2);
      });
    }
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

/** Projected season: no weeks, so each team's row lists its opponents, home then away. */
function projectedRows(league, teams, games) {
  const list = el("div", "tl-projected");
  for (const id of teams) {
    const t = league.teamById.get(id);
    const row = el("div", "tl-row");
    row.dataset.team = id;
    row.append(el("div", "tl-team", el("span", "code", id), el("span", "name", t.name)));
    const cells = el("div", "tl-cells");
    const mine = games.filter((g) => g.home === id || g.away === id);
    const home = mine.filter((g) => g.home === id);
    const away = mine.filter((g) => g.away === id);
    cells.append(el("span", "tl-label", "Home"));
    for (const g of home) cells.append(cellFor(id, g));
    cells.append(el("span", "tl-label", "Away"));
    for (const g of away) cells.append(cellFor(id, g));
    row.append(cells);
    list.append(row);
  }
  list.append(legend(true));
  return list;
}

function legend(projected) {
  const l = el("div", "tl-legend muted");
  l.append(el("span", null, el("i", "sw home"), " Home"), el("span", null, el("i", "sw away"), " Away (@)"));
  if (!projected) l.append(el("span", null, el("i", "sw r-W"), " Win"), el("span", null, el("i", "sw r-L"), " Loss"), el("span", null, el("i", "sw bye"), " Bye"));
  l.append(el("span", null, "Tap a game for details"));
  return l;
}
