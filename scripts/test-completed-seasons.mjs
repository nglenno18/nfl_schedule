import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadSeasonIndex, loadSeason, loadGames} from '../js/data.js';

globalThis.fetch = async url => ({ok:true,json:async()=>JSON.parse(await readFile(new URL(url),'utf8'))});
const index=await loadSeasonIndex();
assert.equal(index[0].season,2010);
assert.equal(new Set(index.map(x=>x.season)).size,index.length);
const old=index.filter(x=>x.season<2023);
const seasons=await Promise.all(old.map(loadSeason));
assert.equal(seasons.length,13);
const all=await loadGames(old);
assert.equal(all.length,3508);
assert.equal(new Set(all.map(g=>g.id)).size,3508);
assert.equal(all.filter(g=>g.type==='POST').length,149);
for(const s of seasons){
  assert.equal(s.weeks,s.season<2021?17:18);
  assert.equal(s.league.teams.length,32);
  assert.equal(s.playoffs.length,s.season<2020?11:13);
  for(const team of s.league.teams){
    const mine=s.games.filter(g=>[g.away,g.home].includes(team.id));
    const weeks=mine.map(g=>g.week);
    const cancelled=s.season===2022&&['BUF','CIN'].includes(team.id);
    if(cancelled) weeks.push(17);
    weeks.push(s.byes[team.id]);
    assert.deepEqual(weeks.sort((a,b)=>a-b),Array.from({length:s.weeks},(_,i)=>i+1));
    for(const [type,n] of Object.entries({division:6,conference_standings:2,conference_rotation:4,interconference_rotation:4,interconference_17th:s.season>=2021?1:0})){
      assert.equal(mine.filter(g=>g.matchup===type).length,n-(type==='conference_rotation'&&cancelled?1:0),s.season+' '+team.id+' '+type);
    }
  }
}
const game=id=>all.find(g=>g.id===id);
assert.equal(game('2010-11-07-CHI-BUF').venue.name,'Rogers Centre');
assert.equal(game('2010-11-07-CHI-BUF').stadiumKey,null);
assert.equal(game('2010-12-20-CHI-MIN').venue.name,'TCF Bank Stadium');
assert.equal(game('2010-12-20-CHI-MIN').stadiumKey,null);
assert.equal(game('2011-01-02-CHI-GB').stadiumKey,'GB');
assert.equal(game('2011-01-23-GB-CHI').round,'CON');
assert.equal(game('2011-01-23-GB-CHI').season,2010);
assert.equal(seasons[0].league.teamById.get('LV').location,'Oakland');
assert.equal(seasons[0].league.teamById.get('LAR').location,'St. Louis');
assert.equal(seasons[10].league.teamById.get('WAS').name,'Football Team');
assert.equal(seasons[12].byes.BUF,7);
assert.equal(seasons[12].byes.CIN,10);
assert(!game('2023-01-02-BUF-CIN'));
console.log('2010–22: all 3,508 results, 416 team seasons, dated names, sites and rotations passed');
const finals=await loadGames(index.filter(e=>e.season>=2023&&e.season<=2025));
const playoffs=finals.filter(g=>g.type==="POST");
assert.equal(playoffs.length,39);
assert.equal(new Set(playoffs.map(g=>g.id)).size,39);
assert(playoffs.every(g=>g.date && g.kickoff && g.venue?.name && g.week>18 && g.neutral===(g.round==="SB" || g.id==="2025-01-13-MIN-LAR")));
assert.equal(playoffs.find(g=>g.id==="2024-02-11-SF-KC").venue.name,"Allegiant Stadium");
console.log("2023–25: all 39 playoff games matched dated results and venues");
