// "Playoff Picture": pick a team and see its odds, what it needs from its own
// games and everyone else's, which games to root for, and the seeds today.
// The math lives in playoffs.js; this file only draws it.

import { localStorage, sessionStorage } from "./storage.js";

import { prepare, analyze, tree, verdict, today, gameSwing, GOALS } from "./playoffs.js";
import { sectionSummary } from "./section.js";
import { luminance } from "./colors.js";

const GOAL_KEY = "nfl-schedule:pp-goal";
const OPEN_KEY = "nfl-schedule:pp-open";
const PICKS_KEY = "nfl-schedule:pp-picks";
const CLOSED_KEY = "nfl-schedule:pp-closed";
const PER_BUCKET = 5000;

/** Titles of the "Win out" / "Go 3–1" paths you folded up. */
function closedPaths() {
  try { return new Set(JSON.parse(store.sget(CLOSED_KEY, "[]"))); } catch { return new Set(); }
}

function el(tag, cls, ...children) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  for (const c of children) if (c != null && c !== false) n.append(c);
  return n;
}

const store = {
  get: (k, d = null) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  sget: (k, d = null) => { try { return sessionStorage.getItem(k) ?? d; } catch { return d; } },
  sset: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* private mode */ } },
};

export const pctText = (p) => {
  if (p >= 0.9995) return "100%";
  if (p > 0.99) return "over 99%";
  if (p <= 0) return "0%";
  if (p < 0.01) return "under 1%";
  return `${Math.round(p * 100)}%`;
};
const ord = (n) => `${n}${["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10 < 4 ? n % 10 : 0]}`;
const rec = (w, l, t) => `${w}–${l}${t ? `–${t}` : ""}`;

const MAX_TEAMS = 4; // a whole division

let ctx = null; // the team being drawn: { root, league, season, P, team, goal, picks, cache, token }
let groups = new Map(); // root element -> its contexts, one per team shown (the page, and the league pop-up)
let shared = null; // { league, season, P, picks: Map gameId -> winner id, cache } for all of them

/**
 * Draw (or refresh) the Playoff Picture into `root`: one collapsible section
 * per picked team, for 1 to 4 teams, from the halfway point of a season still
 * being played. season: the in-progress season file, or null to hide it.
 */
export function renderPlayoffs(root, league, season, teams, { open = false } = {}) {
  if (!teams.length || teams.length > MAX_TEAMS || !breakdownReady(season)) {
    root.replaceChildren();
    groups.delete(root);
    return;
  }
  if (!shared || shared.season !== season) {
    let picks = new Map();
    try { picks = new Map(JSON.parse(store.sget(PICKS_KEY, "[]"))); } catch { /* ignore */ }
    const P = prepare(league, season);
    // Drop picks for games that have since been played.
    for (const id of picks.keys()) if (!P.remaining.some((g) => g.id === id)) picks.delete(id);
    shared = { league, season, P, picks, cache: new Map() };
  }
  let goal = store.get(GOAL_KEY, "playoffs");
  if (!GOALS[goal]) goal = "playoffs";
  const ctxs = teams.map((team) => {
    const slot = el("div", "pp-slot");
    const c = { ...shared, team, goal, root: slot, token: 0, open };
    // Whatever is tapped inside a team's section works on that team.
    for (const type of ["click", "change", "toggle"]) slot.addEventListener(type, () => { ctx = c; }, true);
    return c;
  });
  root.replaceChildren(...ctxs.map((c) => c.root));
  groups.set(root, ctxs);
  for (const c of ctxs) { ctx = c; draw(); }
}

/** The breakdown shows from the halfway point of the regular season until its last game. */
export function breakdownReady(season) {
  const reg = season ? season.games.filter((g) => (!g.type || g.type === "REG") && typeof g.home === "string") : [];
  const played = reg.filter((g) => g.result).length;
  return reg.length > 0 && played < reg.length && played >= reg.length / 2;
}

