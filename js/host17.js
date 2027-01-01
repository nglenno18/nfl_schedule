// Keep the searched pair separate from the underlying standings slot.
// A stadium can have two tenants, so intersect its teams with the host division.
export function slotOpponents(league, game, at, vs) {
  const slot = typeof game.home === "string" ? game.away : game.home;
  if (slot?.finish !== "same") return [];
  return league.divisionById.get(slot.division).teams.filter(id => {
    if (vs.size && !vs.has(id)) return false;
    if (slot === game.away || !at.size) return true;
    const stadium = league.teamById.get(id).stadium.name;
    return [...at].some(key => league.teamById.get(key)?.stadium.name === stadium);
  });
}

export function withHost(league, game, at, vs) {
  const rotationPicks = slotOpponents(league,game,at,vs);
  if (game.matchup !== "interconference_17th") {
    return rotationPicks.length ? {...game,rotationPicks} : game;
  }
  const searchedOpponent = rotationPicks.length === 1 ? rotationPicks[0] : undefined;
  const host17 = typeof game.home === "string" ? game.home :
    searchedOpponent ?? game.home.division.replace("-", " ");
  return {...game, host17, searchedOpponent, rotationPicks};
}
