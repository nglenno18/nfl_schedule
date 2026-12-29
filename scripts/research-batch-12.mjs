// Local research replay. Only --write updates the two Batch 12 research reports.
import assert from 'node:assert/strict';
import {cpSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {execFileSync,spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {normalize} from '../js/results.js';
import {supplement} from '../js/stadium-history.js';
import {periodViews} from '../js/venue-evidence.js';
import {modernVenuePhoto} from '../js/modern-venue-media.js';
import {selectMedia} from '../js/period-media.js';
import {marks} from './historical-marks.mjs';

const read=(path,cwd='.')=>JSON.parse(readFileSync(join(cwd,path+'.json')));
const batch=name=>read('docs/batch-12/'+name);
const run=(cwd,name,...args)=>execFileSync(process.execPath,['scripts/'+name+'.mjs',...args],{cwd,encoding:'utf8'});
function save(name,report){
  const file='docs/batch-12/'+name+'.json',data=JSON.stringify(report,null,2)+'\n';
  if(process.argv.includes('--write'))writeFileSync(file,data);
  else assert.equal(readFileSync(file,'utf8'),data,'Stale report '+file);
}
run('.','verified-coverage');
const base=read('docs/verified-coverage'), register=read('data/history/period-photos'), media=read('data/history/period-media');
const commons=batch('period-photos'), external=batch('external-photos'), all=[...commons,...external];
const ads=batch('advertisements'), rare=batch('vintage-reference-only'), proofs=batch('period-media-supplement'), links=batch('poster-links');
const sites=read('data/history/sites');
supplement(sites.sites,read('data/history/venue-facts'));
const recent=read('data/matchup-history').games,games=[];
for(let y=1920;y<=2022;y++)games.push(...normalize(y<1999?read('data/history/results/'+y):recent.filter(x=>x[0]===y),sites));
const ids=new Map(games.map(g=>[g.id,g]));
assert.equal(ids.size,16492);
assert.equal(base.totals.illustratedCards,2135);
assert.equal(base.display.venuesWithGeneralView,89);
assert.equal(base.display.scheduledVenues,167);
assert.equal(new Set(marks.map(m=>m.directUrl)).size,53);
assert.deepEqual(marks.filter(m=>m.id==='dayton').map(m=>[m.start,m.end,m.kind]),[[1922,1923,'Program graphic']]);
const notes=readFileSync('js/historical.js','utf8');
for(const [id,label] of [['1927-10-09-yankees-cle23','Venue disputed'],['1934-10-21-brooklyn-DET','Postponed game']]){
  assert(ids.has(id)&&notes.includes('["'+id+'", {\n    label:"'+label+'"'));
}
assert.equal(ids.get('1934-10-21-brooklyn-DET').date,'1934-10-22');
assert(!ids.get('1927-10-09-yankees-cle23').site);
const ranges=[
  ['research-bellevueparkstadium',1923,1924,'1923 or 1924',12],
  ['fenway-park',1934,1936,'1938',21],
  ['research-harvardstadium',1970,1970,'circa 1960s',7],
  ['husky-stadium',2000,2001,'2009-03-10',16],
  ['memorial-stadium-(champaign)',2002,2002,'2004-08-08',8],
  ['alamo-dome',2005,2005,'2003',3],
  ['stubhub-center',2018,2018,'2018-07-23',7]
];
const url=s=>{const u=new URL(s);assert(u.protocol==='https:'&&!u.username&&!u.password);return u;};
const digest=s=>assert.match(s,/^[0-9a-f]{64}$/);
const windowGames=(id,start,end)=>games.filter(g=>g.site?.id===id&&start<=g.season&&g.season<=end);
const held=[...read('docs/period-photo-holds-9'),...read('docs/batch-10/period-photo-holds-10'),
  ...read('docs/batch-11/period-photo-holds-11'),...batch('period-photo-holds-12'),...batch('alternates'),
  ...batch('venue-reference-only'),...batch('artifact-holds'),...ads,...rare,...proofs];
assert.equal(held.filter(r=>r.file?.startsWith('oakland/')).length,4);
assert.equal(all.length,ranges.length);
assert.equal(new Set(all.map(r=>r.file)).size,all.length);
assert.equal(new Set(all.map(r=>r.directUrl)).size,all.length);
for(const [id,start,end,capture,count] of ranges){
  const r=all.find(p=>p.id===id),a=r.availability;
  assert.deepEqual([r.year,r.endYear??r.year,r.captureDate],[start,end,capture]);
  assert.deepEqual([r.applicability.firstSeason,r.applicability.lastSeason,r.applicability.captureDate],[start,end,capture]);
  assert.equal(windowGames(id,start,end).length,count);
  assert(r.archiveOnly&&r.exactSeason&&!r.gameId&&!r.kind);
  assert(![...register,...held].some(h=>h.file===r.file||h.sourcePage===r.sourcePage||h.directUrl===r.directUrl),id);
  assert(r.evidence.length&&r.periodNote&&r.creator&&r.subject&&r.confidence&&r.rights&&r.restrictions);
  r.evidence.forEach(url);
  digest(a.sha256);
  if(r.previewUrl!==r.directUrl)digest(a.previewSha256);
  assert(a.checked==='2026-12-29'&&a.status===200&&a.method);
  for(const dims of [a.browser.original,a.browser.preview])assert(dims.length===2&&dims.every(n=>Number.isInteger(n)&&n>0));
  if(external.includes(r)){
    assert.equal(url(r.sourcePage).hostname,'publish.data.ca.gov');
    for(const u of [r.directUrl,r.previewUrl])assert.equal(url(u).hostname,'gis.wildlife.ca.gov');
    assert.equal(r.rightsStatement[0],'Creative Commons Attribution');
    assert(!r.license);
  }else{
    assert.equal(url(r.sourcePage).hostname,'commons.wikimedia.org');
    assert.equal(r.directUrl,'https://upload.wikimedia.org/wikipedia/commons/'+r.file);
    if(r.previewUrl!==r.directUrl)assert.equal(r.previewUrl,'https://upload.wikimedia.org/wikipedia/commons/thumb/'+r.file+'/960px-'+r.file.split('/').pop());
    const licenses={'husky-stadium':'by/3.0','memorial-stadium-(champaign)':'by-sa/4.0','alamo-dome':'by-sa/3.0'};
    if(licenses[id]){
      const [code,version]=licenses[id].split('/');
      assert.deepEqual(r.license,['CC '+code.toUpperCase()+' '+version,'https://creativecommons.org/licenses/'+licenses[id]+'/']);
    }else assert.match(r.rights,/US public domain|No Copyright – United States/);
  }
}
const event=r=>{
  const g=ids.get(r.gameId);
  assert(g&&g.site?.id===r.venueId&&g.season===(r.season??r.year)&&g.date===(r.gameDate??r.date),r.gameId);
  url(r.sourcePage);url(r.directUrl);
  return g;
};
for(const r of [...rare,...ads]){
  const g=event(r);
  assert(r.author&&r.credit&&r.rights&&r.restrictions&&r.visualReview&&r.directCheck.inspected);
  assert.equal(r.directCheck.status,200);digest(r.directCheck.sha256);
  assert.equal(r.state,ads.includes(r)?'PD-US candidate':'link-only');
  assert(!selectMedia([{gameId:g.id,start:g.season,end:g.season+1,source:r.sourcePage}],{year:g.season,game:g}).length);
}
for(const r of batch('artifact-holds')){
  const g=ids.get(r.gameId??r.candidateGameId);
  assert.equal(g.site.id,r.venueId);
  assert(!links.some(l=>l.gameId===g.id));
}
for(const r of batch('existing-poster-audit')){
  assert(media.some(m=>m.gameId===r.gameId&&m.source===r.sourcePage));
  digest(r.sha256);
}
assert.equal(links.length,17);
assert.equal(proofs.length,links.length);
assert.equal(new Set([...media,...links].map(m=>m.id)).size,media.length+links.length);
assert.equal(new Set(proofs.map(m=>m.directUrl)).size,links.length);
for(const r of proofs){
  const g=event(r),link=links.find(l=>l.id===r.id);
  assert.equal(g.round,'REG');
  assert.equal(r.sourcePage,'https://www.philadelphiaeagles.com/game-day/poster-series/'+g.season+'/');
  assert.equal(url(r.directUrl).hostname,'static.clubs.nfl.com');
  assert.equal(r.reuse,'reference-only');assert.equal(r.rightsId,'REF');
  assert(!('directUrl' in link)&&link.credit.includes(r.creator)&&r.visualReview&&r.restrictions);
  assert(r.availability.status===200&&r.width&&r.height);digest(r.sha256);
  assert(!media.some(m=>m.gameId===g.id&&m.label.startsWith('Poster')));
  for(const y of [g.season-1,g.season,g.season+1]){
    assert.deepEqual(selectMedia(links,{year:y,game:g}),y===g.season?[link]:[]);
  }
  assert(!selectMedia(links,{year:g.season,game:{...g,id:'unrelated'}}).length);
}

// Count only displayable photos/programs/illustrations. Poster links are a distinct measure.
function inventory(selector,linkRows){
  const totals={},byVenue={},bySeason={},byFranchise={},files=new Map();
  const posters=linkRows.filter(r=>r.label.startsWith('Poster · '));
  for(const g of games){
    const id=g.site?.id,views=selector(id,g.season,null,null,g.id);
    files.set(g.id,views.map(r=>r.file));
    const values={games:1,illustratedCards:+!!views.length,photoEligible:+views.some(r=>!r.kind),
      eventPhotos:+views.some(r=>!r.kind&&r.gameId),generalView:+views.some(r=>!r.kind&&!r.gameId),
      programEligible:+views.some(r=>r.kind==='program'),illustrationEligible:+views.some(r=>r.kind==='illustration'),
      posterLinks:selectMedia(posters,{game:g,year:g.season}).length};
    for(const t of [totals,byVenue[id??'unknown']??={},bySeason[g.season]??={},byFranchise[g.home]??={},byFranchise[g.away]??={}])
      for(const [k,n] of Object.entries(values))t[k]=(t[k]??0)+n;
  }
  return {totals,byVenue,bySeason,byFranchise,files};
}
const before=inventory(periodViews,media);
assert.equal(before.totals.posterLinks,30);
const modernChecks=[];
const teams=read('data/teams').teams,facts=read('data/stadium-facts').stadiums;
for(let y=2023;y<=2026;y++){
  for(const t of teams)modernChecks.push([t.stadium.name,y,facts[t.stadium.name]?.opened??0]);
  // Include missing venue fields as negative probes. No home label resolves a game site.
  for(const g of read('data/seasons/'+y).games)modernChecks.push([g.venue?.name,y,0,g.id]);
}
for(const r of read('docs/batch-10/modern-audit').records)modernChecks.push([r.venue,r.season,0,r.gameId,true]);
const modernResults=fn=>Promise.all(modernChecks.map(args=>fn(...args)));
const currentModern=await modernResults(modernVenuePhoto);
const delta=(a,b)=>Object.fromEntries(Object.keys(a).filter(k=>a[k]!==b[k])
  .map(k=>[k,{before:a[k],after:b[k],gain:b[k]-a[k]}]));
function changes(a,b){
  const out={};
  for(const k of Object.keys(a)){
    assert.equal(a[k].games,b[k].games);
    const diff=delta(a[k],b[k]);
    if(Object.keys(diff).length)out[k]={games:a[k].games,...diff};
  }
  return out;
}
const temp=mkdtempSync(join(tmpdir(),'stadium-b12-'));
try{
  for(const dir of ['data','docs','js','scripts'])cpSync(dir,join(temp,dir),{recursive:true});
  const set=(p,d)=>writeFileSync(join(temp,p+'.json'),JSON.stringify(d,null,2)+'\n');
  const build=(name,...flags)=>run(temp,'build-period-'+name,...flags);
  // Project just the new evidence through the unmodified source-page builder.
  // The historical research inputs live outside Git. Keep all 175 current links intact.
  for(const name of ['assets','logos','gaps'])set(name,[]);
  set('docs/period-media-supplement',proofs);
  build('media','.');build('media','.','--check');
  assert.deepEqual(read('data/history/period-media',temp),links);
  set('data/history/period-media',[...media,...links]);
  run(temp,'test-period-media');
  const photoPath='data/history/period-photos';
  const builder=join(temp,'scripts/build-period-photos.mjs');
  const original=readFileSync(builder,'utf8');
  for(const r of all.filter(p=>p.endYear||external.includes(p))){
    set(photoPath,[...register,r]);
    const test=spawnSync(process.execPath,['scripts/build-period-photos.mjs','--write'],{cwd:temp,encoding:'utf8'});
    assert.equal(test.status,1);assert.match(test.stderr,/AssertionError/);
  }
  const scenarios=[];
  for(const [name,rows] of [
    ['Existing builder, no new pins',commons.filter(p=>!p.endYear)],
    ['Including bounded Commons ranges',commons],
    ['Including conditional Carson endpoint',all]
  ]){
    const pins=rows.filter(p=>p.endYear||external.includes(p)).map(p=>[p.file,{
      id:p.id,year:p.year,endYear:p.endYear??p.year,source:p.sourcePage,image:p.directUrl,preview:p.previewUrl}]);
    if(pins.length)writeFileSync(builder,original.replace('const images=rows.map',
      'for(const [file,pin] of '+JSON.stringify(pins)+')external.set(file,pin);\nconst images=rows.map'));
    set(photoPath,[...register,...rows]);
    build('photos','--write');build('photos');
    run(temp,'verified-coverage','--write');run(temp,'verified-coverage');
    const report=read('docs/verified-coverage',temp);
    for(const key of ['unknown','namedWithoutPoint','venueSources'])assert.deepEqual(report[key],base[key]);
    for(const k of Object.keys(base.totals))if(!['illustratedCards','photoEligible'].includes(k))
      assert.equal(report.totals[k],base.totals[k],k);
    assert.deepEqual(report.media,{...base.media,Poster:47});
    for(const k of ['scheduledVenues','datedTeamSeasons','datedDesigns','gameWindow'])assert.deepEqual(report.display[k],base.display[k]);
    assert.equal(report.display.venuesWithGeneralView,89+rows.length);
    const added=report.totals.illustratedCards-base.totals.illustratedCards;
    assert.equal(added,rows.reduce((acc,p)=>acc+ranges.find(r=>r[0]===p.id)[4],0));
    scenarios.push({name,venues:rows.map(r=>r.id),illustratedCards:report.totals.illustratedCards,
      gain:added,venuesWithGeneralView:report.display.venuesWithGeneralView});
  }
  const moduleAt=f=>import(pathToFileURL(join(temp,'js/'+f+'.js')));
  const {periodViews:select}=await moduleAt('venue-evidence');
  const {modernVenuePhoto:modern}=await moduleAt('modern-venue-media');
  assert.deepEqual(await modernResults(modern),currentModern);
  assert.equal((await modern('Highmark Stadium',2025)).id,'orchard-park-1973');
  assert.equal((await modern('Highmark Stadium',2026)).id,'orchard-park-2026');
  const after=inventory(select,[...media,...links]), matchedGameIds={};
  assert.equal(after.totals.illustratedCards,scenarios.at(-1).illustratedCards);
  assert.equal(after.totals.posterLinks,47);
  for(const g of games){
    const old=before.files.get(g.id),now=after.files.get(g.id);
    const row=all.find(r=>r.id===g.site?.id&&g.season>=r.year&&g.season<=(r.endYear??r.year));
    if(row){
      assert.deepEqual(old,[]);assert.deepEqual(now,[row.file]);
      (matchedGameIds[row.id]??=[]).push(g.id);
    }else assert.deepEqual(now,old,g.id);
  }
  for(const [id,start,end,capture,count] of ranges){
    const p=all.find(r=>r.id===id);
    assert.equal(matchedGameIds[id].length,count);
    assert(p.caption.includes(capture.match(/\d{4}/)[0]));
    for(const y of [start-1,start,end,end+1]){
      assert.equal(select(id,y).some(v=>v.file===p.file),y>=start&&y<=end);
      assert(!select('unknown',y,null,null,matchedGameIds[id][0]).some(v=>v.file===p.file));
    }
    assert(!select(id,end+1,start,end).some(v=>v.file===p.file));
  }
  assert.equal(windowGames('soldier-field',1995,1995).filter(g=>after.files.get(g.id).length).length,8);
  // These are reviewed features, not an assumption of one unchanged building per venue ID.
  // Intervals outside the visible configuration remain open even after a venue gains a view.
  const configurations=[
    ['research-bellevueparkstadium',1923,1924,'Brewery boundary and sideline','candidate'],
    ['fenway-park',1933,1933,'Before reconstruction','open'],
    ['fenway-park',1934,1936,'Rebuilt covered grandstand','candidate'],
    ['fenway-park',1944,1948,'After seating and bullpen changes, investigate further subdivisions','open'],
    ['research-harvardstadium',1970,1970,'Open permanent horseshoe before field work','candidate'],
    ['husky-stadium',1994,1994,'Earlier surface and scoreboard','open'],
    ['husky-stadium',2000,2001,'Track and roofed decks during the first FieldTurf installation','candidate'],
    ['memorial-stadium-(champaign)',2002,2002,'Facade before the west side reconstruction','candidate'],
    ['alamo-dome',2005,2005,'Original north plaza and roof','candidate'],
    ['stubhub-center',2017,2017,'Upgrade year, confirm timing','open'],
    ['stubhub-center',2018,2018,'After upgrades, before new branding','conditional external'],
    ['stubhub-center',2019,2019,'New roof branding and plaza','open'],
    ['pontiac-silverdome',1975,1984,'Original inflated roof','open'],
    ['pontiac-silverdome',1985,2001,'Replacement roof, including temporary repairs in 1999','held'],
    ['franklin-field',1958,1968,'Grass before the surface conversion','open'],
    ['franklin-field',1969,1970,'Early artificial turf','reference only']
  ].map(([id,first,last,feature,status])=>{
    const fixtures=windowGames(id,first,last);
    const file=all.find(p=>p.id===id&&p.year===first&&(p.endYear??p.year)===last);
    const eligible=fixtures.filter(g=>after.files.get(g.id).length).length;
    assert(fixtures.length&&fixtures.every(g=>!before.files.get(g.id).length));
    assert.equal(eligible,file?fixtures.length:0);
    return {id,first,last,feature,status,games:fixtures.length,before:0,projected:eligible};
  });
  for(const id of new Set(configurations.map(c=>c.id))){
    const windows=configurations.filter(c=>c.id===id);
    for(const g of windowGames(id,1920,2022))
      assert.equal(windows.filter(c=>g.season>=c.first&&g.season<=c.last).length,1,g.id);
  }
  const queue=base.venueImageGaps.map(v=>{
    const n=before.byVenue[v.id].illustratedCards, p=all.find(r=>r.id===v.id);
    const hold=batch('period-photo-holds-12').find(r=>r.id===v.id);
    const reference=batch('venue-reference-only').find(r=>r.id===v.id);
    const decision=p?(external.includes(p)?'conditional external':'candidate'):hold?'held':reference?'reference only':'needs configuration research';
    return {...v,priority:n?'some imagery, no general view':'no imagery',illustratedBefore:n,decision,
      ...(p?{capture:p.captureDate,scope:[p.year,p.endYear??p.year],basis:p.periodNote}:{}),
      illustratedProjected:after.byVenue[v.id].illustratedCards};
  }).sort((a,b)=>Number(!!a.illustratedBefore)-Number(!!b.illustratedBefore)||b.games-a.games);
  const zero=queue.filter(v=>!v.illustratedBefore);
  assert.equal(zero.length,73);assert.equal(queue.length,78);
  assert(all.every(p=>zero.some(v=>v.id===p.id)));
  const zeroAfter=zero.filter(v=>!v.illustratedProjected).length;
  const adsOnly=ads.filter(r=>!after.files.get(r.gameId).length).map(r=>r.gameId);
  const report={base:'9ac0aa1927070071b8a34a35d10a77bc69128298',
    scope:'1920–2022. Cumulative research scenarios. Counts represent eligibility. Each game contributes to both participant IDs. Poster links never illustrate cards.',
    scenarios,totals:{before:before.totals,after:after.totals,changes:delta(before.totals,after.totals)},
    venues:{named:167,generalBefore:89,generalAfter:scenarios.at(-1).venuesWithGeneralView,zeroBefore:zero.length,zeroAfter},
    configurationScope:'Selected archive windows at nine venues. Open windows can require further subdivision. No league-wide configuration denominator has been established.',
    configurations,matchedGameIds,posterGameIds:links.map(r=>r.gameId),excluded:{advertisementsWithOtherwiseEmptyCards:adsOnly,
      vintageReferences:rare.length,artifactHolds:batch('artifact-holds').length,heldVenues:batch('period-photo-holds-12').map(r=>r.id)},
    modern:{range:[2023,2026],selectorComparisons:modernChecks.length,changes:0},datedDesignsThrough2026:53};
  for(const axis of ['bySeason','byVenue','byFranchise'])report[axis]=changes(before[axis],after[axis]);
  if(process.argv.includes('--browser')){
    set('docs/batch-12/coverage',report);
    for(const f of ['index.html','css','fonts','akron-pros.svg'])cpSync(f,join(temp,f),{recursive:true});
    execFileSync('python',['scripts/research-batch-12-ui.py'],{cwd:temp,stdio:'inherit'});
  }
  save('venue-queue',{scope:'Before activation, ranked within each group by archive games. First/last are schedule bounds only. Scope is an inclusive, reviewed window for the pictured feature. Unreviewed years carry no implied continuity.',queue});
  save('coverage',report);
  console.log(JSON.stringify({scenarios,zeroAfter,modern:report.modern,adsOnly,posterLinks:after.totals.posterLinks},null,2));
}finally{
  rmSync(temp,{recursive:true,force:true});
}