/** Picks are shared, so a pick redraws every Playoff Picture on screen. */
function drawAll() {
  for (const [root, list] of groups) {
    if (!root.isConnected) { groups.delete(root); continue; }
    for (const c of list) { ctx = c; draw(); }
  }
}

function saveState() {
  store.set(GOAL_KEY, ctx.goal);
  store.sset(PICKS_KEY, JSON.stringify([...ctx.picks]));
}

function forcedMap() {
  const m = new Map();
  ctx.P.remaining.forEach((g, i) => { if (ctx.picks.has(g.id)) m.set(i, ctx.picks.get(g.id) === g.home ? 1 : 0); });
  return m;
}

const pickKey = () => [...ctx.picks].sort().map((x) => x.join(">")).join(",");

async function analysis() {
  const key = `${ctx.team}|${pickKey()}`;
  if (!ctx.cache.has(key)) {
    ctx.cache.set(key, analyze(ctx.P, ctx.team, { forced: forcedMap(), perBucket: PER_BUCKET, tick: () => new Promise((r) => setTimeout(r, 0)) }));
    if (ctx.cache.size > 12) ctx.cache.delete(ctx.cache.keys().next().value);
  }
  return ctx.cache.get(key);
}

function teamName(id) { return ctx.league.teamById.get(id).name; }
function divName(id) { return ctx.league.divisionById.get(ctx.league.teamById.get(id).division).name; }

function draw() {
  const { root, league } = ctx;
  const token = ++ctx.token;
  const openKey = `${OPEN_KEY}:${ctx.team}`;
  const box = el("details", "sec sec-playoffs");
  box.open = ctx.open || store.sget(openKey) === "1";
  const t = ctx.team ? league.teamById.get(ctx.team) : null;
  const left = t ? ctx.P.remaining.filter((g) => g.home === t.id || g.away === t.id).length : 0;
  const sub = el("span", "pp-sub", t ? `${t.name}: ${left} game${left === 1 ? "" : "s"} left · what they need to get in` : "Pick a team to see everything it needs to make the playoffs");
  box.append(sectionSummary("🏆", "Playoff Picture", "", sub));
  paint(box, t);
  box.addEventListener("toggle", () => {
    if (!ctx.open) store.sset(openKey, box.open ? "1" : "0");
    if (box.open && !box.dataset.filled) fill(box, token);
  });
  root.replaceChildren(box);
  if (box.open) fill(box, token);
}

/** The section's icon and headline box take the team's colours. */
function paint(box, t) {
  const [a, c = a] = t?.colors ?? [];
  if (!a) return;
  const [dark, light] = luminance(a) <= luminance(c) ? [a, c] : [c, a];
  box.style.setProperty("--pp-dark", luminance(dark) > 0.2 ? "#1c2430" : dark);
  box.style.setProperty("--pp-light", luminance(light) < 0.12 ? "#ffffff" : light);
}

async function fill(box, token) {
  const c = ctx;
  box.dataset.filled = "1";
  const body = el("div", "pp-body");
  box.append(body);
  body.append(controls());
  if (!ctx.team) {
    body.append(el("p", "muted", "Choose a team above. Its odds, the results it needs, and the Cheer Chart show here."));
    return;
  }
  const wait = el("p", "pp-wait muted", "Playing out the rest of the season thousands of times…");
  body.append(wait);
  const A = await analysis();
  ctx = c; // another team's section may have drawn meanwhile
  if (token !== c.token) return;
  wait.remove();
  // A division title or #1 seed that's out of reach drops its tab instead of showing an
  // empty one (the headline says it's out of reach). Make playoffs always stays.
  const dead = (g) => g !== "playoffs" && A.odds[g] <= 0;
  if (dead(c.goal)) c.goal = "playoffs";
  for (const b of body.querySelectorAll(".pp-seg button")) {
    const g = b.dataset.goal;
    b.classList.toggle("on", g === c.goal);
    b.setAttribute("aria-checked", String(g === c.goal));
    b.hidden = dead(g);
  }
  const seg = body.querySelector(".pp-seg");
  if (seg && ![...seg.children].some((b) => !b.hidden && b.dataset.goal !== "playoffs")) seg.hidden = true;
  body.append(...results(A));
}

