// Batch 10 research only. Work from the repository root at the checkpoint base.
// Run the existing builders in a throwaway tree. Never alter the live catalogs.
import assert from 'node:assert/strict';
import {cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {modernVenuePhoto} from '../js/modern-venue-media.js';
import {normalize} from '../js/results.js';
import {supplement} from '../js/stadium-history.js';
import {periodViews} from '../js/venue-evidence.js';
import {selectMedia} from '../js/period-media.js';
import {marks} from './historical-marks.mjs';

const text = p => readFileSync(p,'utf8');
const read = p => JSON.parse(text(p+'.json'));
const dir = 'docs/batch-10/';
const evidence = name => read(dir+name);
const save = (file,value) => {
  const data = typeof value==='string' ? value : JSON.stringify(value,null,2)+'\n';
  if(process.argv.includes('--write')) writeFileSync(dir+file,data);
  else assert(text(dir+file)===data,'Stale Batch 10 report: '+file);
};
const run = (cwd,script,...args) => execFileSync(process.execPath,['scripts/'+script+'.mjs',...args],{cwd,encoding:'utf8'});
run('.','verified-coverage');
const original = read('docs/verified-coverage');
const base = read('data/history/period-photos');
const add = evidence('period-photos'), modern = evidence('modern-photos'), external = evidence('external-photos');
const holds = evidence('period-photo-holds-10'), links = evidence('period-media-supplement');
const candidates = evidence('historical-marks-10');
const allPhotos = [...add,...external,...modern];
// After release, adding the proposals to the live catalog again would
// duplicate records and overwrite the pre-integration gap rankings.
if(base.some(p=>p.archiveOnly)){
  if(process.argv.includes('--write'))
    throw Error('The Batch 10 projections are frozen. Reproduce them at commit 820aab6.');
  await import('./test-archive-10.mjs');
  await import('./test-adaptive-stadium-map.mjs');
  console.log('Verified active media. The original projection is preserved at 820aab6.');
  process.exit(0);
}
const sites = read('data/history/sites');
supplement(sites.sites,read('data/history/venue-facts'));
const recent = read('data/matchup-history').games;
const games = [];
for(let year=1920;year<=2022;year++)
  games.push(...normalize(year<1999 ? read('data/history/results/'+year) : recent.filter(g=>g[0]===year),sites));
const lookup = new Map(games.map(g=>[g.id,g]));
assert.equal(lookup.size,16492);
const validUrl = u => {const v=new URL(u);assert(v.protocol==='https:'&&!v.username&&!v.password);};
for(const r of [...allPhotos,...holds,...links,...candidates.marks,...candidates.holds]){
  validUrl(r.sourcePage);validUrl(r.directUrl);
  if(r.previewUrl) validUrl(r.previewUrl);
  assert(r.subject && r.credit && r.creator && r.availability && r.confidence);
  assert((r.rights||r.licenseStatus||candidates.rights[r.rightsId]) && (r.restrictions||r.rightsId));
}
for(const r of allPhotos){
  assert(r.exactSeason && r.periodNote && !r.endYear && r.availability.checked && r.availability.method);
  assert(!base.some(x=>x.file===r.file||x.sourcePage===r.sourcePage));
}
assert.equal(new Set(allPhotos.map(p=>p.file)).size,allPhotos.length);
const audit=evidence('delivery');
assert.equal(audit.samples.length,17);
for(const r of audit.samples){
  validUrl(r.url);
  assert(periodViews(r.id,r.year).some(v=>r.url.includes(v.file)));
  if(!r.decoded){
    assert(r.response.startsWith('429 '));
    const alt=r.alternatePreview;
    assert.equal(alt.response,'200 image/jpeg');
    assert.equal(alt.url,'https://thumb.wikimedia.org/wikipedia/commons/thumb/'+r.url.split('/commons/')[1]+'/960px-'+r.url.split('/').pop());
    assert.match(alt.sha256,/^[0-9a-f]{64}$/);
  }
}
const previousHolds = read('docs/period-photo-holds-9');
assert.equal(previousHolds.filter(r=>r.file?.startsWith('oakland/')).length,4);
for(const r of [...holds,...previousHolds]){
  assert(r.status==='hold' && r.reason);
  assert(!allPhotos.some(x=>x.sourcePage===r.sourcePage||x.directUrl===r.directUrl));
}
for(const h of read('docs/historical-marks-9').holds)
  assert.equal([...candidates.holds,...candidates.marks].filter(p=>p.directUrl===h.directUrl).length,1);
const periods = read('data/history/periods');
const catalog = [...marks,...candidates.marks];
const designs = items => new Set(items.map(m=>m.directUrl)).size;
assert.equal(designs(marks),52);
const slots = new Set();
for(const r of catalog) {
  assert(r.start<r.end && r.end<=2027 && r.dating.length);
  for(let year=r.start;year<r.end;year++){
    assert(periods.some(p=>p.id===r.id && p.start<=year && year<p.end &&
      [p.market,p.nickname].filter(Boolean).join(' ')===r.subject));
    const key=r.id+'-'+year;
    assert(!slots.has(key));slots.add(key);
  }
}
for(const r of candidates.marks){
  assert(candidates.availability[r.availability] && candidates.rights[r.rightsId]);
  assert.equal(r.kind,'Program graphic');
  assert.deepEqual([r.id,r.start,r.end],['dayton',1922,1923]);
  for(const key of r.evidenceGameIds){
    const g=lookup.get(key);assert(g.home===r.id && g.season===1922);
  }
  for(const y of [1921,1922,1923])
    assert.equal(catalog.some(m=>m.id===r.id&&m.start<=y&&y<m.end),y===1922);
}
const addedAppearances = games.reduce((n,g)=>n+[g.away,g.home].filter(id=>
  candidates.marks.some(m=>m.id===id&&m.start<=g.season&&g.season<m.end)).length,0);
assert.equal(addedAppearances,8);

// Distinguish declared locations from the current home label. Cross-check the
// season playoff tuples against matchup-history once, preserving its game IDs.
// Reproduce #143's selected-game reference path independently. Its home
// fallback is a UI convention and never enters the list of verified sites.
globalThis.document={addEventListener(){}};
globalThis.window={addEventListener(){}};
const {stadiumOf}=await import('../js/stadiums.js');
const league={teamById:new Map(read('data/teams').teams.map(t=>[t.id,t]))};
const sample=evidence('modern-delivery');
const responses=new Map(sample.samples.map(r=>[r.url,r]));
assert.equal(responses.size,43);
const modernBySeason = [], modernGames = [], referenceChecks=[];
const urlCounts=new Map();
const imageURL=p=>p.previewUrl??'https://upload.wikimedia.org/wikipedia/commons/'+
  (p.thumb?'thumb/'+p.file+'/960px-'+p.file.split('/').pop():p.file);
const newBuffalo=evidence('buffalo-evidence').games;
const reviewed = [...newBuffalo,...read('docs/buffalo-evidence').games,...read('docs/philadelphia-evidence').games];
const corrections = read('docs/modern-review-6').postseasonNameCorrections;
for(let year=2023;year<=2026;year++){
  const s=read('data/seasons/'+year);
  const finals=normalize(recent.filter(row=>row[0]===year),sites);
  assert.equal(finals.length,s.playoffs?.length??0);
  const rows=[];
  const display={referenceMatches:0,completedWithReference:0,sameYear:0,construction:0,
    viaHomeLabel:0,referenceURLDecoded:0,completedReferenceURLDecoded:0};
  const addSite=(gameId,date,venue,siteId,basis,round,completed=true)=>{
    const registered=siteId&&!siteId.startsWith('unlisted:');
    const r={gameId,season:year,date,round,completed,basis,venue,siteId:registered?siteId:null};
    if(corrections[gameId]) r.proposedLabel=corrections[gameId];
    rows.push(r);
  };
  for(const g of s.games){
    const name=stadiumOf(league,{...g,season:year,seasonStatus:s.status});
    const p=await modernVenuePhoto(name,year);
    if(p){
      assert(!p.gameId && p.year<=year);
      const url=imageURL(p),probe=responses.get(url);
      assert(probe && probe.id===p.id && probe.year===p.year);
      urlCounts.set(url,(urlCounts.get(url)??0)+1);
      display.referenceMatches++;
      if(g.result)display.completedWithReference++;
      if(!g.venue?.name)display.viaHomeLabel++;
      if(p.construction)display.construction++;
      if(p.year===year)display.sameYear++;
      if(probe.decoded)display.referenceURLDecoded++;
      if(probe.decoded && g.result)display.completedReferenceURLDecoded++;
      referenceChecks.push({year,name,gameId:g.id,photo:p.file});
    }
    const e=reviewed.find(x=>x.id===g.id);
    if(e){
      assert(!g.venue && g.result && e.sources.length);
      assert.deepEqual([e.season,e.date,e.home,e.away,e.round],[year,g.date,g.home,g.away,g.type]);
      if(newBuffalo.includes(e)){
        assert.deepEqual([e.awayScore,e.homeScore],[g.result.away,g.result.home]);
        assert(e.sources.length>=2);
        for(const url of e.sources) validUrl(url);
      }
      if(e.home==='BUF') assert.equal(e.siteId,year===2025?'orchard-park-1973':'research-newhighmarkstadium');
      addSite(g.id,g.date,e.historicalName,e.siteId,'gamebook/review',g.type);
    }else if(g.venue?.name){
      const [n]=normalize([[year,g.date,g.type,g.away,null,g.home,null,g.venue.name,0]],sites);
      addSite(g.id,g.date,g.venue.name,n.site.id,'explicit',g.type,!!g.result);
    }
  }
  for(const g of finals){
    const matches=s.playoffs.filter(x=>x.round===g.round && x.away===g.away && x.home===g.home &&
      x.result.away===g.as && x.result.home===g.hs);
    assert.equal(matches.length,1);
    addSite(g.id,g.date,g.site.name,g.site.id,'matchup-history',g.round);
  }
  for(const r of rows){
    assert.equal(periodViews(r.siteId,year,null,null,r.gameId).length,0);
    // Keep the registry's raw IDs, including unresolved international sites.
    // Crosswalk only explicit or researched names using #143, never a team.
    const ref=await modernVenuePhoto(r.proposedLabel??r.venue,year);
    assert(ref,'Missing building crosswalk for '+r.gameId);
    r.photoSiteId=ref.id;
    if(!r.siteId)assert.equal(r.basis,'explicit');
    else if(r.siteId==='research-newhighmarkstadium'){
      assert.equal(year,2026);
      assert.equal(r.venue,'Highmark Stadium');
      assert.equal(r.photoSiteId,'orchard-park-2026');
    }else assert.equal(r.photoSiteId,r.siteId);
    r.possibleFiles=modern.filter(x=>x.year===year && x.id===r.photoSiteId && (!x.gameId||x.gameId===r.gameId)).sort((a,b)=>Number(!!b.gameId)-Number(!!a.gameId)).map(x=>x.file);
  }
  const completed=s.games.filter(x=>x.result).length;
  modernBySeason.push({year,status:s.status,regular:s.games.length,completedRegular:completed,
    postseason:finals.length,explicitRegular:rows.filter(x=>x.basis==='explicit').length,
    reviewedRegular:rows.filter(x=>x.basis==='gamebook/review').length,
    completedWithoutSpecificSiteEvidence:completed+finals.length-rows.filter(r=>r.completed).length,
    futureRegular:s.games.length-completed,namedButUnregistered:rows.filter(r=>!r.siteId).length,
    display,exactSeasonEligibleNow:0,possibleWithSeparateModernData:rows.filter(x=>x.possibleFiles.length).length});
  modernGames.push(...rows);
}
assert.equal(new Set(modernGames.map(r=>r.gameId)).size,modernGames.length);
assert.equal(modernGames.filter(x=>x.basis==='gamebook/review').length,reviewed.length);
assert.equal(modernGames.filter(r=>r.basis==='matchup-history').length,39);
assert(!base.some(p=>(p.endYear??p.year)>2022));
assert(modern.every(p=>modernGames.some(g=>g.possibleFiles.includes(p.file))));
for(const [url,probe] of responses) assert.equal(urlCounts.get(url),probe.games);
assert.equal(referenceChecks.length,1088);
const modernScope='2023–26 at #143. Modern regular-season building references include the UI home fallback. These do not verify a site or an exact-year photograph. Delivery counts use one sample per distinct URL. Only specific venue-evidence records are enumerated, with six proposed label corrections kept separate. Count playoff archive IDs once. The playoff tuples themselves have no venue field. No fallback from home or city in the exact-year projection.';

// Run original compilers and selectors with disposable fixtures only.
// The separate NJ host stays out of the standard generator.
const temp=mkdtempSync(join(tmpdir(),'stadium-season-b10-'));
try{
  for(const folder of ['data','scripts','js','docs']) cpSync(folder,join(temp,folder),{recursive:true});
  const put = (path,rows)=>writeFileSync(join(temp,path+'.json'),JSON.stringify(rows));
  put('data/history/period-photos',[...base,...add]);
  run(temp,'build-period-photos','--write');
  run(temp,'build-period-photos');
  run(temp,'verified-coverage','--write');
  run(temp,'verified-coverage');
  for(const test of ['test-archive-photos','test-archive-7','test-archive-9','test-venue-images-8'])
    run(temp,test);
  const stagedReport=read(join(temp,'docs/verified-coverage'));
  const staged=(await import(pathToFileURL(join(temp,'js/venue-evidence.js')))).periodViews;
  // A naive catalog append would change which dated building references
  // appear on modern cards. Flag side effects without changing app behavior.
  const afterReferences=(await import(pathToFileURL(join(temp,'js/modern-venue-media.js')))).modernVenuePhoto;
  const changes=new Map();
  for(const {year,name,gameId,photo} of referenceChecks){
    const next=await afterReferences(name,year);
    if(next.file===photo)continue;
    assert(!next.gameId && add.some(r=>r.file===next.file));
    const r=changes.get(next.file)??{venue:name,oldFile:photo,newFile:next.file,referenceYear:next.year,bySeason:{}};
    (r.bySeason[year]??=[]).push(gameId);
    changes.set(next.file,r);
  }
  save('modern-audit.json',{scope:modernScope,bySeason:modernBySeason,records:modernGames,
    changedReferenceChoicesIfHistoricalRowsAppended:[...changes.values()]});
  // Check the new design with the original mark builder and recount in the
  // disposable fixture. The actual catalog and undated runtime stay intact.
  const fixture=read('docs/historical-marks-9');
  fixture.marks.push(...candidates.marks);
  Object.assign(fixture.rights,candidates.rights);
  Object.assign(fixture.availability,candidates.availability);
  put('docs/historical-marks-9',fixture);
  run(temp,'build-period-marks','--write');
  run(temp,'build-period-marks');
  run(temp,'verified-coverage','--write');
  const datedReport=read(join(temp,'docs/verified-coverage'));
  assert.equal(datedReport.totals.datedMarkAppearances,original.totals.datedMarkAppearances+addedAppearances);
  assert.equal(datedReport.display.datedTeamSeasons,slots.size);
  assert.equal(datedReport.display.datedDesigns['Program graphic'],1);
  // Test the modern photos independently. Use a fresh module directory
  // to avoid changing the historical fixture already loaded in this process.
  put('data/history/period-photos',[...base,...modern]);
  run(temp,'build-period-photos','--write');
  run(temp,'build-period-photos');
  cpSync(join(temp,'js'),join(temp,'modern-js'),{recursive:true});
  const future=(await import(pathToFileURL(join(temp,'modern-js/venue-evidence.js')))).periodViews;
  assert.equal(modernGames.length,89);
  assert.equal(modernGames.filter(r=>!r.siteId && r.photoSiteId).length,21);
  assert.equal(modernGames.filter(r=>r.proposedLabel).length,6);
  assert(modernGames.every(r=>r.completed));
  assert.deepEqual(modernBySeason.map(r=>r.possibleWithSeparateModernData),[0,0,11,8]);
  for(const g of modernGames){
    const files=future(g.photoSiteId,g.season,null,null,g.gameId).map(p=>p.file);
    assert.deepEqual(files,g.possibleFiles);
  }
  for(const p of modern){
    for(let y=1920;y<=2026;y++){
      const hit=(id,event)=>future(id,y,null,null,event).some(v=>v.file===p.file);
      assert.equal(hit(p.id,p.gameId),y===p.year);
      assert.equal(hit(p.id,'unrelated'),y===p.year&&!p.gameId);
      assert(!hit('research-newhighmarkstadium',p.gameId));
      if(p.id.startsWith('orchard-park-'))
        assert(!hit(p.id==='orchard-park-1973'?'orchard-park-2026':'orchard-park-1973',p.gameId));
    }
  }
  // Test which dated references the selected-game path can use.
  const modernSelector=(await import(pathToFileURL(join(temp,'modern-js/modern-venue-media.js')))).modernVenuePhoto;
  for(const [label,year,id] of [['Highmark Stadium',2026,'orchard-park-2026'],
      ['Melbourne Cricket Ground',2026,'melbourne-cricket-ground'],
      ['Lincoln Financial Field',2025,'lincoln-financial-field'],['Wembley Stadium',2025,'wembley-stadium']]){
    const selected=await modernSelector(label,year);
    assert.equal(selected.file,modern.find(p=>p.id===id&&!p.gameId).file);
  }
  assert.equal((await modernSelector('Highmark Stadium',2025)).id,'orchard-park-1973');
  // Model the external source in memory only. The host allowlist stays unchanged.
  const fixturePhotos=(await import(pathToFileURL(join(temp,'modern-js/period-photos.js')))).reviewedPhotos;
  fixturePhotos.push(...external);
  const extended=(await import(pathToFileURL(join(temp,'modern-js/venue-evidence.js')).href+'?external')).periodViews;
  for(const p of external){
    for(let y=1920;y<=2026;y++)
      assert.equal(extended(p.id,y,null,null).some(v=>v.file===p.file),y===p.year);
    assert.deepEqual(games.filter(g=>extended(g.site?.id,g.season,null,null,g.id).some(v=>v.file===p.file)),
      games.filter(g=>g.site?.id===p.id && g.season===p.year));
  }
  // Exercise the real link builder with the supplement alone. No private source dump needed.
  for(const file of ['assets','logos','gaps'])put(file,[]);
  put('docs/period-media-supplement',links);
  run(temp,'build-period-media','.');
  const projected=read(join(temp,'data/history/period-media'));
  assert.equal(projected.length,links.length);
  const linkAudit=[];
  for(const r of links){
    const item=projected.find(x=>x.id===r.id);
    assert(item && !item.directUrl && r.reuse==='reference-only' && r.rightsId==='REF');
    assert(!read('data/history/period-media').some(x=>x.id===r.id));
    const eligible=games.filter(g=>g.season===item.start && (r.gameId?g.id===r.gameId:g.site?.id===r.siteId));
    assert(eligible.length);
    if(r.gameId) assert.equal(eligible[0].site.id,r.verifiedSite);
    const matches=games.filter(g=>selectMedia([item],{game:g,year:g.season}).length);
    assert.deepEqual(matches,r.requiresSourceHostReview?[]:eligible);
    linkAudit.push({id:r.id,qualifiedIds:eligible.map(g=>g.id),supportedBySelector:!!matches.length});
  }
  const allowed=(p,g)=>p.id===g.site?.id && p.year===g.season && (!p.gameId||g.id===p.gameId);
  for(const p of [...add,...external]){
    assert(games.some(g=>allowed(p,g)));
    if(p.gameId) assert.equal(games.filter(g=>allowed(p,g)).length,1);
    if(external.includes(p)){
      assert.equal(p.id,'giants-stadium');assert.equal(p.year,1985);
      assert.equal(new URL(p.directUrl).host,'img.nj.gov');assert.equal(p.previewUrl,p.directUrl);
      continue;
    }
    for(let y=1920;y<=2026;y++){
      const hit=(a,b,id)=>staged(p.id,y,a,b,id).some(v=>v.file===p.file);
      assert.equal(hit(null,null,p.gameId),y===p.year);
      assert.equal(hit(null,null,'unrelated'),y===p.year&&!p.gameId);
      for(const [a,b] of [[p.year,p.year],[1920,2026]])
        assert.equal(hit(a,b,p.gameId),y===p.year);
    }
  }
  assert.equal(linkAudit.filter(r=>r.supportedBySelector).length,4);
  assert.equal(holds.length,27);
  const general=new Set(),afterGeneral=new Set(),seasons=new Map(),venues=new Map();
  const gained=[],conditional=[],missing=[],remaining=[];
  for(const g of games){
    const id=g.site?.id,y=g.season;
    const prior=periodViews(id,y,null,null,g.id),next=staged(id,y,null,null,g.id);
    for(const v of prior) assert(next.some(p=>p.file===v.file),'Lost '+g.id);
    const hasGeneral=views=>views.some(p=>!p.kind&&!p.gameId);
    if(hasGeneral(prior))general.add(id);
    if(hasGeneral(next))afterGeneral.add(id);
    const extra=external.filter(p=>allowed(p,g));
    if(!prior.length){
      missing.push(g);
      if(next.length) gained.push(g.id);
      else if(extra.length)conditional.push(g.id);
      else remaining.push(g);
    }
    if(!id)continue;
    for(const [group,key] of [[venues,id],[seasons,id+'|'+y]]){
      const r=group.get(key)??{id,year:group===seasons?y:null,names:new Set(),games:0,missing:0,staged:0,conditional:0};
      r.names.add(g.site.name);r.games++;
      if(!prior.length){
        r.missing++;
        if(next.length)r.staged++;
        else if(extra.length)r.conditional++;
      }
      group.set(key,r);
    }
  }
  const classify=(rows,set)=>({missing:rows.length,otherYearsWithGeneralView:rows.filter(g=>set.has(g.site?.id)).length,
    namedNoGeneralView:rows.filter(g=>g.site&&!set.has(g.site.id)).length,unknownVenue:rows.filter(g=>!g.site).length});
  const before=classify(missing,general);
  assert.deepEqual(before,{missing:14824,otherYearsWithGeneralView:13685,namedNoGeneralView:1114,unknownVenue:25});
  assert.equal(general.size,88);assert.equal(venues.size,167);
  assert.equal(stagedReport.totals.illustratedCards,original.totals.illustratedCards+gained.length);
  assert.equal(stagedReport.display.venuesWithGeneralView,afterGeneral.size);
  for(const key of ['unknown','namedWithoutPoint'])assert.deepEqual(stagedReport[key],original[key]);
  assert.equal(remaining.length+conditional.length+gained.length,missing.length);
  const left=r=>r.missing-r.staged-r.conditional;
  const order=(a,b)=>b.missing-a.missing||a.id.localeCompare(b.id)||a.year-b.year;
  const ranked=[...seasons.values()].filter(r=>r.missing).sort(order);
  assert.equal(ranked.length,2047);
  const queue=ranked.filter(left).sort((a,b)=>left(b)-left(a)||order(a,b));
  const quote=s=>'"'+s.replaceAll('"','""')+'"';
  const csv=rows=>['rank,site_id,venue_labels,season,games,unillustrated_base,new_standard,new_external,remaining_if_both',
    ...rows.map((r,i)=>[i+1,r.id,quote([...r.names].sort().join(' / ')),r.year,r.games,r.missing,r.staged,r.conditional,left(r)].join(','))].join('\n')+'\n';
  save('venue-seasons.csv',csv(ranked));
  save('remaining.csv',csv(queue));
  assert.equal(gained.length,332);
  assert.equal(conditional.length,18);
  assert.equal(remaining.length,14474);
  const totals=[...venues.values()].sort(order).map(({names,year,...r})=>({...r,names:[...names].sort(),remaining:left(r)}));
  const summary={base:'df42b3c0f1a90c535632ba6315f01e15add4c228',reproducedAt:'c23086dae9a98afaba8f6a59348265efd90ed2ec',games:games.length,venues:venues.size,
    before:{...before,illustrated:original.totals.illustratedCards,venuesWithGeneralView:general.size,missingVenueSeasons:ranked.length},
    standardOnly:{...classify(missing.filter(g=>!staged(g.site?.id,g.season,null,null,g.id).length),afterGeneral),newPhotos:add.length,newGames:gained.length,illustrated:stagedReport.totals.illustratedCards,
      photoEligible:stagedReport.totals.photoEligible,eventPhotos:stagedReport.totals.eventPhotos,
      venuesWithGeneralView:afterGeneral.size,missingVenueSeasons:ranked.filter(r=>r.missing>r.staged).length},
    withExternal:{newPhotos:external.length,additionalGames:conditional.length,illustrated:games.length-remaining.length,
      ...classify(remaining,afterGeneral),missingVenueSeasons:queue.length},
    marks:{distinctBefore:designs(marks),distinctProposed:designs(catalog),teamSeasonsProposed:slots.size,
      addedAppearances,appearancesProposed:original.totals.datedMarkAppearances+addedAppearances},
    linkAudit,byVenue:totals,newGameIds:gained,additionalExternalGameIds:conditional};
  save('coverage.json',summary);
  console.log(JSON.stringify({...summary,byVenue:totals.slice(0,5),newGameIds:undefined,additionalExternalGameIds:undefined,modernBySeason},null,2));
}finally{rmSync(temp,{recursive:true,force:true});}
