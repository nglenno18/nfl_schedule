// Playoff Picture engine: standings, NFL tiebreakers, seeding, and the
// "what does my team need" analysis. Pure functions, no DOM, so Node can test it.
//
// The remaining games are simulated many times, each a coin flip (ties are not
// simulated). Every simulated finish is seeded with the NFL's tiebreaking
// procedure down to strength of schedule; the point-based steps after that
// can't be projected, so they count as a coin flip. A small decision tree over
// the simulated finishes then turns "which results matter" into plain rules.

// ---- random numbers (seeded, so the page shows the same numbers every load) ----

export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- season data ---------------------------------------------------------------

/**
 * Index a season for fast simulation.
 * Returns { ids, idx, conf, div, played: [[h, a, s]], remaining: [{ h, a, home, away, week, id }] }
 * where s is the home team's score: 1 win, 0 loss, 0.5 tie.
 */
export function prepare(league, season) {
  const ids = league.teams.map((t) => t.id);
  const idx = new Map(ids.map((id, i) => [id, i]));
  const conf = ids.map((id) => league.teamById.get(id).conference);
  const div = ids.map((id) => league.teamById.get(id).division);
  const played = [];
  const remaining = [];
  for (const g of season.games) {
    if (g.type && g.type !== "REG") continue;
    if (typeof g.home !== "string" || typeof g.away !== "string") continue;
    const h = idx.get(g.home), a = idx.get(g.away);
    if (h == null || a == null) continue;
    const r = g.result;
    if (r && r.home != null && r.away != null) played.push([h, a, r.home > r.away ? 1 : r.home < r.away ? 0 : 0.5]);
    else remaining.push({ h, a, home: g.home, away: g.away, week: g.week ?? null, id: g.id });
  }
  remaining.sort((x, y) => (x.week ?? 99) - (y.week ?? 99));
  return { ids, idx, conf, div, played, remaining, n: ids.length };
}

// ---- standings -------------------------------------------------------------------

const EPS = 1e-9;

/**
 * Standings after the played games plus `out` for the remaining ones
 * (out[i] = home team's score in remaining game i; undefined = not played yet).
 */
export function standings(P, out = null) {
  const n = P.n;
  const opp = Array.from({ length: n }, () => []);
  const sc = Array.from({ length: n }, () => []);
  const add = (h, a, s) => { opp[h].push(a); sc[h].push(s); opp[a].push(h); sc[a].push(1 - s); };
  for (const [h, a, s] of P.played) add(h, a, s);
  if (out) P.remaining.forEach((g, i) => { if (out[i] != null) add(g.h, g.a, out[i]); });

  const w = new Float64Array(n), l = new Float64Array(n), t = new Float64Array(n);
  const pts = new Float64Array(n), gp = new Float64Array(n);
  const dPts = new Float64Array(n), dGp = new Float64Array(n), cPts = new Float64Array(n), cGp = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < opp[i].length; k++) {
      const s = sc[i][k], o = opp[i][k];
      if (s === 1) w[i]++; else if (s === 0) l[i]++; else t[i]++;
      pts[i] += s; gp[i]++;
      if (P.div[o] === P.div[i]) { dPts[i] += s; dGp[i]++; }
      if (P.conf[o] === P.conf[i]) { cPts[i] += s; cGp[i]++; }
    }
  }
  const pct = Array.from(pts, (p, i) => (gp[i] ? p / gp[i] : 0));
  // Strength of victory: combined record of the teams beaten (once per win).
  // Strength of schedule: combined record of every opponent (once per game).
  const sov = new Float64Array(n), sos = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let vp = 0, vg = 0, sp = 0, sg = 0;
    for (let k = 0; k < opp[i].length; k++) {
      const o = opp[i][k];
      sp += pts[o]; sg += gp[o];
      if (sc[i][k] === 1) { vp += pts[o]; vg += gp[o]; }
    }
    sov[i] = vg ? vp / vg : 0;
    sos[i] = sg ? sp / sg : 0;
  }
  return {
    opp, sc, w, l, t, pct, sov, sos, gp, pts,
    divPct: Array.from(dPts, (p, i) => (dGp[i] ? p / dGp[i] : 0)),
    confPct: Array.from(cPts, (p, i) => (cGp[i] ? p / cGp[i] : 0)),
  };
}

