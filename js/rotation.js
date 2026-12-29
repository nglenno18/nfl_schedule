// Division Rotation: a pop-up that steps (or swipes) through the seasons and
// shows which divisions meet in each one: full conference rotations, the two
// same-conference standings games and the cross-conference 17th game. Opened from the Division rotation button beside the Seasons
// and Teams pickers. Pairings are read from each season's own games.

import { loadSeasonIndex, loadSeason } from "./data.js";

function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c != null && c !== false) e.append(c);
  return e;
}

const KINDS = [
  ["conference_rotation", "In conference · 4 games", "Face all four teams in one other division in your conference. Two home, two away. Repeats every 3 years."],
  ["interconference_rotation", "Cross conference · 4 games", "Face all four teams in a division of the other conference. Two home, two away. Repeats every 4 years."],
  ["conference_standings", "Same-conference standings · 2 games", "Face the same-place team from each of the two remaining divisions in your conference, based on last season. One home and one away."],
  ["interconference_17th", "Cross-conference standings · 17th game", "Face one team matching last season's division finish, from the opposite conference outside the four-team rotation."],
];

const STATUS = { final: "Played", in_progress: "This season", projected: "Projected from the NFL scheduling formula" };
const directed = kind => kind === "conference_standings" || kind === "interconference_17th";
const pairKey = (kind, x, y) => [kind, ...[x.id, y.id].sort()].join(":");

/** { kind: [{ x, y }] } for one season. Standings pairings read away at home. */
export function pairings(league, season) {
  const divOf = (side) => (typeof side === "string"
    ? league.divisions.find((d) => d.teams.includes(side))
    : league.divisionById.get(side?.division)) ?? null;
  const order = (d) => league.divisions.indexOf(d);
  const out = {};
  for (const [kind] of KINDS) {
    const seen = new Map();
    for (const g of season.games) {
      if (g.matchup !== kind || (g.type && g.type !== "REG")) continue;
      const a = divOf(g.away), h = divOf(g.home);
      if (!a || !h) continue;
      const key = directed(kind) ? [a.id, h.id].join() : [a.id, h.id].sort().join();
      if (!seen.has(key)) seen.set(key, { away: a, home: h });
    }
    out[kind] = [...seen.values()]
      .map(({ away, home }) => (directed(kind) || order(away) < order(home) ? { x: away, y: home } : { x: home, y: away }))
      .sort((m, n) => order(directed(kind) ? m.y : m.x) - order(directed(kind) ? n.y : n.x)
        || order(m.x) - order(n.x));
  }
  return out;
}

/** Build recurrence lookup from the same published/projected games as the timeline.
 * Match on division pair and matchup type, but preserve the actual host by year. */
export function rotationHistory(league, seasons) {
  const pairs = new Map();
  const years = [...new Set(seasons.map(s => s.season))].sort((a,b) => a-b);
  for (const season of seasons) {
    const p = pairings(league, season);
    for (const [kind] of KINDS) {
      for (const { x, y } of p[kind]) {
        const key = pairKey(kind, x, y), list = pairs.get(key) ?? [];
        list.push({ year: season.season, host: directed(kind) ? y : null });
        pairs.set(key, list);
      }
    }
  }
  for (const list of pairs.values()) list.sort((a,b) => a.year-b.year);
  return { pairs, years };
}

export function laterPairings(history, kind, x, y, year) {
  return (history?.pairs.get(pairKey(kind,x,y)) ?? []).filter(r => r.year > year);
}

export function chip(d) {
  const [conf, part] = d.name.split(" ");
  return el("span", `dv dv-${part[0]}`, el("span", "dv-c", conf), ` ${part}`);
}

