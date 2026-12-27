import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'

const root = new URL('../data/history/',import.meta.url)
const read = file => readFileSync(new URL(file,root),'utf8')
const files = ['periods','links','alignments','sources','moves']
export const catalog = Object.fromEntries(files.map(k=>[k,JSON.parse(read(k+'.json'))]))
const modern = JSON.parse(read('../teams.json')).teams
const schedules = JSON.parse(read('../seasons/index.json')).seasons
const years = Array.from({length:107},(_,i)=>1920+i)
const active = year => p => p.start<=year && year<p.end
const nameOf = p => [p.market,p.nickname].filter(Boolean).join(' ')
const names = p => [p.id,p.name,...p.aliases,p.dispute?.alternative].filter(Boolean)
const key = s => s.trim().toLowerCase()
export const links = (id,c=catalog) => c.links.filter(l=>l.from===id||l.to===id)

export function season(year,c=catalog) {
  assert(years.includes(year),'Outside reviewed seasons')
  const era=c.alignments.find(active(year))
  return c.periods.filter(active(year)).map(p=>{
    const alignment=era ? Object.keys(era.groups).find(k=>era.groups[k].includes(p.id)) : null
    return {...p,year,name:nameOf(p),alignment,
      membershipStatus:p.membershipStatus??'verified',
      nameStatus:p.dispute?'disputed':p.nameStatus??'verified',
      alignmentStatus:year<1933?'inapplicable':'verified',
      sources:[...new Set([...p.sources,'season'])],
      alignmentSources:era?.sources??['season']}
  })
}

export function resolve(alias,year,c=catalog) {
  return season(year,c).find(p=>names(p).some(n=>key(n)===key(alias)))
}

// Independent roster-size checks. 1934 counts both partial participants.
function expected(y) {
  if(y<1953) return [14,21,18,20,18,20,22,12,10,12,11,10,8,10,11,9,9,10,10,10,
    10,10,10,8,10,10,10,10,10,10,13,12,12][y-1920]
  return [[1960,12],[1961,13],[1966,14],[1967,15],[1970,16],[1976,26],
    [1995,28],[1999,30],[2002,31],[2027,32]].find(([end])=>y<end)[1]
}

