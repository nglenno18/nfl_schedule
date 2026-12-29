import { gameButton } from "./game-open.js";
// Playoff Standings: a pop-up that steps (or swipes) through the seasons, like
// Division Rotation. A finished season shows its final seeds and everyone who
// missed. The season being played shows (from its halfway point) the seeds if
// it ended today, the teams still in the hunt, and each team's odds; tapping a
// team opens its full Playoff Picture breakdown in the same pop-up.

import { prepare, today, leagueOdds } from "./playoffs.js";
import { renderPlayoffs, breakdownReady, pctText } from "./playoff-view.js";
import { paintTeam } from "./colors.js";
import { loadSeason } from "./data.js";

function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c != null && c !== false) e.append(c);
  return e;
}

const ord = (n) => `${n}${["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10 < 4 ? n % 10 : 0]}`;
const rec = (w, l, t) => `${w}–${l}${t ? `–${t}` : ""}`;
const tick = () => new Promise((r) => setTimeout(r, 0));

let cached = null; // { season, P, odds: Promise }
function prepared(league, season) {
  if (cached?.season !== season) {
    const P = prepare(league, season);
    cached = { season, P, odds: leagueOdds(P, { tick }) };
  }
  return cached;
}

// Use the same cached real-season simulation as the standings dialog for
// the guided introduction. No fabricated records or odds.
export function activePlayoffOdds(league, season) {
  return breakdownReady(season) ? prepared(league, season).odds : null;
}

/** The regular season's games: how many are played, how many there are, and the week now being played. */
function progress(season) {
  const reg = season.games.filter((g) => (!g.type || g.type === "REG") && typeof g.home === "string");
  const left = reg.filter((g) => !g.result);
  return { played: reg.length - left.length, total: reg.length, week: Math.min(...left.map((g) => g.week ?? 99)) };
}

function oddsBadge(o) {
  if (!o) return el("span", "pl-odds wait", "…");
  const p = o.playoffs;
  if (p >= 0.9995) return el("span", "pl-odds b-in", "In");
  if (!o.alive) return el("span", "pl-odds b-out", "Out");
  return el("span", `pl-odds ${p >= 0.99 ? "b-in" : p <= 0.01 ? "b-out" : "b-maybe"}`, p <= 0 ? "under 1%" : pctText(p));
}

function confCard(league, P, conf, odds, mine, onPick, final, post = []) {
  const rows = today(P, conf);
  const seedOf = (id) => rows.find((r) => r.team === id)?.seed;
  const card = el("section", "pl-conf");
  card.dataset.conf = conf;
  card.append(el("h3", null, conf));
  const standings = final && post.length
    ? el("details", "pl-ranks", el("summary", null, conf + " standings"))
    : card;
  if (standings !== card) card.append(bracket(league, conf, post, allSeeds(P)), standings);
  const row = (r, note) => {
    const t = league.teamById.get(r.team);
    const ab = el("span", "pl-ab", t.id);
    paintTeam(ab, t);
    const b = el("button", `pl-row${mine.has(t.id) && !final ? " me" : ""}`,
      el("span", "pl-sn", String(r.seed)), ab,
      el("span", "pl-name", el("b", null, t.name), el("span", "pl-note muted", note)),
      el("span", "pl-rec", rec(r.w, r.l, r.t)),
      final ? finishBadge(t.id, r.seed, post) : oddsBadge(odds?.get(t.id)));
    if (final) { b.dataset.team = t.id; return b; }
    b.type = "button";
    b.title = `The ${t.location} ${t.name}' full Playoff Picture`;
    b.addEventListener("click", () => onPick(t.id));
    return b;
  };
  const list = el("div", "pl-list");
  rows.slice(0, 7).forEach((r, i) => {
    const where = i < 4 ? `${league.divisionById.get(league.teamById.get(r.team).division).name.split(" ")[1]} leader` : "Wild card";
    list.append(row(r, r.how ? `${where} · ${r.how}` : where));
  });
  standings.append(list);

  // In the hunt: everyone after the 7th seed that can still get in.
  const seventh = rows[6];
  // Games back, the usual way: half the win gap plus half the loss gap.
  const behind = (r) => ((seventh.w - r.w) + (r.l - seventh.l)) / 2;
  const rest = rows.slice(7);
  if (final) {
    const m = el("div", "pl-list");
    for (const r of rest) m.append(row(r, `${league.divisionById.get(league.teamById.get(r.team).division).name.split(" ")[1]} · ${ord(r.seed)} in the ${conf}`));
    standings.append(el("h4", "pl-hunt", "Missed the playoffs"), m);
    return card;
  }
  const hunt = rest.filter((r) => !odds || odds.get(r.team).alive);
  const out = odds ? rest.filter((r) => !odds.get(r.team).alive) : [];
  if (hunt.length) {
    const h = el("div", "pl-list");
    for (const r of hunt) {
      const gb = behind(r);
      h.append(row(r, gb > 0 ? `${gb} game${gb === 1 ? "" : "s"} back of the 7th seed` : gb === 0 ? "Even with the 7th seed, loses the tiebreaker" : "Ahead of the 7th seed on games, behind on win percentage"));
    }
    card.append(el("h4", "pl-hunt", "In the hunt"), h);
  }
  if (out.length) {
    card.append(el("p", "pl-out muted", el("b", null, "Out: "), out.map((r) => league.teamById.get(r.team).name).join(", ")));
  }
  return card;
}

