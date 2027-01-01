// Label the searched pairing without resolving the underlying standings slot.
// A stadium can have two tenants, so intersect its teams with the host division.
export function withHost(league, game, at, vs) {
  if (game.matchup !== "interconference_17th") return game;
  let host17 = game.home;
  let searchedOpponent;
  const slot = typeof game.home === "string" ? game.away : game.home;
  if (typeof slot !== "string") {
    const division = league.divisionById.get(slot.division);
    const candidates = division.teams.filter(id => {
      if (vs.size && !vs.has(id)) return false;
      if (slot === game.away) return true;
      const stadium = league.teamById.get(id).stadium.name;
      return !at.size || [...at].some(key => league.teamById.get(key)?.stadium.name === stadium);
    });
    if (candidates.length === 1) searchedOpponent = candidates[0];
    if (slot === game.home) host17 = searchedOpponent ?? division.id.replace("-", " ");
  }
  return {...game, host17, searchedOpponent};
}
