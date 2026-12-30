// 2010–22 retain the archive's event IDs, dated venues and franchise identities.
// The weekly metadata is a companion to those games, never a replacement result.
import {normalize} from "./results.js";

export const FIRST_RANGE_YEAR = 2010;
export const LAST_ARCHIVE_YEAR = 2022;

export function rangeEntries(files) {
  const years = new Set(files.map(e => e.season));
  const entries = [];
  for (let year = FIRST_RANGE_YEAR; year <= LAST_ARCHIVE_YEAR; year++) {
    if (!years.has(year)) entries.push({season:year, status:"final", archive:true});
  }
  return entries.concat(files).sort((a,b)=>a.season-b.season);
}

function seasonLeague(year, league, periods) {
  const active = periods.filter(p=>p.start<=year && year<p.end);
  const teams = league.teams.map(t=>{
    const period = active.find(p=>p.id===t.id);
    if (!period) throw Error("Missing team identity in "+year);
    const location=period.market;
    const code=t.id==="LV" && location==="Oakland" ? "OAK" :
      t.id==="LAR" && location==="St. Louis" ? "STL" :
      t.id==="LAC" && location==="San Diego" ? "SD" : t.id;
    return {...t, code, name:period.nickname, location};
  });
  return {...league, teams, teamById:new Map(teams.map(t=>[t.id,t]))};
}

// The 2002 alignment was already in effect in every season in this range.
// Count distinct pairs in the full schedule before applying user filters.
function classify(year, games, league) {
  const division=id=>league.teamById.get(id).division;
  const key=g=>[division(g.home),division(g.away)].sort().join("|");
  const pairs = new Map();
  const planned = year===2022 ? games.concat({away:"BUF",home:"CIN"}) : games;
  for (const g of planned) {
    const k=key(g);
    if (!pairs.has(k)) pairs.set(k,new Set());
    pairs.get(k).add([g.away,g.home].sort().join("|"));
  }
  for (const g of games) {
    const x=division(g.away), y=division(g.home);
    const same=x.slice(0,3)===y.slice(0,3);
    const size=pairs.get(key(g)).size;
    if (x===y) g.matchup="division";
    else if (size===16) g.matchup=same?"conference_rotation":"interconference_rotation";
    else if (size===4 && (same||year>=2021)) g.matchup=same?"conference_standings":"interconference_17th";
    else throw Error("Unverified schedule block "+year+" "+key(g));
  }
}

function datedGames(year, records, weeks, places){
  const normalized=normalize(records,places);
  return normalized.map((g,i)=>{
    const metadata=weeks.games[g.id];
    if (!metadata) throw Error("No schedule metadata for "+g.id);
    const [week,offsetTime,neutral]=metadata;
    const {id,date,away,home,site}=g;
    const post=g.round!=="REG";
    return {
      id, date, away, home, week, kickoff:records[i][1]+"T"+offsetTime,
      type:post?"POST":"REG", ...(post?{round:g.round}:{}),
      result:{away:g.as, home:g.hs, overtime:!!records[i][8]},
      venue:site, stadiumKey:site?.map??null, neutral:!!neutral,
      archive:year<=LAST_ARCHIVE_YEAR
    };
  });
}

// Recent season files hold the bracket scores separately, without dates.
// Join only on an exact match, leaving the original regular schedule intact.
export function completedPlayoffs(season, {archive, weeks, places}){
  const records=archive.games.filter(row=>row[0]===season.season && row[2]!=="REG");
  const games=datedGames(season.season,records,weeks,places);
  return games.filter(g=>season.playoffs.some(p=>p.round===g.round &&
    p.away===g.away && p.home===g.home && p.result?.away===g.result.away && p.result?.home===g.result.home));
}

export function completedSeason(year, {archive, weeks, league, periods, places}) {
  const dated=seasonLeague(year,league,periods);
  const regularWeeks=year<2021?17:18;
  const games=[], playoffs=[], played=new Map(dated.teams.map(t=>[t.id,new Set()]));
  const records=archive.games.filter(row=>row[0]===year);
  for(const row of datedGames(year,records,weeks,places)) {
    const {away,home,week}=row;
    row.teamNames={[away]:dated.teamById.get(away).name,[home]:dated.teamById.get(home).name};
    if (row.type==="POST") playoffs.push(row);
    else {
      played.get(away).add(week);
      played.get(home).add(week);
      games.push(row);
    }
  }
  classify(year,games,dated);
  const byes={};
  const cancelled=year===2022 ? {BUF:17,CIN:17} : {};
  for (const [id,calendar] of played) {
    const gaps=[];
    for (let w=1; w<=regularWeeks; w++) if (!calendar.has(w) && cancelled[id]!==w) gaps.push(w);
    if (gaps.length!==1) throw Error("Ambiguous bye for "+id+" in "+year);
    byes[id]=gaps[0];
  }
  return {season:year, status:"final", archive:true, league:dated, games, playoffs, weeks:regularWeeks, byes, cancelled};
}
