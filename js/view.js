import { addRankNotes, rankMethod } from "./rank-search.js";
import { historicalVisits } from "./archive-visits.js";
import { gameButton } from "./game-open.js";
import {gameScoreboard,teamMark} from "./era.js";
import { matchVenue } from "./match-venue.js";
import { canShowHistory } from "./history-access.js";
// Renders the schedule for a set of games. No state lives here: app.js
// decides what is in view and calls renderSchedule() again on every change.
//
// The view is built per season, so a multi-year view (several seasons for one
// team or division) only needs app.js to pass more than one season.

import { prepareSheet, reason, loadArchive, rotation } from "./matchup.js";
import { tourPreview } from "./storage.js";
import { isDecided, sideLabel, MATCHUP_LABELS, isAnnounced } from "./data.js";
import { renderTimeline, closeTile, showTile } from "./timeline.js";
import { upcomingWeek, groupGameDays, gameDayInfo } from "./gameday.js";
import { paintTeam } from "./colors.js";
import { renderStadiumPanel, stadiumOf } from "./stadiums.js";
import { starButton } from "./interested.js";
import { favButton } from "./favorites.js";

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
function gameCard(league, g, { focus, explain, showWhen, hideChip, favs, priorSeasons }) {
  const card = el("article", "game");
  if (g.id) card.dataset.id = g.id;

  const detailed = (favs || priorSeasons) && !tourPreview;
  const line = detailed || tourPreview ? el("div","matchup") : gameButton(g,"matchup");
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
  if(detailed){
    const side=(id,score)=>{
      const name=teamName(league,id);
      const team=league.teamById.get(id);
      return {name,score,colors:team?.colors,mark:team?teamMark(id,name,league,{year:g.season}):null};
    };
    // Display the searched pair without promoting it to a scheduled game.
    const pick = g.rotationPicks?.length===1 ? g.rotationPicks[0] : null;
    const away = typeof g.away==="string" ? g.away : pick ?? g.away;
    const home = typeof g.home==="string" ? g.home : pick ?? g.home;
    const conditional = g.home?.finish==="same" || g.away?.finish==="same";
    const final=isDecided(g.result), projected=g.seasonStatus==="projected";
    const stage=g.round??(isDecided(g.week)?"Week "+g.week:"");
    card.append(gameScoreboard({
      away:side(away,g.result?.away),home:side(home,g.result?.home),
      status:[final?"Final"+(g.result.overtime?" · OT":""):conditional?"Conditional":projected?"Projected":"Scheduled",
        g.season,stage,conditional && typeof home==="string" && home+" hosts"].filter(Boolean).join(" · "),
      divider:final?"–":conditional?"@":"VS"
    }));
  }else card.append(line);
  if (g.host17 && !detailed) card.append(el("strong","host17","17th game · "+g.host17+" hosts"));
  if (g.rankNotes) {
    const info = el("div","rank-info");
    addRankNotes(info,g);
    const path = g.rankNotes.length === 1 && g.rankNotes[0].path;
    if (detailed && path) {
      info.append(el("div","rank-path",el("strong",null,"One path to #"+path.place),
        ...path.lines.map(line => el("div",null,line))));
    }
    if (detailed) info.append(el("details",null,el("summary",null,"How this estimate works"),el("p",null,rankMethod)));
    card.append(info);
  }

  const meta = el("div", "meta");
  const w = !showWhen ? null : g.round && g.date
    ? new Date(g.date+"T12:00Z").toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"})
    : whenText(g);
  if (w) meta.append(el("span", "when", w));
  else if (showWhen) meta.append(el("span", "when tbd", g.round ? "Date unavailable" : isDecided(g.week) ? "Date TBD" : "Week and date TBD"));
  if (isDecided(g.network)) meta.append(el("span", null, g.network));
  if (!detailed && isDecided(g.venue)) {
    const v = g.venue;
    meta.append(el("span", "venue", [v.name, v.city].filter(Boolean).join(", ")));
  } else if (!detailed && focus && stadiumOf(league, g)) {
    // Following one team: say where the game is, once that's decided.
    const t = league.teamById.get(g.home);
    meta.append(el("span", "venue", `${t.stadium.name}, ${t.stadium.city}`));
  }
  if (isDecided(g.matchup) && !hideChip) meta.append(el("span", `chip m-${g.matchup}`, MATCHUP_LABELS[g.matchup] ?? g.matchup));
  card.append(meta);
  if(detailed)card.append(matchVenue(league,g,{exactOnly:!!priorSeasons}));
  // The open game (favs): a quiet star for each team, to favorite it.
  if (favs) {
    const teams = [g.away, g.home].map((s) => typeof s === "string" && league.teamById.get(s)).filter(Boolean);
    if (teams.length) card.append(el("div", "fav-row", ...teams.map((t) => favButton(t))));
    if(canShowHistory() && teams.length){
      const links=teams.map(t=>{
        const a=el("a","tm-card-link",t.name+" history");
        a.href="#"+new URLSearchParams({view:"history",mode:"franchise",entity:t.id,year:String(g.season)});
        return a;
      });
      card.append(el("div","tm-card-links",...links));
    }
  }
  if (g.id) {
    const actions=detailed && card.querySelector(".fav-row");
    (actions || card).append(starButton(g));
  }

  if (isDecided(g.explanation) || detailed) {
    card.append(el("div", "why", el(favs && !tourPreview ? "button" : "span", "why-h", "Why They Play"), el("p", null, reason(g))));
  }
  if (priorSeasons) card.append(rotation(league,g,priorSeasons));
  if (favs && !tourPreview) prepareSheet(card,league,g,(old,seasons) =>
    old.season<=2022 ? earlierCard(league,old) : gameCard(league,old,{showWhen:true,priorSeasons:seasons}));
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

// ---- independent upcoming-game shortcut ------------------------------------

/** Use the readable local zone name (e.g. Central Time), not the IANA ID. */
function viewerZoneName(now = new Date()) {
  try {
    const zone = new Intl.DateTimeFormat(undefined, { timeZoneName: "longGeneric" })
      .formatToParts(now).find((p) => p.type === "timeZoneName");
    if (zone?.value) return zone.value;
  } catch { /* older browser: use the existing zone ID fallback */ }
  return Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/_/g, " ");
}

