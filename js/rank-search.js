import { prepare, standings, rng, order, breakDivTie } from "./playoffs.js";

const cache = new WeakMap();
const samples = 4096;

// Describe one sufficient win/loss scenario. Only use finishes decided by
// record, so a hidden tiebreaker can never invalidate the two-line example.
function examplePath(league,p,now,left,divisions,i,j,outcomes) {
  const name = t => league.teamById.get(p.ids[t]).name;
  const points = Array.from(now.pts);
  p.remaining.forEach(({h,a},k) => {
    points[h] += outcomes[k];
    points[a] += 1-outcomes[k];
  });
  const teams = [i,j].sort((a,b) => now.pts[a]-now.pts[b] || a-b);
  const lines = [];
  let place;
  for (const t of teams) {
    const div = divisions.find(d => d.includes(t));
    place = 1+div.filter(r => points[r]>points[t]).length;
    const rivals = div.filter(r => r!==t);
    const needed = [];
    const fixed = Array.from(now.pts), open = left.slice();
    p.remaining.forEach(({h,a},k) => {
      if (!teams.includes(h) && !teams.includes(a)) return;
      fixed[h] += outcomes[k];
      fixed[a] += 1-outcomes[k];
      open[h]--; open[a]--;
      if (h===t || a===t) {
        const win = (h===t) === Boolean(outcomes[k]);
        needed.push((win ? "beat the " : "lose to the ")+name(h===t ? a : h));
      }
    });
    const wins = points[t]-now.pts[t];
    let action = needed.length===0 ? "have finished" : wins===left[t] && wins>1 ? "win out" :
      wins===0 && left[t]>1 ? "lose out" : needed.join(", then ");
    const canTie = rivals.filter(r => fixed[r]<=points[t] && fixed[r]+open[r]>=points[t]);
    let help = 0;
    for (const r of rivals) {
      const ahead = points[r]>points[t];
      const count = ahead ? Math.floor(points[t]-fixed[r])+1 : Math.floor(fixed[r]+open[r]-points[t])+1;
      if (count<=0) continue;
      // Drop a condition only when a two-way tie has a certain winner
      // on head-to-head or division record. Never assume a three-way order.
      if (canTie.length===1 && canTie[0]===r && count===1 &&
          (ahead ? fixed[r] : fixed[r]+open[r])===points[t]) {
        const winner = ahead ? r : t, loser = ahead ? t : r;
        const fixedGames = p.remaining.map(({h,a},k) =>
          teams.includes(h) || teams.includes(a) ? outcomes[k] : undefined);
        const partial = standings(p,fixedGames);
        const vs = (id,match) => partial.opp[id].reduce((sum,o,k) =>
          sum+(match(o) ? partial.sc[id][k] : 0),0);
        const head = vs(winner,o => o===loser);
        const division = id => vs(id,o => p.div[o]===p.div[id]);
        const openDivision = p.remaining.filter(({h,a},k) => fixedGames[k]==null &&
          (h===loser || a===loser) && p.div[h]===p.div[a]).length;
        if (head>1 || (head===1 && division(winner)>division(loser)+openDivision)) continue;
      }
      if (++help>1) return;
      const result = ahead ? "win" : "lose";
      const amount = count===open[r] ? (count===1 ? (left[r]>1 ? " their other game" : "") : " out")
        : count===1 ? " at least once" : " at least "+count;
      action += " and the "+name(r)+" "+result+amount;
    }
    if (action.length>85) return;
    lines.push(name(t)+" "+action+".");
  }
  return {place,lines};
}