function controls() {
  const wrap = el("div", "pp-top");
  if (ctx.team) {
    const seg = el("div", "pp-seg");
    seg.setAttribute("role", "radiogroup");
    seg.setAttribute("aria-label", "Goal");
    const labels = { playoffs: "Make playoffs", division: `Win ${divName(ctx.team)}`, top: "#1 seed" };
    for (const g of Object.keys(GOALS)) {
      const b = el("button", g === ctx.goal ? "on" : null, labels[g]);
      b.type = "button";
      b.dataset.goal = g;
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(g === ctx.goal));
      b.addEventListener("click", () => { ctx.goal = g; saveState(); draw(); });
      seg.append(b);
    }
    wrap.append(seg);
  }
  return wrap;
}

function results(A) {
  const id = ctx.team;
  const tm = ctx.league.teamById.get(id);
  const goal = ctx.goal;
  const goalWords = { playoffs: "to make the playoffs", division: `to win the ${divName(id)}`, top: `to get the ${tm.conference}'s #1 seed` }[goal];
  const now = today(ctx.P, tm.conference);
  const mine = now.find((r) => r.team === id);

  // Headline: the odds, and where they'd be today.
  const odds = A.odds[goal];
  const status = odds >= 0.9995 ? "In every simulated finish" : odds <= 0 ? "Out in every simulated finish" : null;
  const seventh = now[6];
  const gap = mine.seed > 7 ? ((seventh.w - mine.w) + (mine.l - seventh.l)) / 2 : 0; // games back
  const hero = el("div", "pp-hero",
    el("div", "pp-big", el("div", "pp-pct", pctText(odds)), el("div", "pp-lbl", goalWords)),
    el("div", "pp-now",
      el("div", null, el("b", null, `${ord(mine.seed)} in the ${tm.conference}`), " if the season ended today"),
      el("div", "pp-meta", [
        status,
        mine.seed > 7 ? (gap > 0 ? `${gap === 1 ? "1 game" : `${gap} games`} behind the ${teamName(seventh.team)} for the last spot` : `tied with the ${teamName(seventh.team)} for the last spot, losing the tiebreaker`) : null,
        ...Object.keys(GOALS).filter((g) => g !== goal).map((g) => `${{ playoffs: "Playoffs", division: "Division", top: "#1 seed" }[g]}: ${A.odds[g] <= 0 ? "out of reach" : pctText(A.odds[g])}`),
      ].filter(Boolean).join(" · "))));

  const out = [hero];
  if (ctx.picks.size) out.push(picksBar());
  const grid = el("div", "pp-grid");
  grid.append(needs(A), rootFor(A), seedsTable(now, id));
  out.push(grid);
  const sims = A.buckets.reduce((s, b) => s + b.n, 0);
  const left = ctx.P.remaining.length - ctx.picks.size;
  out.push(el("p", "pp-foot muted",
    `From ${sims.toLocaleString()} simulated finishes of the ${left} game${left === 1 ? "" : "s"} left${ctx.picks.size ? " you haven't picked" : ""}, each one a coin flip (ties aren't simulated). `
    + "Seeding follows the NFL's tiebreakers down to strength of schedule; the point-based ones after that can't be known ahead, so they count as a coin flip. "
    + "\"In\" means it happened in every simulated finish, which is very likely but not a mathematical guarantee."));
  return out;
}

// ---- what they need ---------------------------------------------------------------

