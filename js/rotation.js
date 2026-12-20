// Division Rotation: a pop-up that steps (or swipes) through the seasons and
// shows which divisions meet in each one: in conference, cross conference and
// the 17th game. Opened from a small link by each season's heading, so it adds
// one line to the page. Pairings are read from each season's own games.

import { loadSeasonIndex, loadSeason } from "./data.js";

function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c != null && c !== false) e.append(c);
  return e;
}

/** The small "Division rotation" link for a season's heading. */
export function rotationLink(league, year, mine) {
  const b = el("button", "rot-link", el("span", "rot-ic", "⟳"), " Division rotation");
  b.type = "button";
  b.setAttribute("aria-haspopup", "dialog");
  b.addEventListener("click", () => openRotation(league, year, mine));
  return b;
}

const KINDS = [
  ["conference_rotation", "In conference", "Each team plays all 4 teams of the paired division. Pairs repeat every 3 years."],
  ["interconference_rotation", "Cross conference", "Each team plays all 4 teams of an AFC–NFC pair. Pairs repeat every 4 years."],
  ["interconference_17th", "17th game", "One game against the team that finished in the same place last season."],
];

const STATUS = { final: "Played", in_progress: "This season", projected: "Projected from the NFL scheduling formula" };

/** { kind: [{ x, y }] } for one season; the 17th game reads "x at y". */
function pairings(league, season) {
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
      const key = [a.id, h.id].sort().join();
      if (!seen.has(key)) seen.set(key, { away: a, home: h });
    }
    const is17 = kind === "interconference_17th";
    out[kind] = [...seen.values()]
      .map(({ away, home }) => (is17 ? { x: away, y: home } : order(away) < order(home) ? { x: away, y: home } : { x: home, y: away }))
      .sort((m, n) => order(is17 ? m.y : m.x) - order(is17 ? n.y : n.x));
  }
  return out;
}

function chip(d) {
  const [conf, part] = d.name.split(" ");
  return el("span", `dv dv-${part[0]}`, el("span", "dv-c", conf), ` ${part}`);
}

function seasonBody(league, season, mine) {
  const body = el("div", "rot-body");
  const p = pairings(league, season);
  if (!KINDS.some(([k]) => p[k].length)) {
    body.append(el("p", "muted", "No pairings for this season yet."));
    return body;
  }
  for (const [kind, title, note] of KINDS) {
    if (!p[kind].length) continue;
    const is17 = kind === "interconference_17th";
    const host = is17 ? p[kind][0].y.conference : null;
    const list = el("div", "pr-list");
    for (const { x, y } of p[kind]) list.append(el("div", `pr${x.id === mine || y.id === mine ? " me" : ""}`, chip(x), el("span", "pr-v", is17 ? "at" : "and"), chip(y)));
    body.append(el("div", "pr-group", el("h4", null, title), el("p", "muted", host ? `${note} The ${host} hosts in ${season.season}.` : note), list));
  }
  return body;
}

let open = null;

export async function openRotation(league, year, mine) {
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

  let token = 0;
  async function show(n, dir = 0) {
    i = Math.min(index.length - 1, Math.max(0, n));
    const entry = index[i], t = ++token;
    yr.textContent = entry.season;
    status.textContent = STATUS[entry.status] ?? "";
    prev.disabled = i === 0;
    next.disabled = i === index.length - 1;
    const season = await loadSeason(entry);
    if (t !== token) return;
    const b = seasonBody(league, season, mine);
    if (dir) b.classList.add(dir > 0 ? "from-right" : "from-left");
    body.replaceChildren(b);
    body.scrollTop = 0;
    // Fetch the neighbours now, so the next swipe is instant.
    for (const k of [i - 1, i + 1]) if (index[k]) loadSeason(index[k]);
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
