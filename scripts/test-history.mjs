import assert from 'node:assert/strict'
import {catalog, season, resolve, validate, report, links} from './history.mjs'
assert.equal(validate(catalog), true)
assert.equal(report(catalog).years.length,107)
for(const [year,name,id] of [
 [1920,'Decatur Staleys','CHI'],[1921,'Chicago Staleys','CHI'],[1922,'Chicago Bears','CHI'],
 [1920,'Chicago Tigers','tigers'],[1950,'Baltimore Colts','colts50'],[1953,'Baltimore Colts','IND'],
 [1943,'Steagles','joint43'],[1995,'Cleveland Browns','CLE'],[1999,'Cleveland Browns','CLE'],
 [1996,'Baltimore Ravens','BAL'],[2021,'Washington Football Team','WAS']
]) assert.equal(resolve(name,year)?.id,id)
for(const year of [1996,1997,1998]) assert.equal(resolve('CLE',year),undefined)
assert.equal(resolve('BAL',1995),undefined)
assert.equal(resolve('Kansas City Chiefs',1969),undefined)
assert.equal(resolve('Chicago Bears',1920),undefined)
assert.equal(links('BAL')[0].from,'CLE')
assert.equal(links('CLE')[0].type,'operations')
assert.equal(season(1943).some(t=>['PIT','PHI'].includes(t.id)),false)
assert.equal(resolve('SEA',1976).alignment,'NFC-W')
assert.equal(resolve('SEA',1977).alignment,'AFC-W')
assert.equal(resolve('SEA',2002).alignment,'NFC-W')
for(const mutate of [
 c=>c.periods.push(c.periods[0]),
 c=>c.periods[0].sources=[],
 c=>c.periods[0].sources=['missing'],
 c=>c.links[0].from="BAL",
 c=>c.links.push(c.links[0]),
 c=>c.alignments[1].groups["National Conference"].push("BAL"),
 c=>c.links[0].to='missing',
 c=>c.periods[0].end=1901,
 c=>c.periods.splice(c.periods.findIndex(p=>p.id==='CHI'&&p.end===2027),1),
 c=>c.alignments[0].groups.bad=['missing']
]){
 const copy=structuredClone(catalog)
 mutate(copy)
 assert.throws(()=>validate(copy))
}
const partial=structuredClone(catalog)
partial.periods[0].nameStatus="unknown"
assert.equal(report(partial).franchises.BUF.unknown,57)
assert.equal(report(partial).years.at(-1).unknown,1)
assert(links('PHI').some(l=>l.type==='successive-owner'&&l.to==='PIT'))
assert.equal(report().franchises.tigers.kind,'defunct')
assert.equal(report().franchises.joint44.kind,'joint')
assert.equal(report().franchises.CHI.modernId,'CHI')
assert.equal(report().years.find(s=>s.year===1982).qualification,'conference only')
assert.equal(report().years[0].officialStandings,'inapplicable')
assert.equal(links('heralds')[0].status,'disputed')
assert.notEqual(resolve('Detroit Tigers',1921).id,resolve('Detroit Heralds',1920).id)
console.log('History acceptance and invalid-data cases passed')