function needs(A) {
  const card = el("div", "pp-card pp-needs");
  const tm = ctx.league.teamById.get(ctx.team);
  const freeOwn = A.ownGames.filter((i) => !A.forced.has(i)).length;
  card.append(el("h3", null, `What the ${tm.name} need`, el("span", "muted", freeOwn ? ` · by how their ${freeOwn === 1 ? "last game goes" : `last ${freeOwn} go`}` : " · with their games picked")));
  const base = today(ctx.P, tm.conference).find((r) => r.team === ctx.team);
  // Each bucket's final record: today's plus its share of the remaining games.
  const forcedOwnWins = A.ownGames.filter((i) => A.forced.has(i) && A.forced.get(i) === (ctx.P.remaining[i].home === ctx.team ? 1 : 0)).length;
  const forcedOwnLosses = A.ownGames.filter((i) => A.forced.has(i)).length - forcedOwnWins;

  // Buckets where it never happens fold into one "or worse" line.
  const shown = [];
  for (const b of A.buckets) {
    const rate = b.odds[ctx.goal];
    const last = shown.at(-1);
    const sure = (r) => r <= 0 || r >= 0.9995;
    if (last && sure(rate) && sure(last.rate) && (rate <= 0) === (last.rate <= 0)) { last.to = b; continue; }
    shown.push({ b, rate });
  }
  for (const s of shown) {
    const b = s.b;
    const ownW = b.wins - forcedOwnWins, ownL = b.losses - forcedOwnLosses;
    const final = rec(base.w + b.wins, base.l + b.losses, base.t);
    let title;
    if (!freeOwn) title = `As picked (${final})`;
    else if (ownL === 0) title = `Win out (${final})`;
    else if (ownW === 0) title = `Lose out (${final})`;
    else title = `Go ${ownW}–${ownL} (${final})`;
    if (s.to) {
      const t = s.to, tw = t.wins - forcedOwnWins, tl = t.losses - forcedOwnLosses;
      if (s.b === A.buckets[0] && t === A.buckets.at(-1)) title = "Any finish";
      else if (s.b === A.buckets[0]) title = tl === freeOwn ? "Any finish" : `Go ${tw}–${tl} or better`;
      else title = `Go ${ownW}–${ownL} or worse`;
    }
    const v = verdict(s.rate);
    // Each path folds up; open unless you closed it (remembered for this tab).
    const box = el("details", `pp-path ${v}`, el("summary", "pp-hd", el("span", "pp-hd-t", title), badge(s.rate)));
    const shut = closedPaths();
    box.open = !shut.has(title);
    box.addEventListener("toggle", () => {
      const now = closedPaths();
      box.open ? now.delete(title) : now.add(title);
      store.sset(CLOSED_KEY, JSON.stringify([...now]));
    });
    if (s.to) box.append(el("p", "pp-line", s.rate <= 0 ? "Out in every simulated finish." : "In, whatever else happens."));
    else box.append(treeList(A, b));
    card.append(box);
  }
  return card;
}

function badge(rate) {
  const v = verdict(rate);
  return el("span", `pp-badge b-${v}`, v === "in" && rate >= 0.9995 ? "In" : v === "out" && rate <= 0 ? "Out" : pctText(rate));
}

function treeList(A, b) {
  const root = tree(A, b, ctx.goal);
  if (root.leaf) {
    const v = verdict(root.rate);
    return el("p", "pp-line", v === "in" ? (root.rate >= 0.9995 ? "In, whatever else happens." : `In ${pctText(root.rate)} of the time, whatever else happens.`)
      : v === "out" ? (root.rate <= 0 ? "Out, whatever else happens." : "Out almost every time: only a rare tiebreaker gets them in.")
        : `${pctText(root.rate)}: no single other result decides it.`);
  }
  return nodeList(A, root, new Map());
}

function nodeList(A, node, known) {
  const ul = el("ul", "pp-tree");
  const kids = [...node.children].sort((x, y) => y.node.rate - x.node.rate);
  for (const c of kids) {
    const f = A.features[node.feature];
    const vals = narrow(known.get(node.feature), c.values);
    const text = condText(A, f, vals);
    const li = el("li");
    if (c.node.leaf) {
      const v = verdict(c.node.rate);
      li.append(el("span", `pp-v v-${v}`, v === "in" ? "In" : v === "out" ? "Out" : pctText(c.node.rate)), " if ", text);
    } else {
      const next = new Map(known).set(node.feature, vals);
      li.append(el("span", "pp-if", "If "), text, ":", nodeList(A, c.node, next));
    }
    ul.append(li);
  }
  return ul;
}