function shortcutTeam(league, side) {
  const code = typeof side === "string" ? side : sideLabel(league, side);
  const node = el("span", "gd-team", code);
  const team = typeof side === "string" ? league.teamById.get(side) : null;
  if (team) {
    node.dataset.team = team.id;
    paintTeam(node, team);
  }
  return node;
}

/** League-wide games still to kick off in the next active NFL week. The
 * caller always passes the current season, never the filtered calendar.
 */
export function renderGameDay(root, league, season, now = new Date()) {
  root.replaceChildren();
  const upcoming = upcomingWeek(season, now);
  if (!upcoming) {
    root.append(el("p", "gd-empty muted", "No upcoming games are scheduled."));
    return;
  }

  const days = groupGameDays(upcoming.games);
  const announcedDates = days.filter((day) => day.date).map((day) => new Date(`${day.date}T12:00:00Z`));
  const firstDate = announcedDates[0], lastDate = announcedDates.at(-1);
  const range = !firstDate ? "Dates TBD" : firstDate.getTime() === lastDate.getTime() ? fmtShortUTC.format(firstDate)
    : typeof fmtShortUTC.formatRange === "function" ? fmtShortUTC.formatRange(firstDate, lastDate)
    : `${fmtShortUTC.format(firstDate)}–${fmtShortUTC.format(lastDate)}`;

  root.append(el("div", "gd-heading",
    el("strong", null, `${season.season} season`),
    el("span", "muted", viewerZoneName(now))));

  const groups = el("div", "gd-groups", el("div", "gd-week-header",
    el("strong", null, `Week ${upcoming.week}`),
    el("span", "gd-week-range", range)));
  const weekday = new Intl.DateTimeFormat(undefined, { weekday: "long", timeZone: "UTC" });
  for (const { date, info, slots } of days) {
    const dateObj = date ? new Date(`${date}T12:00:00Z`) : null;
    const name = info.holiday ?? (dateObj ? weekday.format(dateObj) : "Date TBD");
    const group = el("section", `gd-group ${info.category}`);
    group.append(el("h3", "gd-day", el("span", "gd-day-name", name),
      dateObj ? el("span", "gd-date", fmtDayUTC.format(dateObj)) : null));
    for (const { time, games } of slots) {
      const tiles = el("div", "gd-slot-games");
      const label = time ?? "Time TBD";
      for (const game of games) {
        const g = { ...game, season: season.season, seasonStatus: season.status };
        const matchup = el("span", "gd-matchup", shortcutTeam(league, g.away),
          el("span", "gd-at", "@"), shortcutTeam(league, g.home));
        const network = gameDayInfo(g).network;
        const tile = el("button", "gd-game", matchup, el("span", "gd-network", network));
        tile.type = "button";
        tile.setAttribute("aria-label", `${teamName(league, g.away)} at ${teamName(league, g.home)}, ${label}, ${network}`);
        tile.addEventListener("click", (e) => {
          e.stopPropagation();
          showTile(tile, gameCard(league, g, { focus: null, showWhen: true, favs: true }));
        });
        tiles.append(tile);
      }
      group.append(el("div", "gd-slot", el("span", "gd-time", label), tiles));
    }
    groups.append(group);
  }
  root.append(groups);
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

  // Keep the range in the picker and URL. A conditional slot counts as a
  // match even before its opponent, date or result has been decided.
  const years = new Set(view.games.map(g => g.season));
  const seasons = view.filtered ? view.seasons.filter(s => years.has(s.season)) : view.seasons;
  const multi = view.seasons.length > 1;
  if (view.filtered && !seasons.length) root.append(el("p", "muted", "No games match the stadium and opponent filters."));
  if(view.seasons.some(s=>s.archive)){
    const history=el("details","range-visits");
    summary.append(history);
    const draw=()=>{
      const visits=historicalVisits().filter(v=>view.seasons.some(s=>s.archive && s.season===v.year));
      history.hidden=!visits.length;
      history.replaceChildren(el("summary",null,"Historical visits · "+visits.length));
      for(const v of visits) {
        const season=view.seasons.find(s=>s.season===v.year);
        const game=[...season.games,...season.playoffs].find(g=>g.id===v.id && g.venue?.id===v.site);
        if(game)history.append(gameButton({...game,season:v.year},"past-visit",v.label));
      }
    };
    draw();
    document.addEventListener("historical-visits-change",draw,{signal:view.signal});
  }
  seasons.forEach((season, i) => {
    const dated=season.league ?? league;
    const games = view.games.filter((g) => g.season === season.season);
    const opts = { focus: view.focus, explain: view.explain, teamIds: view.teamIds, filtered: view.filtered };

    const canGameDay = view.mode === "timeline" && season.season === view.currentYear &&
      isAnnounced(season.status) && view.teamIds.size > 1 && games.some((g) => isDecided(g.week));
    const head = el("div", canGameDay ? "season-head has-gameday" : "season-head");
    let gameDayToolbarHost = null;
    // Inline the current-season Game Day switch with the heading. Other
    // seasons retain their original headings and explanatory notes.
    if (canGameDay) {
      gameDayToolbarHost = el("div", "tl-gameday-host");
      head.append(el("div", "season-heading-row", el("h2", null, `${season.season} season`), gameDayToolbarHost));
    } else if (multi) {
      head.append(el("h2", null, `${season.season} season`));
    }
    if(season.archive){
      const zoom=el("button","pchip season-map-open",season.season+" stadium map");
      zoom.type="button";
      zoom.dataset.mapYear=season.season;
      zoom.onclick=()=>view.openSeasonMap(season.season);
      head.append(zoom);
    }
    const shortStatus = season.status === "in_progress" ? "Official schedule · Scores so far"
      : (SHORT_NOTE[season.status] ?? "").replace(/\.$/, "");
    const note = el("p", "muted note", canGameDay ? shortStatus : (multi && i > 0 ? SHORT_NOTE : STATUS_NOTE)[season.status] ?? "");
    if (isAnnounced(season.status) && games.some((g) => isDecided(g.kickoff))) {
      if (canGameDay) note.append(` · ${viewerZoneName()}`);
      else {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        note.append(` Times are in your time zone (${tz.replace(/_/g, " ")}).`);
      }
    }
    head.append(note);
    if (view.focus) {
      // The record once games are played, and (first season only) a star to favorite the team.
      const regular = games.filter(g=>g.type!=="POST");
      const rec = isDecided(season.status) && regular.some(g=>isDecided(g.result)) ? record(regular, view.focus) : null;
      const team = i === 0 && dated.teamById.get(view.focus);
      if (rec || team) {
        const line = rec ?? el("p", "record");
        if (team) line.append(favButton(team, "Favorite"));
        head.append(line);
      }
    }
    // One team, or one whole division (its teams share the same rotation).
    const oneDiv = !view.focus && view.teamIds.size > 1 && league.divisions.find((d) => [...view.teamIds].every((id) => d.teams.includes(id)));
    if (view.focus) head.append(divisionsPlayed(dated, season, view.focus));
    else if (oneDiv) head.append(divisionsPlayed(dated, season, [...view.teamIds][0], oneDiv.name));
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
    head.dataset.seasonPage=season.season;
    (multi ? root : summary).append(head);
    function appendPage(node){
      node.dataset.seasonPage=season.season;
      root.append(node);
    }

    if (!games.length) {
      appendPage(el("p", "muted", view.filtered ? "No games match the filters this season." : "No games in this view."));
      return;
    }
    if (view.mode === "timeline") {
      appendPage(renderTimeline(dated, season, games, {
        ...opts,
        nextWeek: next,
        legend: i === 0,
        filtered: view.filtered,
        at: view.at,
        canGameDay,
        gameDayToolbarHost,
        // The tile opens with the explanation showing: that's what it's for.
        card: (g, team) => g.archive ? earlierSheet(league,g) : gameCard(league, g, { focus: team, explain: true, showWhen: true, favs: true }),
      }));
      return;
    }
    appendPage(isAnnounced(season.status) && games.some((g) => isDecided(g.week))
      ? announcedSeason(league, season, games, opts)
      : projectedSeason(league, season, games, opts));
  });
}

