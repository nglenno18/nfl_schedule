// Renders the schedule for a set of games. No state lives here: app.js
// decides what is in view and calls renderSchedule() again on every change.
//
// The view is built per season, so a multi-year view (several seasons for one
// team or division) only needs app.js to pass more than one season.

import { isDecided, sideLabel, MATCHUP_LABELS, isAnnounced } from "./data.js";
import { renderTimeline, closeTile } from "./timeline.js";
import { renderStadiumPanel, stadiumOf } from "./stadiums.js";

function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c != null && c !== false) e.append(c);
  return e;
}

// ---- dates -----------------------------------------------------------------

const fmtDay = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" });
const fmtDayUTC = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const fmtShort = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
const fmtShortUTC = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", timeZone: "UTC" });
const fmtTime = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", timeZoneName: "short" });

/** A Date for sorting, or null. Kickoff when set, otherwise the date (noon UTC). */
function when(g) {
  if (isDecided(g.kickoff)) return new Date(g.kickoff);
  if (isDecided(g.date)) return new Date(`${g.date}T12:00:00Z`);
  return null;
}

/** "Sun, Sep 13 · 1:00 PM EDT" in the viewer's time zone, only the parts that are decided. */
function whenText(g) {
  if (isDecided(g.kickoff)) {
    const d = new Date(g.kickoff);
    return `${fmtDay.format(d)} · ${fmtTime.format(d)}`;
  }
  if (isDecided(g.date)) return fmtDayUTC.format(new Date(`${g.date}T12:00:00Z`));
  return null;
}

const byWhen = (a, b) => (when(a)?.getTime() ?? Infinity) - (when(b)?.getTime() ?? Infinity) || a.id.localeCompare(b.id);

function dayRange(games) {
  const days = games
    .filter((g) => when(g))
    .sort(byWhen)
    .map((g) => (isDecided(g.kickoff) ? fmtShort.format(new Date(g.kickoff)) : fmtShortUTC.format(new Date(`${g.date}T12:00:00Z`))));
  if (!days.length) return null;
  return days[0] === days.at(-1) ? days[0] : `${days[0]} – ${days.at(-1)}`;
}

// ---- names -----------------------------------------------------------------

function teamName(league, side, short) {
  if (typeof side !== "string") return sideLabel(league, side);
  const t = league.teamById.get(side);
  if (!t) return side;
  return short ? t.name : `${t.location} ${t.name}`;
}

// ---- one game --------------------------------------------------------------

/**
 * One game card.
 * focus: the team id the view is about (team scope), so the card reads
 *        "@ Texans  W 36–31"; null in multi-team views ("Bills @ Texans").
 */
function gameCard(league, g, { focus, explain, showWhen, hideChip }) {
  const card = el("article", "game");
  card.dataset.id = g.id;

  const line = el("div", "matchup");
  if (focus) {
    const home = g.home === focus;
    const opp = home ? g.away : g.home;
    line.append(el("span", "at", home ? "vs" : "@"), " ", el("span", "team", teamName(league, opp)));
  } else {
    // Once a game is played, the loser's name is dimmed so the score reads at a glance.
    const r = g.result;
    const lost = (side) => isDecided(r) && (side === "home" ? r.home < r.away : r.away < r.home);
    line.append(
      el("span", lost("away") ? "team lost" : "team", teamName(league, g.away)),
      el("span", "at", " @ "),
      el("span", lost("home") ? "team lost" : "team", teamName(league, g.home)),
    );
  }
  if (isDecided(g.result)) line.append(resultBadge(g, focus));
  card.append(line);

  const meta = el("div", "meta");
  const w = showWhen ? whenText(g) : null;
  if (w) meta.append(el("span", "when", w));
  else if (showWhen) meta.append(el("span", "when tbd", isDecided(g.week) ? "Date TBD" : "Week and date TBD"));
  if (isDecided(g.network)) meta.append(el("span", null, g.network));
  if (isDecided(g.venue)) {
    const v = g.venue;
    meta.append(el("span", "venue", [v.name, v.city].filter(Boolean).join(", ")));
  } else if (focus && stadiumOf(league, g)) {
    // Following one team: say where the game is, once that's decided.
    const t = league.teamById.get(g.home);
    meta.append(el("span", "venue", `${t.stadium.name}, ${t.stadium.city}`));
  }
  if (isDecided(g.matchup) && !hideChip) meta.append(el("span", `chip m-${g.matchup}`, MATCHUP_LABELS[g.matchup] ?? g.matchup));
  card.append(meta);

  if (isDecided(g.explanation)) {
    const d = el("details", "why");
    d.open = explain;
    d.append(el("summary", null, "Why they play"), el("p", null, g.explanation));
    card.append(d);
  }
  return card;
}

