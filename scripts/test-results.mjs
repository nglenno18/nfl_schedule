import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {season} from './history.mjs'
import {normalize,records,meetings,percentage,postseason,roster} from '../js/results.js'
const read=f=>JSON.parse(readFileSync('data/'+f))
const archive=read('matchup-history.json').games
const sites=read('history/sites.json')
import {coordinates,supplement} from '../js/stadium-history.js'
supplement(sites.sites,read('history/venue-facts.json'))
const all=[]
const inventory=[]
const map=read('us-map.json')
const league={teamById:new Map(read('teams.json').teams.map(t=>[t.id,t]))}
const mapped=g=>Boolean(g.site&&coordinates(g.site,map,league))
const decades={}
const periods=read('history/periods.json'), alignments=read('history/alignments.json')
const audit=read('history/results/audit.json')
const modern=read('seasons/index.json').seasons
assert.equal(modern[0].season,2023)
assert(!archive.some(g=>g[0]>=2023&&g[2]==='REG'))
for(let year=1920;year<=2022;year++){
  const rows=year<1999?read('history/results/'+year+'.json'):archive.filter(g=>g[0]===year)
  const games=normalize(rows,sites)
  const ids=new Set(season(year).map(t=>t.id))
  assert.deepEqual(roster(year,periods,alignments).map(t=>t.id),[...ids])
  assert.deepEqual(new Set(games.flatMap(g=>[g.home,g.away])),ids)
  if(year<1999)assert.equal(games.length,audit[year].games)
  if(year>=1933)assert.equal(games.at(-1).round,year<1999?'POST':'SB')
  const unknown=games.filter(g=>!g.site).length
  const reg=games.filter(g=>g.round==='REG')
  const regular={games:reg.length,mapped:reg.filter(mapped).length,
    namedUnmapped:reg.filter(g=>g.site&&!mapped(g)).length,unknown:reg.filter(g=>!g.site).length}
  const decade=decades[Math.floor(year/10)*10]??={}
  for(const [k,v] of Object.entries(regular))decade[k]=(decade[k]??0)+v
  inventory.push({year,games:games.length,unknownVenue:unknown,mapped:games.filter(mapped).length,regular})
  assert.equal(new Set(games.map(g=>g.id)).size,games.length)
  for(const g of games){
    assert(ids.has(g.home)&&ids.has(g.away)&&g.home!==g.away,g.id)
    assert.equal(g.season,year)
    if(g.site)assert(g.site.id&&g.site.city)
    assert([year,year+1].includes(Number(g.date.slice(0,4))))
    assert(Number.isFinite(Date.parse(g.date)))
    assert([g.hs,g.as].every(x=>Number.isInteger(x)&&x>=0))
  }
  const table=records(games)
  assert.equal(Object.values(table).reduce((s,t)=>s+t.w+t.l+t.t,0),2*games.filter(g=>g.round==='REG').length)
  all.push(...games)
}
assert.equal(all.filter(g=>g.date==='1932-12-18'&&g.home==='CHI'&&g.round==='REG').length,1)
assert(all.some(g=>g.neutral))
assert(all.some(g=>!g.site&&!g.week))
assert(all.some(g=>g.hs===g.as))
assert.equal(new Set(all.filter(g=>g.season===1994&&g.home==='GB'&&g.site).map(g=>g.site.id)).size,2)
assert.equal(meetings(all,'GB','CHI').length,all.filter(g=>[g.home,g.away].sort().join()==='CHI,GB').length)


assert.equal(percentage({w:7,l:1,t:6},1932),.875)
assert.equal(percentage({w:7,l:1,t:6},1972),10/14)
for(let year=1933;year<=2022;year++){
 const games=all.filter(g=>g.season===year)
 const rounds=postseason(games)
 assert.equal(rounds.at(-1).games.length,1)
 assert.equal(rounds.flatMap(r=>r.games).length,games.filter(g=>g.round!=='REG').length)
 if(year===1982)assert.deepEqual(rounds.map(r=>r.games.length),[8,4,2,1])
}
const ids=new Set(all.map(g=>g.id))
for(const id of Object.keys(sites.events))assert(ids.has(id),id)
for(const [id,source] of Object.entries(sites.eventSources??{})){
 assert(ids.has(id)&&sites.events[id]&&source.startsWith('https://'),id)
}
assert.deepEqual(records(all.filter(g=>g.season===1932)).CHI,{w:7,l:1,t:6})
const pairs=new Map()
for(const g of all){
 const key=[g.away,g.home].sort().join(':')
 pairs.set(key,(pairs.get(key)??0)+1)
}
for(const [key,count] of pairs)assert.equal(meetings(all,...key.split(':')).length,count)
const report='[\n'+inventory.map(row=>JSON.stringify(row)).join(',\n')+'\n]\n'
const output='data/history/game-coverage.json'
if(process.argv.includes('--write'))writeFileSync(output,report)
else assert.equal(readFileSync(output,'utf8'),report)
console.log(all.length,'games,',pairs.size,'pairs,',all.filter(g=>!g.site).length,'unknown sites')
console.table(decades)