// ---- tiebreakers -------------------------------------------------------------------

/** Win% of `t` in its games against the teams in `set`, and how many games: [pct, games]. */
function vsSet(S, t, set) {
  let p = 0, g = 0;
  const o = S.opp[t];
  for (let k = 0; k < o.length; k++) if (set.includes(o[k]) && o[k] !== t) { p += S.sc[t][k]; g++; }
  return [g ? p / g : 0, g];
}

/** Win% of each team in games against opponents every team in `set` played: { pct, games }. */
function common(S, set) {
  let commonOpps = null;
  for (const t of set) {
    const mine = new Set(S.opp[t]);
    commonOpps = commonOpps ? new Set([...commonOpps].filter((o) => mine.has(o))) : mine;
  }
  const out = new Map();
  for (const t of set) {
    let p = 0, g = 0;
    S.opp[t].forEach((o, k) => { if (commonOpps.has(o)) { p += S.sc[t][k]; g++; } });
    out.set(t, { pct: g ? p / g : 0, games: g });
  }
  return out;
}

/** The teams in `set` with the best value of f (higher is better). */
function best(set, f) {
  const v = set.map(f);
  const top = Math.max(...v);
  return set.filter((_, i) => v[i] > top - EPS);
}

// Each step returns the teams still standing, or null to skip the step.
// `how` records the step that settled a tie, for the "if it ended today" notes.
function runSteps(S, set, steps, restart, rand, how) {
  for (const [name, step] of steps) {
    const kept = step(set);
    if (!kept || kept.length === set.length) continue;
    if (kept.length === 1) { how?.(name); return kept[0]; }
    return restart(kept);
  }
  how?.("coin flip");
  return set[Math.floor(rand() * set.length)];
}

/** Division tiebreaker: the team that wins a tie among teams of one division. */
export function breakDivTie(S, set, rand, how) {
  if (set.length === 1) return set[0];
  return runSteps(S, set, [
    ["head-to-head", (s) => best(s, (t) => vsSet(S, t, s)[0])],
    ["division record", (s) => best(s, (t) => S.divPct[t])],
    ["common games", (s) => { const c = common(S, s); return best(s, (t) => c.get(t).pct); }],
    ["conference record", (s) => best(s, (t) => S.confPct[t])],
    ["strength of victory", (s) => best(s, (t) => S.sov[t])],
    ["strength of schedule", (s) => best(s, (t) => S.sos[t])],
  ], (kept) => breakDivTie(S, kept, rand, how), rand, how);
}

/** Wild-card tiebreaker, for teams from different divisions. */
export function breakWildTie(S, set, rand, how) {
  if (set.length === 1) return set[0];
  const restart = (kept) => breakWildTie(S, kept, rand, how);
  const commonStep = (s) => {
    const c = common(S, s);
    if ([...c.values()].some((x) => x.games < 4)) return null; // needs at least four common games
    return best(s, (t) => c.get(t).pct);
  };
  const tail = [
    ["conference record", (s) => best(s, (t) => S.confPct[t])],
    ["common games", commonStep],
    ["strength of victory", (s) => best(s, (t) => S.sov[t])],
    ["strength of schedule", (s) => best(s, (t) => S.sos[t])],
  ];
  if (set.length === 2) {
    const h2h = (s) => {
      const [p, g] = vsSet(S, s[0], s);
      if (!g) return null;
      return p > 0.5 + EPS ? [s[0]] : p < 0.5 - EPS ? [s[1]] : s;
    };
    return runSteps(S, set, [["head-to-head", h2h], ...tail], restart, rand, how);
  }
  // Three or more: head-to-head counts only as a sweep (one team beat, or lost to, each of the others).
  const sweep = (s) => {
    const beatAll = s.find((t) => s.every((u) => u === t || beatEvery(S, t, u)));
    if (beatAll != null) return [beatAll];
    const lostAll = s.find((t) => s.every((u) => u === t || beatEvery(S, u, t)));
    return lostAll != null ? s.filter((t) => t !== lostAll) : null;
  };
  return runSteps(S, set, [["head-to-head sweep", sweep], ...tail], restart, rand, how);
}