function resultBadge(g, focus) {
  const { home, away, overtime } = g.result;
  const ot = overtime ? " OT" : "";
  if (focus) {
    const us = g.home === focus ? home : away;
    const them = g.home === focus ? away : home;
    const r = us > them ? "W" : us < them ? "L" : "T";
    return el("span", `result r-${r}`, `${r} ${us}–${them}${ot}`);
  }
  return el("span", "result", `${away}–${home}${ot}`);
}

// ---- a season --------------------------------------------------------------

/** Week-by-week timeline for an announced season. */
function announcedSeason(league, season, games, opts) {
  const frag = el("div", "weeks");
  const weeks = season.weeks ?? Math.max(0, ...games.map((g) => g.week ?? 0));
  const byes = opts.filtered ? {} : season.byes ?? {};
  const nextWeek = upNextWeek(season, games);

  for (let w = 1; w <= weeks; w++) {
    const wk = games.filter((g) => g.week === w).sort(byWhen);
    const bye = [...opts.teamIds].filter((id) => byes[id] === w);
    if (!wk.length && !bye.length) continue;

    const sec = el("section", "week");
    sec.id = `s${season.season}-w${w}`;
    if (w === nextWeek) sec.classList.add("next");
    const range = dayRange(wk);
    sec.append(
      el("h3", null, `Week ${w}`, range ? el("span", "range", range) : null, w === nextWeek ? el("span", "badge", "Up next") : null),
    );
    const list = el("div", "games");
    for (const g of wk) list.append(gameCard(league, g, { ...opts, showWhen: true }));
    if (bye.length) {
      const names = bye.map((id) => teamName(league, id, true)).join(", ");
      list.append(el("div", "bye", opts.focus ? "Bye week" : `Bye: ${names}`));
    }
    sec.append(list);
    frag.append(sec);
  }
  // Games without a week (none today, but the format allows it).
  const loose = games.filter((g) => !isDecided(g.week));
  if (loose.length) frag.append(groupSection(league, "Week TBD", loose, opts));
  return frag;
}

/** First week with an unplayed game, while the season is under way. */
function upNextWeek(season, games) {
  if (season.status !== "in_progress") return null;
  const open = games.filter((g) => !isDecided(g.result) && isDecided(g.week));
  return open.length ? Math.min(...open.map((g) => g.week)) : null;
}

const MATCHUP_ORDER = Object.keys(MATCHUP_LABELS);
const byMatchup = (a, b) => MATCHUP_ORDER.indexOf(a.matchup) - MATCHUP_ORDER.indexOf(b.matchup) || a.id.localeCompare(b.id);

/**
 * A projected season has no weeks, so its list is grouped by the formula's
 * game types (the same groups as the timeline's columns), home games first.
 */
function projectedSeason(league, season, games, opts) {
  const frag = el("div", "weeks projected");
  const homeFirst = (a, b) => (opts.focus ? (b.home === opts.focus) - (a.home === opts.focus) : 0) || byMatchup(a, b);
  for (const m of MATCHUP_ORDER) {
    const list = games.filter((g) => g.matchup === m).sort(homeFirst);
    if (list.length) frag.append(groupSection(league, `${MATCHUP_LABELS[m]} (${list.length})`, list, { ...opts, hideChip: true }));
  }
  const other = games.filter((g) => !MATCHUP_ORDER.includes(g.matchup));
  if (other.length) frag.append(groupSection(league, "Other games", other, opts));
  return frag;
}

