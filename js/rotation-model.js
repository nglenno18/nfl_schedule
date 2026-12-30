export const KINDS = [
  ["conference_rotation", "In conference · 4 games", "Face all four teams in one other division in your conference. Two home, two away. Repeats every 3 years."],
  ["interconference_rotation", "Cross conference · 4 games", "Face all four teams in a division of the other conference. Two home, two away. Repeats every 4 years."],
  ["conference_standings", "Same-conference standings · 2 games", "Face the same-place team from each of the two remaining divisions in your conference, based on last season. One home and one away."],
  ["interconference_17th", "Cross-conference standings · 17th game", "Face one team matching last season's division finish, from the opposite conference outside the four-team rotation."],
];

export const directed = kind => kind === "conference_standings" || kind === "interconference_17th";
const pairKey = (kind, x, y) => [kind, ...[x.id, y.id].sort()].join(":");
const kinds = new Set(KINDS.map(([kind]) => kind));

// A projected slot identifies a division but cannot establish a team matchup.
function* rotationGames(league, season) {
  const divOf = (side) => (typeof side === "string"
    ? league.divisions.find((d) => d.teams.includes(side))
    : league.divisionById.get(side?.division)) ?? null;
  for (const game of season.games) {
    if (!kinds.has(game.matchup) || (game.type && game.type !== "REG")) continue;
    if (game.matchup === "interconference_17th" && season.season < 2021) continue;
    const away = divOf(game.away), home = divOf(game.home);
    if (away && home) yield { game, away, home };
  }
}

/** { kind: [{ x, y }] } for one season. Standings pairings read away at home. */
export function pairings(league, season) {
  const order = (d) => league.divisions.indexOf(d);
  const groups = new Map(KINDS.map(([kind]) => [kind, new Map()]));
  for (const { game, away, home } of rotationGames(league, season)) {
    const seen = groups.get(game.matchup);
    const key = directed(game.matchup) ? [away.id, home.id].join() : [away.id, home.id].sort().join();
    if (!seen.has(key)) seen.set(key, { away, home });
  }
  const out = {};
  for (const [kind, seen] of groups) {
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

// The first published season (2023) has no preceding divisionFinish file.
// Its generated explanations explicitly cite both teams' finish and the year.
function samePlace(game, year, finishes) {
  if (finishes) {
    const rank = finishes[game.away];
    return Number.isInteger(rank) && rank >= 1 && rank <= 4 && finishes[game.home] === rank ? rank : null;
  }
  const cited = game.explanation?.match(/\bboth finished (1st|2nd|3rd|4th) in (\d{4})\b/);
  return cited && Number(cited[2]) === year - 1 ? Number(cited[1][0]) : null;
}

/** Actual division assignments, designated home/away splits and named same-place games. */
export function rotationModel(league, season, priorSeason = null) {
  const year = season.season;
  const dated = season.league ?? league;
  const finishes = priorSeason?.season === year - 1 ? priorSeason.divisionFinish : null;
  const byDivision = new Map(), splits = new Map(), matchups = new Map();
  for (const d of dated.divisions) {
    byDivision.set(d.id, { all: null, home: null, away: null, cross: null, extra: null, extraSite: null });
    for (const id of d.teams) {
      splits.set(id, { all: { home: [], away: [] }, cross: { home: [], away: [] } });
    }
  }
  for (const { game, away, home } of rotationGames(dated, season)) {
    const a = byDivision.get(away.id), h = byDivision.get(home.id);
    const named = typeof game.away === "string" && typeof game.home === "string";
    if (!directed(game.matchup)) {
      const key = game.matchup === "conference_rotation" ? "all" : "cross";
      a[key] = home.id;
      h[key] = away.id;
      if (named) {
        splits.get(game.away)[key].away.push(game.home);
        splits.get(game.home)[key].home.push(game.away);
      }
      continue;
    }
    if (game.matchup === "conference_standings") {
      a.away = home.id;
      h.home = away.id;
    } else {
      a.extra = home.id;
      a.extraSite = "away";
      h.extra = away.id;
      h.extraSite = "home";
    }
    if (named) {
      const key = away.id + "@" + home.id;
      if (!matchups.has(key)) matchups.set(key, []);
      matchups.get(key).push({ away: game.away, home: game.home, rank: samePlace(game, year, finishes) });
    }
  }
  for (const rows of matchups.values()) rows.sort((a, b) => (a.rank ?? 5) - (b.rank ?? 5));
  return { year, league: dated, byDivision, splits, matchups };
}