export function seasonBody(league, season, mine, history = null) {
  const body = el("div", "rot-body");
  const p = pairings(league, season);
  if (!KINDS.some(([k]) => p[k].length)) {
    body.append(el("p", "muted", "No pairings for this season yet."));
    return body;
  }
  body.append(el("p", "rot-rivals muted", el("b", null, "Division rivals · 6 games"), " — Home and away against each rival."));
  const lastYear = history?.years.at(-1);
  const futureNote = !history ? "Loading later pairing years…"
    : lastYear > season.season
      ? `Later pairings through ${lastYear} · Future seasons are projected.`
      : "No later season is available in the loaded schedule.";
  body.append(el("p", "rot-future-note muted", futureNote));
  for (const [kind, title, note] of KINDS) {
    if (!p[kind].length) continue;
    const host = kind === "interconference_17th" ? p[kind][0].y.conference : null;
    const list = el("div", "pr-list");
    for (const { x, y } of p[kind]) {
      const row = el("div", `pr${x.id === mine || y.id === mine ? " me" : ""}`,
        el("div", "pr-pair", chip(x), el("span", "pr-v", directed(kind) ? "at" : "and"), chip(y)));
      if (history && lastYear > season.season) {
        const later = laterPairings(history, kind, x, y, season.season);
        if (!later.length) row.append(el("div", "pr-next muted", "No later pairing in loaded seasons"));
        else if (directed(kind)) {
          // Group years by host instead of repeating the same division name.
          const hosts = new Map();
          for (const { year, host } of later) {
            const years = hosts.get(host.name) ?? [];
            years.push(year);
            hosts.set(host.name, years);
          }
          row.append(el("div", "pr-next muted", ...[...hosts].map(([name, years]) =>
            el("div", null, el("b", null, `${name} hosts: `), years.join(", ")))));
        } else row.append(el("div", "pr-next muted", el("b", null, "Next: "), later.map(r => r.year).join(", ")));
      }
      list.append(row);
    }
    const description = kind === "conference_standings" ? "muted rot-standings-description" : "muted";
    body.append(el("div", "pr-group", el("h4", null, title), el("p", description, host ? `${note} The ${host} hosts in ${season.season}.` : note), list));
  }
  return body;
}

let open = null;

export async function openRotation(league, year, mine, { focusStandings = false } = {}) {
  open?.close();
  const index = await loadSeasonIndex();
  let i = Math.max(0, index.findIndex((e) => e.season === year));

  const prev = el("button", "rot-step", "‹"), next = el("button", "rot-step", "›");
  prev.setAttribute("aria-label", "Previous season");
  next.setAttribute("aria-label", "Next season");
  const yr = el("b", "rot-year"), status = el("p", "rot-status muted");
  const close = el("button", "rot-close", "×");
  close.setAttribute("aria-label", "Close");
  for (const b of [prev, next, close]) b.type = "button";
  const myName = mine ? league.divisionById.get(mine)?.name : null;
  const body = el("div", "rot-scroll");
  const dlg = el("dialog", "rot-dialog",
    el("div", "rot-top", el("span", "rot-ic big", "⟳"), el("div", "rot-title", el("b", null, "Division Rotation"), el("span", "muted", myName ? `${myName} highlighted` : "Which divisions meet each season")), close),
    el("div", "rot-stepper", prev, yr, next), status, body);
  dlg.setAttribute("aria-label", "Division rotation");

  let token = 0, history = null, historyPromise = null;
  // Load recurrence data only after opening this dialog. Missing files do not
  // prevent browsing available years, and the first view does not await them.
  function getHistory() {
    return historyPromise ??= Promise.allSettled(index.map(loadSeason)).then(results => {
      history = rotationHistory(league, results.filter(r => r.status === "fulfilled").map(r => r.value));
      return history;
    });
  }
  async function show(n, dir = 0) {
    i = Math.min(index.length - 1, Math.max(0, n));
    const entry = index[i], t = ++token;
    yr.textContent = entry.season;
    status.textContent = STATUS[entry.status] ?? "";
    prev.disabled = i === 0;
    next.disabled = i === index.length - 1;
    const season = await loadSeason(entry);
    if (t !== token) return;
    const b = seasonBody(league, season, mine, history);
    if (dir) b.classList.add(dir > 0 ? "from-right" : "from-left");
    body.replaceChildren(b);
    const focusDescription = () => body.querySelector(".rot-standings-description")?.scrollIntoView({block:"center"});
    body.scrollTop = 0;
    if (focusStandings) focusDescription();
    if (!history) getHistory().then(h => {
      if (t !== token || !dlg.open) return;
      const scroll = body.scrollTop;
      body.replaceChildren(seasonBody(league, season, mine, h));
      if (focusStandings) focusDescription();
      else body.scrollTop = scroll;
    });
  }
  prev.addEventListener("click", () => show(i - 1, -1));
  next.addEventListener("click", () => show(i + 1, 1));
  close.addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); // tap outside the card
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(i - 1, -1);
    if (e.key === "ArrowRight") show(i + 1, 1);
  });
  // Swipe left or right anywhere on the card to change season.
  let sx = 0, sy = 0;
  dlg.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  dlg.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) dx < 0 ? show(i + 1, 1) : show(i - 1, -1);
  });
  dlg.addEventListener("close", () => { dlg.remove(); if (open === dlg) open = null; });

  document.body.append(dlg);
  open = dlg;
  dlg.showModal();
  await show(i);
}