function groupSection(league, title, games, opts) {
  const sec = el("section", "week");
  sec.append(el("h3", null, title));
  const list = el("div", "games");
  for (const g of games) list.append(gameCard(league, g, { ...opts, showWhen: true }));
  sec.append(list);
  return sec;
}

const STATUS_NOTE = {
  projected: "Projected from the NFL's scheduling formula: opponents and home/away only. Dates and times arrive when the NFL releases the schedule, usually in May.",
  announced: "Official schedule.",
  in_progress: "Official schedule, with scores so far.",
  final: "Final scores.",
};

const SHORT_NOTE = {
  projected: "Projected: opponents and home/away only.",
  announced: "Official schedule.",
  in_progress: "Official schedule, with scores so far.",
  final: "Final scores.",
};

/**
 * Render everything into `root`.
 * view = { seasons: [seasonFile], games: [game with .season], teamIds: Set, focus: teamId|null, explain: bool, mode: "timeline"|"list" }
 */
export function renderSchedule(root, summary, league, view) {
  closeTile();
  root.replaceChildren();
  summary.replaceChildren();
  if (view.stadiumPanel) summary.append(renderStadiumPanel(league, view.stadiumPanel));

  // With a stadium filter, seasons with no matching games are left out.
  const seasons = view.filtered ? view.seasons.filter((s) => view.games.some((g) => g.season === s.season)) : view.seasons;
  const multi = seasons.length > 1;
  if (view.filtered && !seasons.length) root.append(el("p", "muted", "No upcoming games match the stadium and opponent filters."));
  seasons.forEach((season, i) => {
    const games = view.games.filter((g) => g.season === season.season);
    const opts = { focus: view.focus, explain: view.explain, teamIds: view.teamIds, filtered: view.filtered };

    const head = el("div", "season-head");
    if (multi) head.append(el("h2", null, `${season.season} season`));
    const note = el("p", "muted note", (multi && i > 0 ? SHORT_NOTE : STATUS_NOTE)[season.status] ?? "");
    if (isAnnounced(season.status) && games.some((g) => isDecided(g.kickoff))) {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      note.append(` Times are in your time zone (${tz.replace(/_/g, " ")}).`);
    }
    head.append(note);
    if (view.focus && isDecided(season.status) && games.some((g) => isDecided(g.result))) head.append(record(games, view.focus));
    // One team, or one whole division (its teams share the same rotation).
    const oneDiv = !view.focus && view.teamIds.size > 1 && league.divisions.find((d) => [...view.teamIds].every((id) => d.teams.includes(id)));
    if (view.focus) head.append(divisionsPlayed(league, season, view.focus));
    else if (oneDiv) head.append(divisionsPlayed(league, season, [...view.teamIds][0], oneDiv.name));
    const next = isAnnounced(season.status) ? upNextWeek(season, games) : null;
    if (next && next > 1 && view.mode !== "timeline") {
      const a = el("a", "jump", `Jump to week ${next} (up next)`);
      a.href = `#s${season.season}-w${next}`;
      a.addEventListener("click", (e) => {
        e.preventDefault(); // the URL hash holds the filters, so scroll without touching it
        document.getElementById(`s${season.season}-w${next}`)?.scrollIntoView({ behavior: "smooth" });
      });
      head.append(a);
    }
    (multi ? root : summary).append(head);

    if (!games.length) {
      root.append(el("p", "muted", view.filtered ? "No upcoming games match the filters this season." : "No games in this view."));
      return;
    }
    if (view.mode === "timeline") {
      root.append(renderTimeline(league, season, games, {
        ...opts,
        nextWeek: next,
        legend: i === 0,
        filtered: view.filtered,
        // The tile opens with the explanation showing: that's what it's for.
        card: (g, team) => gameCard(league, g, { focus: team, explain: true, showWhen: true }),
      }));
      return;
    }
    root.append(isAnnounced(season.status) && games.some((g) => isDecided(g.week))
      ? announcedSeason(league, season, games, opts)
      : projectedSeason(league, season, games, opts));
  });
}