export function validate(c) {
  const ids=new Set(c.periods.map(p=>p.id))
  const registry=c.sources.sources
  assert(c.sources.reviewer && c.sources.retrieved)
  for(const [id,s] of Object.entries(registry)){
    assert(s.credit && s.use && (id==='current'?s.url==='../teams.json':new URL(s.url).protocol==='https:'),id)
  }
  function cited(record){
    assert(Array.isArray(record.sources)&&record.sources.length,'Missing evidence')
    for(const id of record.sources) assert(Object.hasOwn(registry,id)&&registry[id].use!=='rights review only','Bad citation '+id)
  }
  cited({sources:['season','apfa','current']})
  for(const r of [...c.periods,...c.alignments,...c.links,...c.moves]) cited(r)
  for(const {start,end} of [...c.periods,...c.alignments]){
    assert(years.includes(start)&&Number.isInteger(end)&&end>start&&end<=2027,'Invalid interval')
  }
  for(const p of c.periods){
    for(const status of [p.nameStatus,p.membershipStatus]){
      if(status!==undefined)assert(['verified','unknown','estimated','pending','disputed'].includes(status))
    }
    assert(/^[A-Za-z0-9]+$/.test(p.id)&&p.nickname&&(p.market||p.kind==='joint'))
    if(p.dispute){
      assert(p.dispute.field==='name'&&p.dispute.alternative&&p.dispute.reason)
      cited({sources:[p.dispute.source]})
    }
    if(p.kind==='joint'){
      const parents=c.links.filter(l=>l.type==='combined'&&l.to===p.id&&l.year===p.start)
      assert(p.end===p.start+1&&new Set(parents.map(l=>l.from)).size===2)
    }
  }
  for(const era of c.alignments){
    const members=Object.values(era.groups).flat()
    assert.equal(new Set(members).size,members.length)
    for(const id of members)assert(c.periods.some(p=>p.id===id&&p.start<era.end&&p.end>era.start),'Inactive alignment member '+id)
  }
  for(const y of years){
    assert.equal(c.alignments.filter(active(y)).length,Number(y>=1933))
    const roster=season(y,c),aliases=new Map()
    assert.equal(roster.length,expected(y),'Roster size '+y)
    assert.equal(new Set(roster.map(t=>t.id)).size,roster.length,'Overlapping activity '+y)
    for(const p of roster){
      assert(y<1933||p.alignment,'Missing alignment '+y+' '+p.id)
      for(const n of names(p)){
        const k=key(n)
        assert(k&&(!aliases.has(k)||aliases.get(k)===p.id),'Ambiguous alias '+y+' '+n)
        aliases.set(k,p.id)
      }
    }
  }
  const seen=new Set()
  for(const l of c.links){
    const edge=[l.from,l.to,l.type,l.year].join('/')
    assert(!seen.has(edge),'Duplicate '+edge)
    seen.add(edge)
    assert(c.periods.some(p=>p.id===l.from&&p.start<=l.year),'Anachronistic '+edge)
    assert(ids.has(l.from)&&ids.has(l.to)&&l.from!==l.to&&years.includes(l.year))
    assert(['combined','operations','purchase','transfer','assets','successive-owner','possible-continuity'].includes(l.type))
    if(l.type==='possible-continuity')assert(l.status==='disputed'&&l.reason&&l.sources.length>=2)
    const target=resolve(l.to,l.year,c)
    assert(target?.id===l.to)
    if(l.type==='combined'){
      assert(target.kind==='joint'&&!resolve(l.from,l.year,c))
      assert(resolve(l.from,l.year-1,c)||c.links.some(prev=>prev.type==='combined'&&prev.from===l.from&&prev.year===l.year-1),'Inactive contributor '+edge)
    }else if(l.type==='successive-owner'){
      assert(l.person&&resolve(l.from,l.year,c))
    }else assert(target.start===l.year,'Wrong transfer date '+edge)
  }
  for(const m of c.moves){
    assert(m.from&&m.to&&m.from!==m.to&&ids.has(m.id))
    assert(resolve(m.id,m.year-1,c)&&resolve(m.id,m.year,c))
  }
  assert.equal(new Set(modern.map(t=>t.id)).size,32)
  for(const t of modern){
    for(const y of years.filter(y=>y>=2002)){
      const p=resolve(t.id,y,c)
      assert.equal(p?.id,t.id)
      assert.equal(p.alignment,t.division)
      if(y===2026)assert.equal(p.name,t.location+' '+t.name)
    }
  }
  return true
}

export function report(c=catalog){
  const franchises={}
  const empty=()=>({verified:0,disputed:0,unknown:0,estimated:0,pending:0,inapplicable:0})
  const summaries=years.map(year=>{
    const league=year<1922?'APFA':'NFL'
    const roster=season(year,c)
    const count=empty()
    for(const p of roster){
      const modernId=modern.find(t=>t.id===p.id)?.id??null
      const kind=p.kind??(modernId?'modern':'defunct')
      const total=franchises[p.id]??={kind,modernId,...empty()}
      for(const status of [p.membershipStatus,p.nameStatus,p.alignmentStatus]){
        count[status]++
        total[status]++
      }
    }
    const schedule=schedules.find(s=>s.season===year)
    return {year,league,leagueSource:'apfa',participants:roster.length,...count,
      evidence:c.sources.sources.season.url.replace('{year}',year).replace('{league}',league),
      games:schedule?'existing schedule':'unknown',
      ...(year===1982?{qualification:'conference only',source:'season'}:{}),
      ...(year===1920?{officialStandings:'inapplicable',source:'season'}:{})}
  })
  return {years:summaries,franchises}
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  validate(catalog)
  const coverage=report()
  const sha=s=>createHash('sha256').update(s).digest('hex')
  const hashes=Object.fromEntries(files.map(k=>[k+'.json',sha(read(k+'.json'))]))
  const manifest={schema:1,release:sha(JSON.stringify([hashes,coverage])),hashes,...coverage}
  const output=JSON.stringify(manifest,null,2)+'\n'
  if(process.argv.includes('--write')) writeFileSync(new URL('manifest.json',root),output)
  else assert(read('manifest.json')===output,'Stale manifest. Run node scripts/history.mjs --write')
  console.log(coverage.years.length,'seasons,',Object.keys(coverage.franchises).length,'participant IDs')
}