/** True when t played u and won every meeting. */
function beatEvery(S, t, u) {
  let g = 0;
  for (let k = 0; k < S.opp[t].length; k++) if (S.opp[t][k] === u) { if (S.sc[t][k] !== 1) return false; g++; }
  return g > 0;
}

/** Order teams best first: repeatedly break the tie among those with the best record. */
export function order(S, teams, pick) {
  const left = [...teams];
  const out = [];
  while (left.length) {
    const top = Math.max(...left.map((t) => S.pct[t]));
    const tied = left.filter((t) => S.pct[t] > top - EPS);
    const win = tied.length === 1 ? tied[0] : pick(tied);
    out.push(win);
    left.splice(left.indexOf(win), 1);
  }
  return out;
}

/**
 * Seed one conference. Returns its teams in order: seeds 1-4 are the division
 * winners, 5-7 the wild cards, then everyone else in wild-card order.
 * `notes` (optional Map) gets the tiebreaker that placed a team, when one did.
 */
export function seedConference(P, S, conf, rand, notes = null) {
  const teams = P.ids.map((_, i) => i).filter((i) => P.conf[i] === conf);
  const divs = [...new Set(teams.map((t) => P.div[t]))];
  const divTie = (set) => { const lbl = {}; const w = breakDivTie(S, set, rand, (n) => { lbl.n = n; }); if (notes && lbl.n) notes.set(w, lbl.n); return w; };
  const divOrder = new Map(divs.map((d) => [d, order(S, teams.filter((t) => P.div[t] === d), divTie)]));
  const winners = divs.map((d) => divOrder.get(d)[0]);
  const wildTie = (set) => {
    // Only the best team of each division can take part in a wild-card tie.
    const reduced = [];
    for (const d of new Set(set.map((t) => P.div[t]))) {
      const mine = set.filter((t) => P.div[t] === d);
      reduced.push(mine.length === 1 ? mine[0] : divOrder.get(d).find((t) => mine.includes(t)));
    }
    const lbl = {};
    const w = breakWildTie(S, reduced, rand, (n) => { lbl.n = n; });
    if (notes && lbl.n && reduced.length > 1) notes.set(w, lbl.n);
    return w;
  };
  return [...order(S, winners, wildTie), ...order(S, teams.filter((t) => !winners.includes(t)), wildTie)];
}

// ---- analysis -------------------------------------------------------------------------

export const GOALS = {
  playoffs: { label: "Make playoffs", hit: (seed) => seed <= 7 },
  division: { label: "Win division", hit: (seed) => seed <= 4 },
  top: { label: "#1 seed", hit: (seed) => seed === 1 },
};

/**
 * Simulate the rest of the season for one team.
 * forced: Map(remaining game index -> home score 1|0) for what-if picks.
 * Returns everything the Playoff Picture needs; trees are built on demand with tree().
 */