/**
 * Which divisions a team plays this season, by matchup type, from the whole
 * season (filters don't change it). Standings and 17th-game opponents show
 * the team once it's known: "NFC East (Eagles)".
 */
const DIV_LABELS = {
  division: "Division",
  conference_rotation: "Same conference",
  interconference_rotation: "Other conference",
  conference_standings: "Standings",
  interconference_17th: "17th game",
};

function divisionsPlayed(league, season, team, groupName = null) {
  const divOf = (id) => league.divisions.find((d) => d.teams.includes(id));
  const groups = new Map(Object.keys(MATCHUP_LABELS).map((k) => [k, new Map()]));
  for (const g of season.games) {
    if (g.type && g.type !== "REG") continue;
    if (g.home !== team && g.away !== team) continue;
    const opp = g.home === team ? g.away : g.home;
    const div = typeof opp === "string" ? divOf(opp) : league.divisionById.get(opp.division);
    const m = groups.get(g.matchup);
    if (!m || !div) continue;
    if (!m.has(div.id)) m.set(div.id, { div, teams: new Set() });
    if (typeof opp === "string") m.get(div.id).teams.add(opp);
  }
  const who = groupName ?? league.teamById.get(team).name;
  const nameOf = (type, { div, teams }) => (type === "division" || type.endsWith("_rotation") || !teams.size || groupName
    ? div.name : `${div.name} (${[...teams].map((id) => league.teamById.get(id).name).join(", ")})`);
  const ui = localStorage.getItem("nfl-schedule:divui");
  if (ui === "list2") return divsList2(league, who, groups, divOf(team), nameOf);
  if (ui === "sentence2") return divsSentence2(who, groups, nameOf);
  if (ui === "table") return divsTable(who, groups, nameOf);
  if (ui === "sentence") return divsSentence(who, groups, nameOf, league.divisionById.get(divOf(team).id));
  if (ui === "grid") return divsGrid(league, who, groups, divOf(team), nameOf);
  const box = el("div", "divs-played");
  box.append(el("span", "divs-h", `${who} play:`));
  for (const [type, m] of groups) {
    if (!m.size) continue;
    const full = type === "division" || type.endsWith("_rotation");
    const names = [...m.values()].map(({ div, teams }) => full || !teams.size || groupName
      ? div.name
      : `${div.name} (${[...teams].map((id) => league.teamById.get(id).name).join(", ")})`);
    box.append(el("span", `divs-item m-${type}`, el("span", "divs-k", DIV_LABELS[type]), ` ${names.join(", ")}`));
  }
  return box;
}

const LABELS2 = {
  division: "Intra-division ×2",
  conference_rotation: "Intra-conference",
  interconference_rotation: "Inter-conference",
  conference_standings: "Intra-conf. standings",
  interconference_17th: "Inter-conf. 17th game",
};

// Refined A: list with intra/inter wording, a colour key per row, and a tiny league grid.
function divsList2(league, who, groups, own, nameOf) {
  const dl = el("dl", "divs-table divs-list2");
  const typeOf = new Map();
  for (const [type, m] of groups) {
    if (!m.size) continue;
    for (const id of m.keys()) typeOf.set(id, type);
    dl.append(el("dt", null, el("i", `dk t-${type}`), LABELS2[type]), el("dd", null, [...m.values()].map((v) => nameOf(type, v)).join(" · ")));
  }
  const mini = el("div", "divs-mini");
  mini.setAttribute("aria-hidden", "true");
  mini.append(el("span"));
  for (const r of ["E", "N", "S", "W"]) mini.append(el("span", "dm-h", r));
  for (const conf of league.conferences) {
    mini.append(el("span", "dm-h", conf.id));
    for (const r of ["East", "North", "South", "West"]) {
      const d = league.divisions.find((x) => x.conference === conf.id && x.name.endsWith(r));
      mini.append(el("span", `dm-c dk${typeOf.has(d.id) ? ` t-${typeOf.get(d.id)}` : ""}`));
    }
  }
  return el("div", "divs-wrap", el("p", "divs-cap", `Who the ${who} play`), el("div", "divs-row", dl, mini));
}

