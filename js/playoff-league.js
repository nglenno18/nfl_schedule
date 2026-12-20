// League Playoff Picture: a pop-up with both conferences' seeds if the season
// ended today, the teams still in the hunt, and each team's odds. Tapping a team
// opens its full Playoff Picture breakdown in the same pop-up. Opened from the
// Playoff standings button beside the Division rotation button.

import { prepare, today, leagueOdds } from "./playoffs.js";
import { renderPlayoffs, breakdownReady, pctText } from "./playoff-view.js";
import { paintTeam } from "./colors.js";

function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c != null && c !== false) e.append(c);
  return e;
}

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

function confCard(league, P, conf, odds, mine, onPick) {
  const rows = today(P, conf);
  const card = el("section", "pl-conf");
  card.dataset.conf = conf;
  card.append(el("h3", null, conf));
  const row = (r, note) => {
    const t = league.teamById.get(r.team);
    const ab = el("span", "pl-ab", t.id);
    paintTeam(ab, t);
    const b = el("button", `pl-row${mine.has(t.id) ? " me" : ""}`,
      el("span", "pl-sn", String(r.seed)), ab,
      el("span", "pl-name", el("b", null, t.name), el("span", "pl-note muted", note)),
      el("span", "pl-rec", rec(r.w, r.l, r.t)),
      oddsBadge(odds?.get(t.id)));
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
  card.append(list);

  // In the hunt: everyone after the 7th seed that can still get in.
  const seventh = rows[6];
  // Games back, the usual way: half the win gap plus half the loss gap.
  const behind = (r) => ((seventh.w - r.w) + (r.l - seventh.l)) / 2;
  const rest = rows.slice(7);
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

let open = null;

/**
 * Open the league Playoff Picture for `entry` (the season being played).
 * mine: team ids to highlight (the picked teams).
 */
export async function openLeaguePlayoffs(league, season, mine = new Set()) {
  open?.close();
  const { P, odds } = prepared(league, season);
  const { played, total, week } = progress(season);
  const over = played === total;
  const canBreak = breakdownReady(season);

  const close = el("button", "rot-close", "×");
  close.type = "button";
  close.setAttribute("aria-label", "Close");
  const sub = el("span", "muted");
  const titleText = el("b", null, "Playoff Standings");
  const back = el("button", "pl-back", "‹ All teams");
  back.type = "button";
  back.hidden = true;
  const seg = el("div", "pl-seg");
  seg.setAttribute("role", "tablist");
  const body = el("div", "rot-scroll");
  const dlg = el("dialog", "rot-dialog pl-dialog",
    el("div", "rot-top", el("span", "rot-ic big pl-ic", "🏆"), el("div", "rot-title", titleText, sub), close),
    el("div", "pl-bar", back, seg), body);
  dlg.setAttribute("aria-label", "Playoff standings");

  // Phones show one conference at a time (tabs or a swipe); wider screens show both.
  let conf = [...mine].map((id) => league.teamById.get(id)?.conference)[0] ?? "AFC";
  const tabs = ["AFC", "NFC"].map((c) => {
    const b = el("button", null, c);
    b.type = "button";
    b.setAttribute("role", "tab");
    b.addEventListener("click", () => setConf(c));
    seg.append(b);
    return b;
  });
  function setConf(c) {
    conf = c;
    dlg.dataset.conf = c;
    tabs.forEach((b) => { b.classList.toggle("on", b.textContent === c); b.setAttribute("aria-selected", String(b.textContent === c)); });
  }
  setConf(conf);

  let view = "table", scrollY = 0, oddsNow = null;
  function showTable(o) {
    view = "table";
    back.hidden = true;
    seg.hidden = false;
    titleText.textContent = "Playoff Standings";
    sub.textContent = over ? `${season.season} final seeds` : `${season.season} · if the season ended today, week ${week}`;
    const grid = el("div", "pl-grid",
      confCard(league, P, "AFC", o, mine, showTeam),
      confCard(league, P, "NFC", o, mine, showTeam));
    const foot = el("p", "pp-foot muted", o
      ? `Odds from ${(3000).toLocaleString()} simulated finishes of the ${P.remaining.length} games left, each a coin flip, seeded with the NFL's tiebreakers. "Out" means they missed in every finish, even winning out. Tap a team for its full picture.`
      : "Working out everyone's odds…");
    body.replaceChildren(grid, foot);
    body.scrollTop = scrollY;
  }
  function showTeam(id) {
    scrollY = body.scrollTop;
    view = "team";
    const t = league.teamById.get(id);
    back.hidden = false;
    seg.hidden = true;
    titleText.textContent = `${t.location} ${t.name}`;
    sub.textContent = "What they need to make the playoffs";
    const slot = el("div", "playoffs pl-team");
    body.replaceChildren(slot);
    body.scrollTop = 0;
    if (canBreak) renderPlayoffs(slot, league, season, [id], { open: true });
    else slot.append(el("p", "muted", over ? "The regular season is over, so the seeds are set." : "The full breakdown opens at the halfway point of the season."));
  }
  back.addEventListener("click", () => showTable(oddsNow));

  close.addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); // tap outside the card
  dlg.addEventListener("keydown", (e) => {
    if (view !== "table") return;
    if (e.key === "ArrowLeft") setConf("AFC");
    if (e.key === "ArrowRight") setConf("NFC");
  });
  // Swipe between the conferences on a phone.
  let sx = 0, sy = 0;
  dlg.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  dlg.addEventListener("touchend", (e) => {
    if (view !== "table") return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) setConf(dx < 0 ? "NFC" : "AFC");
  });
  dlg.addEventListener("close", () => { dlg.remove(); if (open === dlg) open = null; });

  document.body.append(dlg);
  open = dlg;
  dlg.showModal();
  showTable(null);
  oddsNow = await odds;
  if (dlg.open && view === "table") showTable(oddsNow);
}