export async function analyze(P, team, { forced = new Map(), perBucket = 5000, seed = 7, tick = null } = {}) {
  const T = P.idx.get(team);
  const conf = P.conf[T];
  const rand = rng(seed);
  const R = P.remaining;
  const own = R.map((g, i) => i).filter((i) => (R[i].h === T || R[i].a === T));
  const ownFree = own.filter((i) => !forced.has(i));
  const others = R.map((g, i) => i).filter((i) => !own.includes(i) && !forced.has(i));

  // Features: each other game, except two games between the same teams become one "series" (sweep / split / sweep).
  const features = [];
  const byPair = new Map();
  for (const i of others) {
    const key = [R[i].h, R[i].a].sort((x, y) => x - y).join("-");
    (byPair.get(key) ?? byPair.set(key, []).get(key)).push(i);
  }
  for (const i of ownFree) features.push({ kind: "game", games: [i], own: true });
  for (const list of byPair.values()) {
    if (list.length === 2) features.push({ kind: "series", games: list, a: R[list[0]].h, b: R[list[0]].a });
    else for (const i of list) features.push({ kind: "game", games: [i] });
  }
  // And each conference rival's wins in its unpicked remaining games: "the Seahawks lose 2 of their last 4".
  for (let t = 0; t < P.n; t++) {
    if (t === T || P.conf[t] !== conf) continue;
    const games = others.filter((i) => R[i].h === t || R[i].a === t);
    if (games.length >= 2) features.push({ kind: "wins", team: t, games, count: games.length });
  }

  // Buckets: how many of its own unpicked games the team wins.
  const ownWinsForced = own.filter((i) => forced.has(i) && forced.get(i) === (R[i].h === T ? 1 : 0)).length;
  const k = ownFree.length;
  const combos = [];
  for (let m = 0; m < 1 << k; m++) combos.push(m);
  const bits = (m) => { let c = 0; for (let x = m; x; x &= x - 1) c++; return c; };
  const buckets = [];
  for (let wins = k; wins >= 0; wins--) {
    const masks = combos.filter((m) => bits(m) === wins);
    buckets.push({ wins: wins + ownWinsForced, losses: own.length - wins - ownWinsForced, weight: masks.length / combos.length, masks, samples: [], seeds: [] });
  }

  const out = new Array(R.length);
  for (const [i, s] of forced) out[i] = s;
  const nSims = perBucket;
  for (const b of buckets) {
    const X = new Uint8Array(nSims * features.length);
    const seeds = new Uint8Array(nSims);
    const G = new Uint8Array(nSims * R.length);
    for (let s = 0; s < nSims; s++) {
      if (tick && s % 500 === 499) await tick();
      const m = b.masks[Math.floor(rand() * b.masks.length)];
      ownFree.forEach((gi, j) => { const win = (m >> j) & 1; out[gi] = R[gi].h === T ? win : 1 - win; });
      for (const gi of others) out[gi] = rand() < 0.5 ? 1 : 0;
      const S = standings(P, out);
      const ordered = seedConference(P, S, conf, rand);
      seeds[s] = ordered.indexOf(T) + 1;
      for (let gi = 0; gi < R.length; gi++) G[s * R.length + gi] = out[gi];
      features.forEach((f, j) => {
        let v;
        if (f.kind === "series") {
          // 0: first-named team sweeps, 1: split, 2: other team sweeps
          const aWins = f.games.reduce((c, gi) => c + ((R[gi].h === f.a ? out[gi] : 1 - out[gi]) === 1 ? 1 : 0), 0);
          v = aWins === 2 ? 0 : aWins === 1 ? 1 : 2;
        } else if (f.kind === "wins") {
          v = 0;
          for (const gi of f.games) if ((R[gi].h === f.team ? out[gi] : 1 - out[gi]) === 1) v++;
        } else v = out[f.games[0]]; // 1: home team wins
        X[s * features.length + j] = v;
      });
    }
    b.X = X;
    b.G = G;
    b.seeds = seeds;
    b.n = nSims;
  }

  // Overall odds, seed spread, and each feature's pull on each goal.
  const goalRate = (b, goal) => { let c = 0; for (let s = 0; s < b.n; s++) if (GOALS[goal].hit(b.seeds[s])) c++; return c / b.n; };
  const odds = Object.fromEntries(Object.keys(GOALS).map((g) => [g, buckets.reduce((sum, b) => sum + b.weight * goalRate(b, g), 0)]));
  for (const b of buckets) b.odds = Object.fromEntries(Object.keys(GOALS).map((g) => [g, goalRate(b, g)]));
  const seedDist = new Array(17).fill(0);
  for (const b of buckets) for (let s = 0; s < b.n; s++) seedDist[b.seeds[s]] += b.weight / b.n;

  return { team, T, conf, features, buckets, odds, seedDist, ownGames: own, forced, nGames: R.length };
}

/**
 * Root-for: for each remaining game, the chance of reaching `goal` if the home
 * team wins and if the away team wins: [ifHome, ifAway] (null for picked games).
 */
export function gameSwing(A, goal) {
  const hit = GOALS[goal].hit;
  const out = [];
  for (let gi = 0; gi < A.nGames; gi++) {
    if (A.forced.has(gi)) { out.push(null); continue; }
    const num = [0, 0], den = [0, 0];
    for (const b of A.buckets) {
      const cnt = [0, 0], h = [0, 0];
      for (let s = 0; s < b.n; s++) { const v = b.G[s * A.nGames + gi]; cnt[v]++; if (hit(b.seeds[s])) h[v]++; }
      for (const v of [0, 1]) if (cnt[v]) { num[v] += (b.weight * h[v]) / cnt[v]; den[v] += b.weight; }
    }
    out.push([den[1] ? num[1] / den[1] : 0, den[0] ? num[0] / den[0] : 0]);
  }
  return out;
}