// Refined B: the sentence with the same wording.
function divsSentence2(who, groups, nameOf) {
  const get = (t) => [...groups.get(t).values()].map((v) => nameOf(t, v));
  const and = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0] ?? "");
  const b = (t) => el("b", null, t);
  const p = el("p", "divs-sentence");
  p.append(`The ${who} play their division, the `, b(and(get("division"))), ", twice. Intra-conference: all of the ", b(and(get("conference_rotation"))),
    ". Inter-conference: all of the ", b(and(get("interconference_rotation"))), ".");
  if (get("conference_standings").length) p.append(" By standings: ", b(and(get("conference_standings"))), ".");
  if (get("interconference_17th").length) p.append(" 17th game: ", b(and(get("interconference_17th"))), ".");
  return p;
}

// Option A: a compact two-column list.
function divsTable(who, groups, nameOf) {
  const dl = el("dl", "divs-table");
  for (const [type, m] of groups) {
    if (!m.size) continue;
    dl.append(el("dt", null, DIV_LABELS[type]), el("dd", null, [...m.values()].map((v) => nameOf(type, v)).join(" · ")));
  }
  return el("div", "divs-wrap", el("p", "divs-cap", `Who the ${who} play`), dl);
}

// Option B: one plain sentence.
function divsSentence(who, groups, nameOf) {
  const get = (t) => [...groups.get(t).values()].map((v) => nameOf(t, v));
  const and = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0] ?? "");
  const p = el("p", "divs-sentence");
  const b = (t) => el("b", null, t);
  const parts = [`The ${who} play the `, b(and(get("division"))), " twice, every team in the ", b(and(get("conference_rotation"))), " and ", b(and(get("interconference_rotation")))];
  if (get("conference_standings").length) parts.push(", the same-place finishers in the ", b(and(get("conference_standings"))));
  if (get("interconference_17th").length) parts.push(", and one ", b(and(get("interconference_17th"))), " team (17th game)");
  parts.push(".");
  p.append(...parts);
  return p;
}

// Option C: all 8 divisions as a mini grid, shaded by how they're played.
function divsGrid(league, who, groups, own, nameOf) {
  const typeOf = new Map();
  const detail = new Map();
  for (const [type, m] of groups) for (const [id, v] of m) { typeOf.set(id, type); detail.set(id, nameOf(type, v)); }
  const box = el("div", "divs-grid-wrap");
  const grid = el("div", "divs-grid");
  grid.append(el("span", "dg-corner"));
  for (const r of ["East", "North", "South", "West"]) grid.append(el("span", "dg-col", r));
  for (const conf of league.conferences) {
    grid.append(el("span", "dg-row", conf.id));
    for (const r of ["East", "North", "South", "West"]) {
      const d = league.divisions.find((x) => x.conference === conf.id && x.name.endsWith(r));
      const t = typeOf.get(d.id);
      const extra = detail.get(d.id)?.match(/\((.*)\)/)?.[1];
      const cell = el("span", `dg-cell${t ? ` t-${t}` : ""}`, el("span", "dg-k", t ? SHORT[t] : "—"), extra ? el("span", "dg-x", extra) : null);
      cell.title = t ? `${d.name}: ${DIV_LABELS[t]}` : `${d.name}: not played`;
      grid.append(cell);
    }
  }
  box.append(el("p", "divs-cap", `Who the ${who} play`), grid);
  return box;
}
const SHORT = { division: "Division ×2", conference_rotation: "All 4", interconference_rotation: "All 4", conference_standings: "1 team", interconference_17th: "17th game" };

function record(games, focus) {
  let w = 0, l = 0, t = 0;
  for (const g of games) {
    if (!isDecided(g.result)) continue;
    const us = g.home === focus ? g.result.home : g.result.away;
    const them = g.home === focus ? g.result.away : g.result.home;
    if (us > them) w++; else if (us < them) l++; else t++;
  }
  return el("p", "record", `Record: ${w}–${l}${t ? `–${t}` : ""}`);
}