/**
 * Which divisions a team plays this season, by matchup type, from the whole
 * season (filters don't change it). Standings and 17th-game opponents show
 * the team once it's known: "NFC East (Eagles)".
 */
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
  const box = divsList(league, who, groups, nameOf);
  if (!groupName) teamColors(box, league.teamById.get(team));
  return box;
}

const DIV_LABELS = {
  division: "Intra-division ×2",
  conference_rotation: "Intra-conference",
  interconference_rotation: "Inter-conference",
  conference_standings: "Intra-conf. standings",
  interconference_17th: "Inter-conf. 17th game",
};

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/**
 * Paint the key in the team's colours: primary for its division, secondary
 * for the rotations, and outlines in whichever colour shows best on the
 * page (darker on a light page, lighter on a dark one).
 */
function teamColors(box, team) {
  const [a, b] = team.colors ?? [];
  if (!a || !b) return;
  const [dark, light] = luminance(a) <= luminance(b) ? [a, b] : [b, a];
  box.classList.add("team-colored");
  box.style.setProperty("--t1", a);
  box.style.setProperty("--t2", b);
  box.style.setProperty("--t-dark", dark);
  box.style.setProperty("--t-light", light);
}

// A row per matchup type with a colour key, plus a tiny 8-division league grid.
function divsList(league, who, groups, nameOf) {
  const dl = el("dl", "divs-list");
  const typeOf = new Map();
  for (const [type, m] of groups) {
    if (!m.size) continue;
    for (const id of m.keys()) typeOf.set(id, type);
    dl.append(el("dt", null, el("i", `dk t-${type}`), DIV_LABELS[type]), el("dd", null, [...m.values()].map((v) => nameOf(type, v)).join(" · ")));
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
  return el("details", "divs-wrap", el("summary", "divs-cap", `Who the ${who} play`), el("div", "divs-row", dl, mini));
}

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

// Keep the historic media and rule registers out of modern startup.
function earlierCard(league,meeting) {
  const card=el("article","game earlier-game","Loading game…");
  import("./archive-match.js")
    .then(({fillEarlierCard})=>fillEarlierCard(card,league,meeting))
    .catch(()=>{
      card.textContent=meeting.date+" · "+meeting.away+" "+meeting.result.away+" – "+meeting.result.home+" "+meeting.home+
        " · Historical details unavailable.";
    });
  return card;
}

function earlierSheet(league,game){
  const sheet=earlierCard(league,game);
  sheet.classList.add("match-sheet");
  return sheet;
}

export async function showMatchup(league, trigger, game) {
  let g=game;
  if(game.type==="POST" && !game.date){
    try {
      const rows=await loadArchive();
      const record=rows.find(row=>row.season===game.season && row.round===game.round &&
        row.away===game.away && row.home===game.home);
      if(record)g={...game,...record};
    } catch { /* The bracket score is still available. */ }
    if(!trigger.isConnected)return;
  }
  if(g.season<=2022){
    showTile(trigger,earlierSheet(league,g));
  }else showTile(trigger,gameCard(league,g,{showWhen:true,favs:true}));
}