/**
 * A small decision tree over one bucket's simulated finishes, for one goal:
 * which results put the team in, which keep it out, and which leave it open.
 * Node: { leaf: true, rate, n } or { feature: j, children: [{ values: [v...], node }] , rate, n }.
 */
export function tree(A, bucket, goal, { maxDepth = 3, minLeaf = Math.max(40, Math.round(bucket.n * 0.02)), minGain = 0.008 } = {}) {
  const F = A.features.length;
  const hit = GOALS[goal].hit;
  const y = Uint8Array.from(bucket.seeds, (s) => (hit(s) ? 1 : 0));
  const all = Array.from({ length: bucket.n }, (_, i) => i);
  const gini = (p) => 2 * p * (1 - p);

  function grow(rows, depth, used) {
    let pos = 0;
    for (const r of rows) pos += y[r];
    const rate = rows.length ? pos / rows.length : 0;
    const leaf = { leaf: true, rate, n: rows.length };
    if (depth >= maxDepth || rows.length < minLeaf * 2 || rate <= 0.003 || rate >= 0.997) return leaf;
    let bestJ = -1, bestGain = 0;
    const base = gini(rate);
    let bestCut = null;
    for (let j = 0; j < F; j++) {
      if (used.has(j)) continue;
      const f = A.features[j];
      const vals = nVals(f);
      const cnt = new Array(vals).fill(0), p = new Array(vals).fill(0);
      for (const r of rows) { const v = bucket.X[r * F + j]; cnt[v]++; p[v] += y[r]; }
      if (f.kind === "wins") {
        // A team's win count splits in two: "k or fewer" and "more than k". Slightly
        // preferred, since "the Seahawks lose twice" reads easier than a list of games.
        let cc = 0, cp = 0;
        for (let k = 0; k < vals - 1; k++) {
          cc += cnt[k]; cp += p[k];
          const rc = rows.length - cc, rp = pos - cp;
          if (!cc || !rc) continue;
          const gain = 1.15 * (base - (cc / rows.length) * gini(cp / cc) - (rc / rows.length) * gini(rp / rc));
          if (gain > bestGain) { bestGain = gain; bestJ = j; bestCut = k; }
        }
        continue;
      }
      let after = 0;
      for (let v = 0; v < vals; v++) if (cnt[v]) after += (cnt[v] / rows.length) * gini(p[v] / cnt[v]);
      const gain = base - after;
      if (gain > bestGain) { bestGain = gain; bestJ = j; bestCut = null; }
    }
    // Skip splits that barely change anything: noise at this sample size.
    if (bestJ < 0 || bestGain < minGain) return leaf;
    const f = A.features[bestJ];
    const vals = nVals(f);
    const byVal = Array.from({ length: vals }, () => []);
    for (const r of rows) byVal[bucket.X[r * F + bestJ]].push(r);
    const parts = bestCut == null
      ? byVal.map((g, v) => ({ values: [v], rows: g }))
      : [{ values: range(0, bestCut), rows: byVal.slice(0, bestCut + 1).flat() }, { values: range(bestCut + 1, vals - 1), rows: byVal.slice(bestCut + 1).flat() }];
    const nextUsed = f.kind === "wins" ? used : new Set(used).add(bestJ);
    const children = parts.map((c) => ({ values: c.values, node: c.rows.length ? grow(c.rows, depth + 1, nextUsed) : null })).filter((c) => c.node);
    const merged = mergeSame(children);
    // A split whose branches all end in the same kind of "maybe" says nothing a reader can use.
    if (merged.every((c) => c.node.leaf && verdict(c.node.rate) === "maybe") && Math.max(...merged.map((c) => c.node.rate)) - Math.min(...merged.map((c) => c.node.rate)) < 0.25) return leaf;
    if (merged.length === 1) return merged[0].node;
    return { feature: bestJ, children: merged, rate, n: rows.length };
  }
  return grow(all, 0, new Set());
}

