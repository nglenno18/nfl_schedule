import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,cpSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {normalize} from '../js/results.js';
import {supplement} from '../js/stadium-history.js';
import {periodViews} from '../js/venue-evidence.js';
import {reviewedPhotos} from '../js/period-photos.js';
import {modernVenuePhoto} from '../js/modern-venue-media.js';

const read=p=>JSON.parse(readFileSync(p+'.json'));
const batch=p=>read('docs/batch-11/'+p);
const plan=batch('coverage'), external=batch('external-photos');
const soldier=external.find(p=>p.id==='soldier-field');
const approved=[...batch('period-photos'),{...soldier,endYear:2001}];
const files=new Set(approved.map(p=>p.file));
const active=read('data/history/period-photos');
for(const p of approved){
  const row=active.find(v=>v.file===p.file), projected=reviewedPhotos.find(v=>v.file===p.file);
  assert(row?.archiveOnly && projected?.archiveOnly,p.file+' must be activated for the historical archive');
  for(const k of ['id','year','endYear','gameId','caption','alt','credit','byline','sourcePage','previewUrl','license','exactSeason']){
    assert.deepEqual(row[k],p[k],p.file+' register '+k);
    assert.deepEqual(projected[k],p[k],p.file+' display '+k);
  }
  assert.equal(row.directUrl,p.directUrl);
  for(let y=p.year-1;y<=(p.endYear??p.year)+1;y++){
    const eligible=y>=p.year&&y<=(p.endYear??p.year);
    const found=periodViews(p.id,y,null,null,p.gameId).some(v=>v.file===p.file);
    assert.equal(found,eligible,p.file+' season '+y);
    assert.equal(periodViews(p.id,y,null,null,'unrelated').some(v=>v.file===p.file),eligible&&!p.gameId);
  }
}
assert.equal(soldier.applicability.captureDate,'1994-06-17');
assert(!soldier.gameId && soldier.caption.includes('1994'));
for(const p of [...external.filter(p=>p!==soldier),...batch('period-photo-holds-11'),...batch('soldier-field-conditional'),...batch('link-only'),...read('docs/period-photo-holds-9'),...read('docs/batch-10/period-photo-holds-10')]){
  assert(!active.some(v=>v.file===p.file||v.directUrl===p.directUrl||v.sourcePage===p.sourcePage),p.sourcePage);
}
const sites=read('data/history/sites');supplement(sites.sites,read('data/history/venue-facts'));
const recent=read('data/matchup-history').games;
const expected=Object.fromEntries(approved.map(p=>[p.file,[...plan.era.matchedGameIds[p.file]].sort()]));
const matched={}, gained=[], restored1995=[];
const later=new Set(active.filter(p=>p.research==='packers-ballparks').map(p=>p.file));
const general=new Set();
let illustratedCards=0,photoEligible=0;
const temp=mkdtempSync(join(tmpdir(),'archive11-baseline-'));
try{
  cpSync('js',join(temp,'js'),{recursive:true});
  writeFileSync(join(temp,'js/period-photos.js'),'export const reviewedPhotos='+JSON.stringify(reviewedPhotos.filter(p=>!files.has(p.file)))+';');
  const {periodViews:before}=await import(pathToFileURL(join(temp,'js/venue-evidence.js')));
  const {modernVenuePhoto:oldModern}=await import(pathToFileURL(join(temp,'js/modern-venue-media.js')));
  let count=0;const gameIds=new Set();
  for(let y=1920;y<=2022;y++){
    const rows=y<1999?read('data/history/results/'+y):recent.filter(r=>r[0]===y);
    for(const g of normalize(rows,sites)){
      count++;gameIds.add(g.id);
      const a=before(g.site?.id,y,null,null,g.id),b=periodViews(g.site?.id,y,null,null,g.id);
      assert(a.every(p=>b.some(q=>q.file===p.file)),g.id+' existing image lost');
      if(!a.length&&b.length)gained.push(g.id);
      // Retain the Batch 11 census independently from later dated additions.
      const snapshot=b.filter(p=>!later.has(p.file));
      if(snapshot.length)illustratedCards++;
      if(snapshot.some(p=>!p.kind))photoEligible++;
      if(snapshot.some(p=>!p.kind&&!p.gameId))general.add(g.site.id);
      for(const p of b.filter(p=>files.has(p.file))){
        assert.equal(p.id,g.site?.id);if(p.gameId)assert.equal(p.gameId,g.id);
        (matched[p.file]??=[]).push(g.id);
        if(p.file===soldier.file&&y===1995)restored1995.push(g.id);
      }
    }
  }
  assert.equal(count,16492);assert.equal(gameIds.size,16492);
  assert(gameIds.has('1927-10-09-yankees-cle23')&&gameIds.has('1934-10-21-brooklyn-DET'));
  for(const ids of Object.values(matched))ids.sort();
  assert.deepEqual(matched,expected);
  assert.deepEqual(gained.sort(),[...new Set(Object.values(expected).flat())].sort());
  assert.deepEqual(restored1995.sort(),[...plan.era.soldierField1995].sort());
  const teams=read('data/teams').teams, names=new Map(teams.map(t=>[t.id,t.stadium.name])), facts=read('data/stadium-facts').stadiums;
  let checks=0;
  async function same(...args){assert.deepEqual(await modernVenuePhoto(...args),await oldModern(...args));checks++;}
  for(let y=2023;y<=2026;y++){
    for(const t of teams)await same(t.stadium.name,y,facts[t.stadium.name]?.opened??0);
    for(const g of read('data/seasons/'+y).games)await same(g.venue?.name??names.get(g.home),y,0,g.id);
  }
  for(const r of read('docs/batch-10/modern-audit').records)await same(r.venue,r.season,0,r.gameId,true);
  assert.equal(checks,plan.modern.checks);
  assert.equal((await modernVenuePhoto('Highmark Stadium',2025)).id,'orchard-park-1973');
  assert.equal((await modernVenuePhoto('Highmark Stadium',2026)).id,'orchard-park-2026');
  console.log(checks,'modern selections unchanged');
}finally{rmSync(temp,{recursive:true,force:true});}
// The range exception must reject changes to the pinned endpoints, dates
// or facility, as well as arbitrary archive-only ranges.
const rejectTemp=mkdtempSync(join(tmpdir(),'archive11-reject-'));
try{
  cpSync('scripts/build-period-photos.mjs',join(rejectTemp,'builder.mjs'));
  cpSync('data/history/period-photos.json',join(rejectTemp,'data/history/period-photos.json'),{recursive:true});
  const check=(file,patch)=>{
    const rows=active.map(p=>p.file===file?{...p,...patch}:p);
    writeFileSync(join(rejectTemp,'data/history/period-photos.json'),JSON.stringify(rows));
    const result=spawnSync(process.execPath,['builder.mjs'],{cwd:rejectTemp,encoding:'utf8'});
    assert(result.status!==0 && /AssertionError/.test(result.stderr),JSON.stringify(patch));
  };
  check(soldier.file,{endYear:2002});
  check(soldier.file,{year:1993});
  check(soldier.file,{id:'giants-stadium'});
  check(soldier.file,{directUrl:'https://www.clintonlibrary.gov/unreviewed.jpg'});
  check(soldier.file,{gameId:'1995-09-11-GB-CHI'});
  check(approved[0].file,{endYear:approved[0].year+1});
}finally{rmSync(rejectTemp,{recursive:true,force:true});}
const verified=read('docs/verified-coverage');
assert.deepEqual({...verified.totals,illustratedCards,photoEligible},{...plan.baseline.totals,illustratedCards:2135,photoEligible:2108,eventPhotos:70});
assert.deepEqual(verified.display.datedDesigns,plan.baseline.display.datedDesigns);
assert.equal(general.size,89);
assert.equal(gained.length,117);
console.log('Five authorized photos, 117 new illustrated games, eight 1995 Soldier Field games, exact events, dates, and exclusions verified.');