const narrow = (prev, vals) => (prev ? vals.filter((v) => prev.includes(v)) : vals);

function condText(A, f, vals) {
  const R = ctx.P.remaining;
  const ids = ctx.P.ids;
  const wk = (gi) => (R[gi].week ? ` (wk ${R[gi].week})` : "");
  const strong = (s) => el("b", null, s);
  if (f.kind === "game") {
    const g = R[f.games[0]];
    const [w, l] = vals[0] === 1 ? [g.home, g.away] : [g.away, g.home];
    const span = el("span");
    if (f.own) { span.append("the ", w === ctx.team ? strong(`${teamName(w)} beat the ${teamName(l)}`) : strong(`${teamName(l)} lose to the ${teamName(w)}`), wk(f.games[0])); return span; }
    span.append("the ", strong(`${teamName(w)} beat the ${teamName(l)}`), wk(f.games[0]));
    return span;
  }
  if (f.kind === "series") {
    const a = teamName(ids[f.a]), b = teamName(ids[f.b]);
    const weeks = f.games.map((gi) => R[gi].week).filter(Boolean);
    const when = weeks.length ? ` (wk ${weeks.join(" & ")})` : "";
    const set = new Set(vals);
    const s = el("span");
    if (set.size === 1 && set.has(1)) s.append("the ", strong(`${a} and ${b} split`), ` their 2 games${when}`);
    else if (set.size === 1) s.append("the ", strong(`${set.has(0) ? a : b} sweep the ${set.has(0) ? b : a}`), when);
    else if (set.has(0) && set.has(2)) s.append(strong(`either the ${a} or the ${b} sweep`), ` their 2 games${when}`);
    else s.append("the ", strong(`${set.has(0) ? a : b} win at least 1`), ` of their 2 games with the ${set.has(0) ? b : a}${when}`);
    return s;
  }
  // wins: a rival's wins in its remaining (unpicked) games
  const name = teamName(ids[f.team]);
  const lo = Math.min(...vals), hi = Math.max(...vals), n = f.count;
  const picked = ctx.P.remaining.some((g, i) => A.forced.has(i) && (g.h === f.team || g.a === f.team));
  const of = picked ? `of their other ${n}` : `of their last ${n}`;
  const s = el("span", null, "the ");
  if (lo === 0 && hi === 0) s.append(strong(`${name} lose out`), picked ? " (the games you didn't pick)" : "");
  else if (lo === n && hi === n) s.append(strong(`${name} win out`), picked ? " (the games you didn't pick)" : "");
  else if (lo === 0) s.append(strong(`${name} lose at least ${n - hi}`), ` ${of}`);
  else if (hi === n) s.append(strong(`${name} win at least ${lo}`), ` ${of}`);
  else if (lo === hi) s.append(strong(`${name} go ${lo}–${n - lo}`), ` in ${picked ? `their other ${n}` : `their last ${n}`}`);
  else s.append(strong(`${name} win ${lo} to ${hi}`), ` ${of}`);
  return s;
}

// ---- root for / what-if ---------------------------------------------------------------