// ---- past seasons: the playoff bracket -------------------------------------------------

const ROUND = { WC: "Wild Card", DIV: "Divisional", CON: "title", SB: "Super Bowl" };
const winner = (g) => (g.result.home > g.result.away ? g.home : g.away);
const loser = (g) => (g.result.home > g.result.away ? g.away : g.home);
const roman = (n) => [[50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]].reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, "");

/** Each team's final seed in its conference. */
function allSeeds(P) {
  const m = new Map([...today(P, "AFC"), ...today(P, "NFC")].map((r) => [r.team, r.seed]));
  return (id) => m.get(id);
}

/** How far a team went: "Won Super Bowl", "Lost Divisional", "Still in"… */
function finishBadge(id, seed, post) {
  if (seed > 7) return el("span", "pl-odds b-out", "Out");
  const lost = post.find((g) => loser(g) === id);
  const sb = post.find((g) => g.round === "SB");
  if (sb && winner(sb) === id) return el("span", "pl-odds pl-fin b-champ", "Won Super Bowl");
  if (!lost) return el("span", "pl-odds pl-fin b-in", post.length ? "Still in" : "In");
  const words = { WC: "Lost Wild Card", DIV: "Lost Divisional", CON: "Lost conf. title", SB: "Lost Super Bowl" }[lost.round];
  return el("span", `pl-odds pl-fin ${lost.round === "SB" ? "b-runner" : "b-lost"}`, words);
}

function champBanner(league, season, post) {
  const sb = post.find((g) => g.round === "SB");
  if (!sb) return null;
  const t = league.teamById.get(winner(sb)), o = league.teamById.get(loser(sb));
  const hi = Math.max(sb.result.home, sb.result.away), lo = Math.min(sb.result.home, sb.result.away);
  const box = el("div", "pl-champ",
    el("div", "pl-trophy", "🏆"),
    el("div", null,
      el("div", "pl-ch-l", `${season} champions · Super Bowl ${roman(season - 1965)}`),
      el("div", "pl-ch-n", `${t.location} ${t.name}`),
      el("div", "pl-ch-s", `Beat the ${o.name} ${hi}–${lo}${sb.result.overtime ? " in overtime" : ""}`)));
  box.style.setProperty("--c1", t.colors[0]);
  box.style.setProperty("--c2", t.colors[1] ?? t.colors[0]);
  return box;
}

/** Columns of one conference's bracket (Wild Card, Divisional, title), and the Super Bowl's. */
function bracketCols(league, conf, post, seedOf) {
  const inConf = (g) => league.teamById.get(g.home).conference === conf;
  const low = (g) => Math.min(seedOf(g.home) ?? 99, seedOf(g.away) ?? 99);
  const mini = (g) => {
    const w = winner(g), l = loser(g), side = (id, won) => {
      const ab = el("span", "pl-ab", id);
      paintTeam(ab, league.teamById.get(id));
      const d = el("div", won ? "w" : null, ab, el("span", "pl-bs", String(seedOf(id) ?? "")), el("b", null, String(id === g.home ? g.result.home : g.result.away)));
      d.dataset.team = id;
      return d;
    };
    const box = gameButton(g, "pl-bg", side(w, true), side(l, false));
    box.title = `${league.teamById.get(w).name} beat the ${league.teamById.get(l).name}${g.result.overtime ? " in overtime" : ""}`;
    return box;
  };
  const col = (title, games, lead = null) => el("div", "pl-bcol", el("h5", null, title), el("div", "pl-bgames", lead, ...games.sort((x, y) => low(x) - low(y)).map(mini)));
  const one = league.teams.find((t) => t.conference === conf && seedOf(t.id) === 1);
  const ab = el("span", "pl-ab", one.id);
  paintTeam(ab, one);
  const byeRow = el("div", "w", ab, el("span", "pl-bs", "1"), el("b", null, "Bye"));
  byeRow.dataset.team = one.id;
  const bye = el("div", "pl-bg bye", byeRow);
  return {
    cols: [
      col("Wild Card", post.filter((g) => g.round === "WC" && inConf(g)), bye),
      col("Divisional", post.filter((g) => g.round === "DIV" && inConf(g))),
      col(`${conf} title`, post.filter((g) => g.round === "CON" && inConf(g))),
    ],
    sb: () => col("Super Bowl", post.filter((g) => g.round === "SB")),
  };
}