const nVals = (f) => (f.kind === "series" ? 3 : f.kind === "wins" ? f.count + 1 : 2);
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/** The outcome a leaf stands for: "in", "out", or a percentage. */
export function verdict(rate) {
  if (rate >= 0.99) return "in";
  if (rate <= 0.01) return "out";
  return "maybe";
}

// Branches whose subtrees are both plain "in" (or both "out") read better as one: "Rams or Seahawks sweep".
function mergeSame(children) {
  const out = [];
  for (const c of children) {
    const v = c.node.leaf ? verdict(c.node.rate) : null;
    const twin = v && v !== "maybe" && out.find((o) => o.node.leaf && verdict(o.node.rate) === v);
    if (twin) {
      twin.values.push(...c.values);
      const n = twin.node.n + c.node.n;
      twin.node = { leaf: true, rate: (twin.node.rate * twin.node.n + c.node.rate * c.node.n) / n, n };
    } else out.push(c);
  }
  return out;
}

/** Paths from the root to each leaf: [{ conds: [{ feature, values }], rate, share }], biggest share first. */
export function paths(node, total = node.n, conds = []) {
  if (node.leaf) return [{ conds, rate: node.rate, share: node.n / total }];
  return node.children.flatMap((c) => paths(c.node, total, [...conds, { feature: node.feature, values: c.values }]));
}

/** "If the season ended today": seeds for one conference with the games played so far. */
export function today(P, conf) {
  const S = standings(P);
  const notes = new Map();
  const ordered = seedConference(P, S, conf, rng(1), notes);
  return ordered.map((t, i) => ({ team: P.ids[t], seed: i + 1, w: S.w[t], l: S.l[t], t: S.t[t], how: notes.get(t) ?? null, divWinner: i < 4 }));
}

/**
 * League-wide odds: play out the rest of the season `sims` times (coin flips)
 * and count how often each team makes the playoffs, wins its division and gets
 * the #1 seed. Teams that never got in get a second look with them winning
 * every game they have left, so a long shot reads "under 1%", not "out".
 * Returns Map(team id -> { playoffs, division, top, alive }).
 */
export async function leagueOdds(P, { sims = 3000, seed = 11, tick = null } = {}) {
  const rand = rng(seed);
  const R = P.remaining;
  const n = P.n;
  const hit = { playoffs: new Float64Array(n), division: new Float64Array(n), top: new Float64Array(n) };
  const out = new Array(R.length);
  const confs = [...new Set(P.conf)];
  const tally = (into, w) => {
    const S = standings(P, out);
    for (const c of confs) {
      seedConference(P, S, c, rand).forEach((t, i) => {
        if (i < 7) into.playoffs[t] += w;
        if (i < 4) into.division[t] += w;
        if (i === 0) into.top[t] += w;
      });
    }
  };
  for (let s = 0; s < (R.length ? sims : 1); s++) {
    if (tick && s % 250 === 249) await tick();
    for (let i = 0; i < R.length; i++) out[i] = rand() < 0.5 ? 1 : 0;
    tally(hit, 1 / (R.length ? sims : 1));
  }
  const res = new Map(P.ids.map((id, t) => [id, { playoffs: hit.playoffs[t], division: hit.division[t], top: hit.top[t], alive: hit.playoffs[t] > 0 }]));
  // Long shots: let the team win out and see if it can still get in.
  const RETRY = 400;
  for (let t = 0; t < n && R.length; t++) {
    if (hit.playoffs[t] > 0) continue;
    const own = R.map((g, i) => i).filter((i) => R[i].h === t || R[i].a === t);
    if (!own.length) continue;
    const once = { playoffs: new Float64Array(n), division: new Float64Array(n), top: new Float64Array(n) };
    for (let s = 0; s < RETRY; s++) {
      if (tick && s % 250 === 249) await tick();
      for (let i = 0; i < R.length; i++) out[i] = rand() < 0.5 ? 1 : 0;
      for (const i of own) out[i] = R[i].h === t ? 1 : 0;
      tally(once, 1);
      if (once.playoffs[t]) break;
    }
    if (once.playoffs[t]) res.get(P.ids[t]).alive = true;
  }
  return res;
}
