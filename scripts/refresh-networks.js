// Enrich announced regular-season games with ESPN's US national TV/streaming
// listings. Match season, week, home/away teams and kickoff; never infer TV
// from a time slot. A failed request must not interrupt the score refresh.
const fs = require("node:fs");
const path = require("node:path");
const SOURCE = { name: "ESPN NFL broadcast listings", url: "https://www.espn.com/nfl/schedule" };
const seasonsDir = path.join(__dirname, "../data/seasons");
const aliases = { WSH: "WAS", JAC: "JAX", LA: "LAR" };
const team = (code) => aliases[code] ?? code;
const sameKickoff = (a, b) => Number.isFinite(Date.parse(a)) && Date.parse(a) === Date.parse(b);

function networkName(value) {
  if (typeof value !== "string") return null;
  const name = value.trim();
  if (!name || /^(?:TBD|TBA|N\/A|Unknown|Not announced)$/i.test(name)) return null;
  return ({ fox: "FOX", "nfl net": "NFL Network", "nfl network": "NFL Network", "amazon prime video": "Prime Video" })[name.toLowerCase()] ?? name;
}

function addSource(season) {
  if (season.games.some(g => g.network) && !season.sources?.some(s => s.url === SOURCE.url))
    (season.sources ??= []).push(SOURCE);
}

function applyBroadcasts(season, week, payload) {
  if (!Array.isArray(payload?.events)) throw new Error("Missing ESPN event list");
  for (const event of payload.events) {
    if (event.season?.year !== season.season || Number(event.season.type) !== 2 || event.week?.number !== week) continue;
    const comp = event.competitions?.[0];
    const away = team(comp?.competitors?.find(c => c.homeAway === "away")?.team?.abbreviation);
    const home = team(comp?.competitors?.find(c => c.homeAway === "home")?.team?.abbreviation);
    const game = season.games.find(g => g.week === week && g.home === home && g.away === away && sameKickoff(g.kickoff, event.date));
    if (!game) continue;
    const names = (comp.broadcasts ?? []).filter(b => b.market?.toLowerCase() === "national").flatMap(b => b.names ?? []);
    const geo = (comp.geoBroadcasts ?? []).filter(b => b.market?.type?.toLowerCase() === "national").map(b => b.media?.shortName);
    const networks = [...new Set([...names, ...geo].map(networkName).filter(Boolean))];
    if (networks.length) game.network = networks.join(" / ");
    else delete game.network;
  }
  addSource(season);
}

// Score-only rebuilds retain the last verified network only for unchanged
// matchups and kickoff instants. Flex changes invalidate the old listing.
function preserveNetworks(season, previous) {
  if (previous?.season !== season.season) return;
  const byId = new Map(previous.games.map(g => [g.id, g]));
  for (const g of season.games) {
    const old = byId.get(g.id);
    if (old?.network && old.week === g.week && old.away === g.away && old.home === g.home && sameKickoff(old.kickoff, g.kickoff))
      g.network = old.network;
  }
  addSource(season);
}

async function refreshSeason(season) {
  const weeks = [...new Set(season.games.filter(g => g.kickoff && (season.status !== "final" || !g.network)).map(g => g.week))];
  let failures = 0;
  // Bounded concurrency, with no API requests from visitors' browsers.
  for (let i = 0; i < weeks.length; i += 4) {
    await Promise.all(weeks.slice(i, i + 4).map(async week => {
      try {
        const url = new URL("https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard");
        url.search = new URLSearchParams({ dates: season.season, seasontype: 2, week });
        const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
        if (!res.ok) throw new Error("HTTP " + res.status);
        applyBroadcasts(season, week, await res.json());
      } catch (err) {
        failures++;
        console.warn(`Broadcast refresh ${season.season} week ${week}: ${err.message}`);
      }
    }));
  }
  console.log(`${season.season}: ${season.games.filter(g => g.network).length}/${season.games.length} networks, ${failures} request failures`);
}

async function main() {
  const only = process.argv[2] ? Number(process.argv[2]) : null;
  const files = fs.readdirSync(seasonsDir).filter(f => /^\d{4}\.json$/.test(f)).sort().reverse();
  for (const file of files) {
    if (only && Number(file.slice(0, 4)) !== only) continue;
    const filename = path.join(seasonsDir, file);
    const before = fs.readFileSync(filename, "utf8");
    const season = JSON.parse(before);
    if (season.status === "projected") continue;
    await refreshSeason(season);
    const after = JSON.stringify(season, null, 2) + "\n";
    if (after !== before) fs.writeFileSync(filename, after);
  }
}

if (require.main === module) main().catch(err => { console.error(err); process.exitCode = 1; });
else module.exports = { applyBroadcasts, preserveNetworks };