/** One conference’s bracket: AFC advances left, NFC advances right. */
function bracket(league, conf, post, seedOf) {
  const { cols, sb } = bracketCols(league, conf, post, seedOf);
  if(conf==="AFC"){
    for(const c of cols)c.classList.add("mirror");
    return el("div","pl-bracket pl-bracket-one",sb(),...cols.reverse());
  }
  return el("div", "pl-bracket pl-bracket-one", ...cols, sb());
}

/** Both conferences in one bracket, for wide screens: NFC from the left, AFC mirrored from the right, Super Bowl in the middle. */
function fullBracket(league, post, seedOf) {
  const afc = bracketCols(league, "AFC", post, seedOf), nfc = bracketCols(league, "NFC", post, seedOf);
  for (const c of afc.cols) c.classList.add("mirror");
  return el("div", "pl-bracket pl-bracket-full", ...nfc.cols, afc.sb(), ...afc.cols.reverse());
}

let open = null;

/** Seasons with standings to show: finished ones, and the one being played once it's halfway. */
export async function standingsSeasons(index) {
  const out = [];
  for (const e of index) {
    if (e.status === "final") out.push(e);
    else if (e.status === "in_progress") {
      const season = await loadSeason(e).catch(() => null);
      if (season && halfway(season)) out.push(e);
    }
  }
  return out;
}

function halfway(season) {
  const { played, total } = progress(season);
  return total > 0 && played >= total / 2;
}

/**
 * Open Playoff Standings. entries: from standingsSeasons(); year: the season to
 * open on; mine: team ids to highlight (the picked teams).
 */
