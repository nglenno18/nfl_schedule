// Loading and lookup helpers for the JSON data in /data.
// See docs/data-model.md. Plain ES module, no dependencies.

import {rangeEntries, completedSeason, completedPlayoffs} from "./completed-seasons.js";

const DATA = new URL("../data/", import.meta.url);

async function getJson(rel) {
  // "no-cache" still uses the browser cache, but checks with the server first,
  // so a schedule update shows up on the next load instead of up to 10 minutes later.
  const res = await fetch(new URL(rel, DATA), { cache: "no-cache" });
  if (!res.ok) throw new Error(`Could not load ${rel} (${res.status})`);
  return res.json();
}

/** Teams, divisions and conferences, with quick lookups by id. */
export async function loadLeague() {
  const league = await getJson("teams.json");
  league.teamById = new Map(league.teams.map((t) => [t.id, t]));
  league.divisionById = new Map(league.divisions.map((d) => [d.id, d]));
  return league;
}

/** The list of season files that exist: [{ season, status, file }]. */
let mapPromise = null;
/** The stadium map's outline and stadium positions (built by scripts/build-map.js). */
export function loadMap() {
  mapPromise ??= getJson("us-map.json");
  return mapPromise;
}

let factsPromise = null;
/** Stadium facts by stadium name (data/stadium-facts.json). */
export function loadFacts() {
  factsPromise ??= getJson("stadium-facts.json");
  return factsPromise;
}

let pastPromise = null;
/**
 * Results of games at today's stadiums from before the first season file
 * (built by scripts/build-past-games.js), as game objects that carry the
 * stadium they were played at. Only fetched when a visit needs them.
 */
export function loadPastGames() {
  pastPromise ??= getJson("past-games.json").then((d) =>
    Object.entries(d.games).flatMap(([key, list]) =>
      list.map(([date, away, as, home, hs]) => ({ date, away, home, result: { away: as, home: hs }, stadiumKey: key, season: Number(date.slice(0, 4)) - (Number(date.slice(5, 7)) <= 2 ? 1 : 0) })),
    ),
  );
  return pastPromise;
}

export async function loadSeasonIndex() {
  return rangeEntries((await getJson("seasons/index.json")).seasons);
}

let weekMetadata;
export function loadWeekMetadata(){
  return weekMetadata??=getJson("completed-weeks.json").catch(error=>{weekMetadata=null;throw error;});
}

let completedSources;
async function loadCompletedSources() {
  completedSources ??= Promise.all([
    getJson("matchup-history.json"), loadWeekMetadata(), loadLeague(),
    getJson("history/periods.json"), getJson("history/sites.json")
  ]).catch(error=>{completedSources=null; throw error;});
  const [archive,weeks,league,periods,places] = await completedSources;
  return {archive,weeks,league,periods,places};
}

const seasonCache = new Map();
/** One season file. Cached, so multi-year views can call this freely. */
export function loadSeason(entry) {
  const key = entry.archive ? "archive-"+entry.season : entry.file;
  if (!seasonCache.has(key)) {
    const data = entry.archive ? loadCompletedSources().then(data=>completedSeason(entry.season,data)) : getJson(`seasons/${entry.file}`);
    seasonCache.set(key, data.catch(error=>{seasonCache.delete(key); throw error;}));
  }
  return seasonCache.get(key);
}

/** Several seasons' games merged into one list, each game tagged with its season. */
export async function loadGames(entries) {
  const seasons = await Promise.all(entries.map(loadSeason));
  const results=await Promise.all(seasons.map(async s=>{
    let post=s.archive ? s.playoffs : [];
    if (!s.archive && s.status==="final" && s.playoffs?.length) {
      try {
        post=completedPlayoffs(s,await loadCompletedSources());
      } catch { /* Preserve regular results and the separate bracket if the archive is offline. */ }
    }
    return s.games.concat(post).map(g=>({...g,season:s.season,seasonStatus:s.status}));
  }));
  return results.flat();
}

/** True when a value has been decided. Absent or null means undecided: don't show it. */
export const isDecided = (v) => v !== undefined && v !== null;

/** Team ids a filter selects. filter = { kind: "all" | "conference" | "division" | "team", id } */
export function teamsFor(league, filter) {
  switch (filter.kind) {
    case "team":
      return new Set([filter.id]);
    case "division":
      return new Set(league.divisionById.get(filter.id)?.teams ?? []);
    case "conference":
      return new Set(league.teams.filter((t) => t.conference === filter.id).map((t) => t.id));
    default:
      return new Set(league.teams.map((t) => t.id));
  }
}

/** Games involving any of the given teams. Opponent slots never match a team id. */
export function gamesFor(games, teamIds) {
  return games.filter((g) => teamIds.has(g.home) || teamIds.has(g.away));
}

/** Display label for a side of a game: a team, or an opponent slot. */
export function sideLabel(league, side) {
  if (typeof side === "string") {
    const t = league.teamById.get(side);
    return t ? `${t.location} ${t.name}` : side;
  }
  const div = league.divisionById.get(side.division);
  return `${div ? div.name : side.division} (${side.finish}-place finisher)`;
}

const isSlot = (side) => typeof side !== "string";

/**
 * Games for a view of several teams, each real game once.
 * A standings game in a projected season is listed once from each side (see
 * docs/data-model.md). When the slot's division is also in view, the entry
 * whose home team is real already stands for it, so the other one is dropped.
 */
export function gamesInView(league, games, teamIds) {
  return gamesFor(games, teamIds).filter((g) => {
    if (!isSlot(g.home)) return true;
    const div = league.divisionById.get(g.home.division);
    return !(div && div.teams.every((id) => teamIds.has(id)));
  });
}

/** Short names for the formula's matchup types, in the order they are listed. */
export const MATCHUP_LABELS = {
  division: "Division",
  conference_rotation: "Conference rotation",
  interconference_rotation: "Other-conference rotation",
  conference_standings: "Standings",
  interconference_17th: "17th game",
};

/** Seasons whose games have weeks and dates. */
export const isAnnounced = (status) => status !== "projected";