function rootFor(A) {
  const card = el("div", "pp-card pp-root");
  card.append(el("h3", null, "Cheer Chart", el("span", "muted", " · biggest swing first")));
  const sw = gameSwing(A, ctx.goal);
  const R = ctx.P.remaining;
  const rows = R.map((g, i) => ({ g, i, s: sw[i] })).filter((r) => r.s).map((r) => ({ ...r, d: Math.abs(r.s[0] - r.s[1]) }))
    // Smaller swings fall within simulation noise. Filter before pagination.
    .filter(r => r.d >= 0.02)
    .sort((x, y) => y.d - x.d || (x.g.week ?? 99) - (y.g.week ?? 99));
  if (!rows.length) {
    card.append(el("p", "pp-hint muted", "No remaining game changes these odds by 2 percentage points or more."));
    return card;
  }
  const ul = el("ul");
  const SHOW = 6;
  rows.forEach((r, k) => {
    const li = rowFor(r);
    if (k >= SHOW) li.hidden = true;
    ul.append(li);
  });
  card.append(ul);
  if (rows.length > SHOW) {
    const more = el("button", "pp-more", `Show all ${rows.length} games ▾`);
    more.type = "button";
    more.addEventListener("click", () => { ul.querySelectorAll("li[hidden]").forEach((li) => { li.hidden = false; }); more.remove(); });
    card.append(more);
  }
  card.append(el("p", "pp-hint muted", "Tap a team to pick it to win and see what changes. Picks stay until you clear them."));
  return card;
}

function rowFor({ g, s }) {
  const [ifHome, ifAway] = s;
  const fav = ifHome >= ifAway ? g.home : g.away;
  const other = fav === g.home ? g.away : g.home;
  const [hi, lo] = ifHome >= ifAway ? [ifHome, ifAway] : [ifAway, ifHome];
  const own = g.home === ctx.team || g.away === ctx.team;
  const what = el("span", "pp-what",
      el("span", null, el("b", null, teamName(fav)), own && fav === ctx.team ? " win" : ` over ${teamName(other)}`),
      el("span", "pp-delta", `${pctText(hi)} if so, ${pctText(lo)} if not`));
  const pick = el("span", "pp-pick");
  for (const id of [g.away, g.home]) {
    const b = el("button", null, id);
    b.type = "button";
    b.title = `Pick the ${teamName(id)} to win`;
    b.addEventListener("click", () => { ctx.picks.set(g.id, id); saveState(); drawAll(); });
    pick.append(b);
  }
  return el("li", null, el("span", "pp-wk", g.week ? `WK ${g.week}` : ""), what, pick);
}

function picksBar() {
  const bar = el("div", "pp-picks", el("span", "muted", "Your picks:"));
  const R = ctx.P.remaining;
  for (const [gid, win] of ctx.picks) {
    const g = R.find((x) => x.id === gid);
    if (!g) continue;
    const lose = win === g.home ? g.away : g.home;
    const b = el("button", "pp-chip", `${teamName(win)} beat ${teamName(lose)}${g.week ? ` wk ${g.week}` : ""} ✕`);
    b.type = "button";
    b.title = "Remove this pick";
    b.addEventListener("click", () => { ctx.picks.delete(gid); saveState(); drawAll(); });
    bar.append(b);
  }
  const clear = el("button", "pp-clear", "Clear");
  clear.type = "button";
  clear.addEventListener("click", () => { ctx.picks.clear(); saveState(); drawAll(); });
  bar.append(clear);
  return bar;
}

// ---- seeds today -----------------------------------------------------------------------

function seedsTable(now, id) {
  const tm = ctx.league.teamById.get(id);
  const card = el("div", "pp-card pp-seeds");
  card.append(el("h3", null, `${tm.conference} seeds if it ended today`));
  const table = el("table");
  const mine = now.findIndex((r) => r.team === id);
  const upto = Math.max(10, mine + 1);
  now.slice(0, upto).forEach((r, i) => {
    const t = ctx.league.teamById.get(r.team);
    const where = i < 4 ? divName(r.team).split(" ")[1] : i < 7 ? "Wild card" : "";
    const tr = el("tr", `${r.team === id ? "me" : ""}${i === 7 ? " cut" : ""}`.trim() || null,
      el("td", "sn", String(r.seed)),
      el("td", null, t.name),
      el("td", "rec", rec(r.w, r.l, r.t)),
      el("td", "muted", r.how ? `${where ? `${where} · ` : ""}${r.how}` : where));
    table.append(tr);
  });
  card.append(table);
  if (now.some((r, i) => i < upto && r.how)) card.append(el("p", "pp-hint muted", "Where a tie is broken, the note says how."));
  return card;
}