export async function openLeaguePlayoffs(league, entries, year, mine = new Set(), { initialTeam = null } = {}) {
  open?.close();
  let i = Math.max(0, entries.findIndex((e) => e.season === year));

  const close = el("button", "rot-close", "×");
  close.setAttribute("aria-label", "Close");
  const prev = el("button", "rot-step", "‹"), next = el("button", "rot-step", "›");
  prev.setAttribute("aria-label", "Previous season");
  next.setAttribute("aria-label", "Next season");
  const yr = el("b", "rot-year");
  const stepper = el("div", "rot-stepper", prev, yr, next);
  const sub = el("span", "muted");
  const titleText = el("b", null, "Playoff Standings");
  const back = el("button", "pl-back", "‹ All teams");
  back.hidden = true;
  for (const b of [close, prev, next, back]) b.type = "button";
  const seg = el("div", "pl-seg");
  seg.setAttribute("role", "tablist");
  const body = el("div", "rot-scroll");
  const dlg = el("dialog", "rot-dialog pl-dialog",
    el("div", "rot-top", el("span", "rot-ic big pl-ic", "🏆"), el("div", "rot-title", titleText, sub), close),
    stepper, el("div", "pl-bar", back, seg), body);
  dlg.setAttribute("aria-label", "Playoff standings");

  // Phones show one conference at a time (tabs); wider screens show both.
  const tabs = ["AFC", "NFC"].map((c) => {
    const b = el("button", null, c);
    b.type = "button";
    b.setAttribute("role", "tab");
    b.addEventListener("click", () => setConf(c));
    seg.append(b);
    return b;
  });
  function setConf(c) {
    dlg.dataset.conf = c;
    tabs.forEach((b) => { b.classList.toggle("on", b.textContent === c); b.setAttribute("aria-selected", String(b.textContent === c)); });
  }
  setConf([...mine].map((id) => league.teamById.get(id)?.conference)[0] ?? "AFC");

  let view = "table", scrollY = 0, cur = null, token = 0; // cur: { season, P, odds, final }
  function showTable(dir = 0) {
    view = "table";
    back.hidden = true;
    seg.hidden = false;
    stepper.hidden = false;
    titleText.textContent = "Playoff Standings";
    const { season, P, odds, final } = cur;
    const post = final ? (season.playoffs ?? []).map(g => ({...g, season:season.season, type:"POST"})) : [];
    sub.textContent = final ? (post.length ? "Playoff bracket and final seeds" : "Final seeds") : `If the season ended today, week ${progress(season).week}`;
    const grid = el("div", "pl-grid",
      confCard(league, P, "AFC", odds, mine, showTeam, final, post),
      confCard(league, P, "NFC", odds, mine, showTeam, final, post));
    const foot = el("p", "pp-foot muted", final
      ? `Seeds from the ${season.season} regular season; the number by each team in the bracket is its seed.`
      : odds
        ? `Odds from ${(3000).toLocaleString()} simulated finishes of the ${P.remaining.length} games left, each a coin flip, seeded with the NFL's tiebreakers. "Out" means they missed in every finish, even winning out. Tap a team for its full picture.`
        : "Working out everyone's odds…");
    const wrap = el("div", "rot-body", final ? champBanner(league, season.season, post) : null, final && post.length ? fullBracket(league, post, allSeeds(P)) : null, grid, foot);
    if (dir) wrap.classList.add(dir > 0 ? "from-right" : "from-left");
    body.replaceChildren(wrap);
    body.scrollTop = dir ? 0 : scrollY;
  }
  function showTeam(id) {
    scrollY = body.scrollTop;
    view = "team";
    const t = league.teamById.get(id);
    back.hidden = false;
    seg.hidden = true;
    stepper.hidden = true;
    titleText.textContent = `${t.location} ${t.name}`;
    sub.textContent = "What they need to make the playoffs";
    const slot = el("div", "playoffs pl-team");
    body.replaceChildren(slot);
    body.scrollTop = 0;
    if (breakdownReady(cur.season)) renderPlayoffs(slot, league, cur.season, [id], { open: true });
    else slot.append(el("p", "muted", "The regular season is over, so the seeds are set."));
  }
  back.addEventListener("click", () => showTable());

  async function show(n, dir = 0) {
    i = Math.min(entries.length - 1, Math.max(0, n));
    const entry = entries[i], t = ++token;
    yr.textContent = entry.season;
    prev.disabled = i === 0;
    next.disabled = i === entries.length - 1;
    const season = await loadSeason(entry);
    if (t !== token) return;
    const { played, total } = progress(season);
    const final = played === total;
    if (final) cur = { season, P: prepare(league, season), odds: null, final };
    else {
      const c = prepared(league, season);
      cur = { season, P: c.P, odds: null, final };
      c.odds.then((o) => { if (t === token && cur.season === season) { cur.odds = o; if (view === "table" && dlg.open) showTable(); } });
    }
    scrollY = 0;
    picked = null;
    showTable(dir);
    for (const k of [i - 1, i + 1]) if (entries[k]) loadSeason(entries[k]);
  }
  prev.addEventListener("click", () => show(i - 1, -1));
  next.addEventListener("click", () => show(i + 1, 1));

  // Past seasons: tap (or hover) a team in the bracket or the list to light it up in both.
  const light = (cls, id) => {
    for (const n of dlg.querySelectorAll(`.${cls}`)) n.classList.remove(cls);
    if (id) for (const n of dlg.querySelectorAll(`[data-team="${id}"]`)) n.classList.add(cls);
  };
  let picked = null;
  // The teams the picked team beat in the playoffs get a lighter mark, and their row says so.
  const ROUND_WORDS = { WC: "Wild Card", DIV: "Divisional", CON: "title game", SB: "Super Bowl" };
  function markBeaten(id) {
    for (const n of dlg.querySelectorAll(".beat")) n.classList.remove("beat");
    for (const n of dlg.querySelectorAll(".pl-note[data-was]")) { n.textContent = n.dataset.was; delete n.dataset.was; }
    if (!id || !cur?.final) return;
    for (const g of cur.season.playoffs ?? []) {
      if (winner(g) !== id) continue;
      const l = loser(g);
      for (const n of dlg.querySelectorAll(`[data-team="${l}"]`)) {
        n.classList.add("beat");
        const note = n.querySelector(".pl-note");
        if (note) { note.dataset.was = note.textContent; note.textContent = `Lost to ${id} · ${ROUND_WORDS[g.round]}`; }
      }
    }
  }
  body.addEventListener("click", (e) => {
    const n = e.target.closest("[data-team]");
    picked = n && n.dataset.team !== picked ? n.dataset.team : null;
    light("hl", picked);
    markBeaten(picked);
  });
  body.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse" && matchMedia("(hover: hover)").matches) light("hov", e.target.closest("[data-team]")?.dataset.team); });
  body.addEventListener("pointerleave", () => light("hov", null));
  close.addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); // tap outside the card
  dlg.addEventListener("keydown", (e) => {
    if (view !== "table") return;
    if (e.key === "ArrowLeft") show(i - 1, -1);
    if (e.key === "ArrowRight") show(i + 1, 1);
  });
  // Swipe left or right to change season, as in Division Rotation.
  let sx = 0, sy = 0;
  dlg.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  dlg.addEventListener("touchend", (e) => {
    if (view !== "table") return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) dx < 0 ? show(i + 1, 1) : show(i - 1, -1);
  });
  dlg.addEventListener("close", () => { dlg.remove(); if (open === dlg) open = null; });

  document.body.append(dlg);
  open = dlg;
  dlg.showModal();
  await show(i);
  if (initialTeam && dlg.open && cur && !cur.final && league.teamById.has(initialTeam)) showTeam(initialTeam);
  return dlg;
}