// A record tie stays open even if a tiebreaker might have settled it.
// Only disjoint ranges prove elimination. Simulations never prove it.
async function model(league, season) {
  const p = prepare(league, season);
  const now = standings(p);
  const left = p.ids.map((_,i) => p.remaining.filter(g => g.h === i || g.a === i).length);
  if (!p.remaining.length || p.ids.some((_,i) => now.gp[i] < 12 || now.gp[i]+left[i] !== 17)) return null;
  const divisions = league.divisions.map(d => d.teams.map(id => p.idx.get(id)));
  const range = [];
  for (const div of divisions) for (const i of div) {
    range[i] = {
      best: 1 + div.filter(j => now.pts[j] > now.pts[i]+left[i]).length,
      worst: div.length - div.filter(j => now.pts[j]+left[j] < now.pts[i]).length
    };
  }
  const rand = rng(71);
  const examples = new Map();
  const hits = Array.from(p.ids, () => new Uint16Array(p.n));
  for (let n=0; n<samples; n++) {
    if (n && n%256 === 0) await new Promise(resolve => setTimeout(resolve,0));
    const outcomes = p.remaining.map(() => rand()<0.5 ? 0 : 1);
    const s = standings(p, outcomes);
    const ranked = divisions.map(div => order(s,div,tied => breakDivTie(s,tied,rand)));
    // Store a consistent league-wide example for each pair. Prefer wins
    // to scenarios requiring both teams to lose several games.
    const clear = new Set();
    for (const div of ranked) div.forEach((t,k) => {
      if (s.pts[t]!==s.pts[div[k-1]] && s.pts[t]!==s.pts[div[k+1]]) clear.add(t);
    });
    for (const a of ranked) for (const b of ranked) {
      if (a !== b) a.forEach((i,k) => {
        const j = b[k];
        hits[i][j]++;
        if (i>=j || !clear.has(i) || !clear.has(j)) return;
        const key = i*p.n+j;
        const score = s.pts[i]+s.pts[j];
        if ((examples.get(key)?.score ?? -1)<score) examples.set(key,{score,outcomes});
      });
    }
  }
  return (team, opponent) => {
    const i = p.idx.get(team), j = p.idx.get(opponent);
    const out = range[i].best > range[j].worst || range[j].best > range[i].worst;
    const rate = hits[i][j]/samples;
    const locked = !out && range[i].best === range[i].worst && range[j].best === range[j].worst;
    const kind = locked ? "locked" : out ? "out" : rate <= 0.05 ? "long" : rate < 0.25 ? "low" : "possible";
    const estimate = locked ? "Locked" : rate < .01 ? "<1%" : rate > .99 ? ">99%" : Math.round(rate*100)+"%";
    const label = locked ? "Same place clinched" : out ? "Ruled out" : (kind === "long" ? "Long shot · " : "") + estimate + " same finish";
    const example = examples.get(Math.min(i,j)*p.n+Math.max(i,j));
    const path = !locked && example ? examplePath(league,p,now,left,divisions,i,j,example.outcomes) : undefined;
    return {opponent,rate,kind,estimate,path,text:team+" vs "+opponent+" · "+label};
  };
}

export async function rankSearch(league, season, games, at, vs) {
  if (season?.status !== "in_progress") return games;
  const pending = new Map();
  for (const g of games) {
    if (g.matchup !== "interconference_17th") continue;
    if (g.season !== season.season+1 || g.seasonStatus !== "projected") continue;
    const homeSlot = g.home?.finish === "same";
    const slot = homeSlot ? g.home : g.away;
    if (slot?.finish !== "same" || (!vs.size && !(homeSlot && at.size))) continue;
    const team = homeSlot ? g.away : g.home;
    const opponents = league.divisionById.get(slot.division).teams.filter(id => {
      if (vs.size && !vs.has(id)) return false;
      if (!homeSlot || !at.size) return true;
      const stadium = league.teamById.get(id).stadium.name;
      return [...at].some(key => league.teamById.get(key)?.stadium.name === stadium);
    });
    if (opponents.length) pending.set(g,{team,opponents});
  }
  if (!pending.size) return games;
  if (!cache.has(season)) cache.set(season,model(league,season));
  const compare = await cache.get(season);
  if (!compare) return games;
  return games.map(g => {
    const pick = pending.get(g);
    if (!pick) return g;
    const rankNotes = pick.opponents.map(id => compare(pick.team,id));
    // For a shared slot, shade the whole result only as strongly as its most likely pick.
    const rankShade = ["locked","possible","low","long","out"].find(k => rankNotes.some(n => n.kind === k));
    return {...g,rankNotes,rankShade};
  });
}

export const rankMethod = "The percentage estimates how often both teams finish in the same division place across 4,096 simulations. Remaining games are 50/50 with no new ties. Light red means below 25%, the baseline for four equally likely places. Long shots (5% or less) are darker. Ruled out means the teams’ possible places cannot overlap.";

export function addRankNotes(node, game) {
  for (const note of game.rankNotes ?? []) {
    const row = document.createElement("span");
    row.className = "rank-note rank-"+note.kind;
    row.textContent = note.text;
    if (game.rankNotes.length > 1) row.classList.add("shade-"+note.kind);
    row.title = rankMethod;
    node.append(row);
  }
  if (game.rankShade) node.classList.add("shade-"+game.rankShade);
}
