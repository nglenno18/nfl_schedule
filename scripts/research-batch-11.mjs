// Research-only projections. No app files or current coverage are written.
// The external endpoint/range policies are modeled only inside deleted temp copies.
import assert from 'node:assert/strict';
import {cpSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {normalize} from '../js/results.js';
import {supplement} from '../js/stadium-history.js';
import {periodViews} from '../js/venue-evidence.js';
import {modernVenuePhoto} from '../js/modern-venue-media.js';
import {marks} from './historical-marks.mjs';
const read=(p,cwd='.')=>JSON.parse(readFileSync(join(cwd,p+'.json'),'utf8'));
const folder='docs/batch-11/';
const save=(name,value)=>{const content=typeof value==='string'?value:JSON.stringify(value,null,2)+'\n';const file=folder+name;if(process.argv.includes('--write'))writeFileSync(file,content);else assert.equal(readFileSync(file,'utf8'),content,'Stale '+file);};
const run=(cwd,script,...args)=>execFileSync(process.execPath,['scripts/'+script+'.mjs',...args],{cwd,encoding:'utf8'});
// After activation, replay the frozen research from its pre-activation
// catalog in a disposable tree. Never overwrite the active coverage report.
const stagedFiles=new Set([...read(folder+'period-photos'),...read(folder+'external-photos')].map(p=>p.file));
const currentRegister=read('data/history/period-photos');
if(currentRegister.some(p=>stagedFiles.has(p.file))){
 const temp=mkdtempSync(join(tmpdir(),'stadium-b11-research-base-'));
 try{
   for(const dir of ['data','docs','js','scripts'])cpSync(dir,join(temp,dir),{recursive:true});
   writeFileSync(join(temp,'data/history/period-photos.json'),JSON.stringify(currentRegister.filter(p=>!stagedFiles.has(p.file)),null,2)+'\n');
   run(temp,'build-period-photos','--write');run(temp,'verified-coverage','--write');
   console.log(run(temp,'research-batch-11').trim());
 }finally{rmSync(temp,{recursive:true,force:true});}
 process.exit(0);
}
run('.','verified-coverage');
const baseline=read('docs/verified-coverage'), active=read('data/history/period-photos');
const standard=read(folder+'period-photos'),external=read(folder+'external-photos');
const alternate=read(folder+'soldier-field-conditional'),holds=read(folder+'period-photo-holds-11'),links=read(folder+'link-only'),mark=read(folder+'historical-marks-11');
const all=[...standard,...external], newFiles=new Set(all.map(p=>p.file));
const sites=read('data/history/sites');supplement(sites.sites,read('data/history/venue-facts'));
const recent=read('data/matchup-history').games;
const games=[];for(let y=1920;y<=2022;y++)games.push(...normalize(y<1999?read('data/history/results/'+y):recent.filter(x=>x[0]===y),sites));
const ids=new Map(games.map(g=>[g.id,g]));assert.equal(ids.size,16492);
assert.equal(baseline.totals.illustratedCards,2018);assert.equal(baseline.display.venuesWithGeneralView,89);
assert.equal(new Set(marks.map(m=>m.directUrl)).size,53);
assert.equal(newFiles.size,all.length);assert.equal(new Set(all.map(p=>p.directUrl)).size,all.length);
const u=x=>{const url=new URL(x);assert.equal(url.protocol,'https:');assert(!url.username&&!url.password);};
for(const p of all){
 for(const k of ['sourcePage','directUrl','previewUrl'])u(p[k]);
 for(const k of ['creator','subject','caption','credit','rights','restrictions','periodNote','confidence'])assert(p[k]?.trim(),p.file+' '+k);
 assert(p.archiveOnly&&p.exactSeason&&!p.endYear&&p.availability.checked==='2026-12-29'&&p.availability.method);
 assert(!active.some(x=>x.file===p.file||x.directUrl===p.directUrl||x.sourcePage===p.sourcePage));
 if(p.license){assert(/^CC BY(?:-SA)? [234]\.0$/.test(p.license[0]));assert(p.license[1].startsWith('https://creativecommons.org/licenses/'));}
 if(p.gameId){let g=ids.get(p.gameId);assert.equal(g.season,p.year);assert.equal(g.site.id,p.id);}
 else assert(games.some(g=>g.site?.id===p.id&&g.season===p.year));
}
const priorHolds=[...read('docs/period-photo-holds-9'),...read('docs/batch-10/period-photo-holds-10')];
assert.equal(priorHolds.filter(x=>x.file?.startsWith('oakland/')).length,4);
for(const h of [...priorHolds,...alternate,...holds,...links])assert(!all.some(p=>p.sourcePage===h.sourcePage||p.directUrl===h.directUrl),h.sourcePage);
assert(!all.some(p=>p.id==='giants-stadium'&&p.year===1986&&p.sourcePage.includes('nj.gov')));
assert(!all.some(p=>p.id==='giants-stadium'&&p.year===2005));
assert.equal(mark.reviewedDisputes.length,7);assert.equal(mark.marks.length,0);
for(const h of mark.reviewedDisputes){assert.equal(h.status,'hold');assert(!marks.some(m=>m.directUrl===h.directUrl));}
assert.equal(marks.find(m=>m.id==='dayton').kind,'Program graphic');assert.deepEqual(marks.filter(m=>m.id==='dayton').map(m=>[m.start,m.end]),[[1922,1923]]);
const soldier=external.find(p=>p.id==='soldier-field');assert.deepEqual([soldier.year,soldier.applicability.firstSeason,soldier.applicability.lastSeason],[1994,1994,2001]);
assert.equal(soldier.applicability.captureDate,'1994-06-17');assert(!soldier.gameId);
let target=games.filter(g=>g.season===1995&&g.site?.id==='soldier-field');assert.equal(target.length,8);
assert(target.every(g=>!periodViews(g.site.id,g.season,null,null,g.id).length));
assert(ids.has('1927-10-09-yankees-cle23')&&ids.has('1934-10-21-brooklyn-DET'));
const photoCategories=views=>({illustratedCards:+!!views.length,photoEligible:+views.some(v=>!v.kind),illustrationEligible:+views.some(v=>v.kind==='illustration'),programEligible:+views.some(v=>v.kind==='program'),eventPhotos:+views.some(v=>!v.kind&&v.gameId)});
const categories=Object.keys(photoCategories([]));
function inventory(selector){
 const result={bySeason:{},byVenue:{},byFranchise:{},byVenueSeason:{},totals:{},gameIds:[],byGame:new Map()};
 for(const g of games){
   const id=g.site?.id??'unknown',views=selector(g.site?.id,g.season,null,null,g.id),c=photoCategories(views);
   result.byGame.set(g.id,{...c,files:views.map(v=>v.file)});
   if(c.illustratedCards)result.gameIds.push(g.id);
   const tables=[result.totals,result.bySeason[g.season]??={},result.byVenue[id]??={},result.byFranchise[g.away]??={},result.byFranchise[g.home]??={},result.byVenueSeason[id+'|'+g.season]??={}];
   for(const t of tables){t.games=(t.games??0)+1;for(const k of categories)t[k]=(t[k]??0)+c[k];}
 }return result;
}
const before=inventory(periodViews);
assert.equal(before.totals.illustratedCards,baseline.totals.illustratedCards);
const compact=(a,b)=>{const rows={};for(const k of Object.keys(a)){const x=a[k],y=b[k];assert.equal(x.games,y.games);if(categories.some(c=>x[c]!==y[c]))rows[k]={before:x,after:y,gain:y.illustratedCards-x.illustratedCards};}return rows;};
// Test the actual modern reference selector on all regular fixtures and all named audit records.
// These are display checks, never venue proof from a home label.
const teams=read('data/teams').teams, facts=read('data/stadium-facts').stadiums, names=new Map(teams.map(t=>[t.id,t.stadium.name]));
const audits=read('docs/batch-10/modern-audit').records;
const modernChecks=[];
for(let y=2023;y<=2026;y++){
 for(const t of teams)modernChecks.push([t.stadium.name,y,facts[t.stadium.name]?.opened??0]);
 for(const g of read('data/seasons/'+y).games)modernChecks.push([g.venue?.name??names.get(g.home),y,0,g.id]);
}
for(const r of audits)modernChecks.push([r.venue,r.season,0,r.gameId,true]);
const modernResult=async fn=>Promise.all(modernChecks.map(args=>fn(...args)));
const baseModern=await modernResult(modernVenuePhoto);
async function project(name,rows,allowExternal=false,allowRange=false){
 const temp=mkdtempSync(join(tmpdir(),'stadium-b11-'));
 try{
   for(const dir of ['data','docs','js','scripts'])cpSync(dir,join(temp,dir),{recursive:true});
   let builder=readFileSync(join(temp,'scripts/build-period-photos.mjs'),'utf8');
   // Pin only these exact three endpoints; the deployed builder is untouched.
   if(allowExternal){
     const pins=external.map(p=>[p.file,{id:p.id,source:p.sourcePage,image:p.directUrl,preview:p.previewUrl,...(p===soldier&&allowRange?{year:1994,endYear:2001}:{})}]);
     builder=builder.replace('const images=rows.map',pins.map(([k,v])=>'external.set('+JSON.stringify(k)+','+JSON.stringify(v)+');').join('\n')+'\nconst images=rows.map');
   }
   // The existing register only allows exact-year archiveOnly rows. Model the
   // single, documented structural range with the actual 1994 capture start
   // and explicit 2001 last season. Never generalize the policy or modify main.
   if(allowRange)builder=builder.replace('archiveOnly===true && exactSeason && year===endYear','archiveOnly===true && exactSeason && (year===endYear || (file==="clinton-library/42-WHPO-P16964-05A.jpg" && year===1994 && endYear===2001))');
   if(allowExternal)writeFileSync(join(temp,'scripts/build-period-photos.mjs'),builder);
   writeFileSync(join(temp,'data/history/period-photos.json'),JSON.stringify([...active,...rows],null,2)+'\n');
   run(temp,'build-period-photos','--write');run(temp,'build-period-photos');
   run(temp,'verified-coverage','--write');run(temp,'verified-coverage');
   const report=read('docs/verified-coverage',temp);
   for(const key of ['unknown','namedWithoutPoint','venueSources','media'])assert.deepEqual(report[key],baseline[key]);
   for(const k of ['games','mapped','unknown','namedWithoutPoint','datedMarkAppearances','programEligible','illustrationEligible'])assert.equal(report.totals[k],baseline.totals[k]);
   assert.equal(report.display.venuesWithGeneralView,89);assert.deepEqual(report.display.datedDesigns,baseline.display.datedDesigns);
   assert.equal(report.display.datedTeamSeasons,baseline.display.datedTeamSeasons);
   const {periodViews:select}=await import(pathToFileURL(join(temp,'js/venue-evidence.js')));
   const {modernVenuePhoto:modern}=await import(pathToFileURL(join(temp,'js/modern-venue-media.js')));
   assert.deepEqual(await modernResult(modern),baseModern,'Modern photo selection changed');
   assert.equal((await modern('Highmark Stadium',2025)).id,'orchard-park-1973');
   assert.equal((await modern('Highmark Stadium',2026)).id,'orchard-park-2026');
   const after=inventory(select);assert.equal(after.totals.illustratedCards,report.totals.illustratedCards);
   const gains=[],matched={};for(const g of games){
     const old=before.byGame.get(g.id),now=after.byGame.get(g.id);
     assert(old.files.every(f=>now.files.includes(f)),g.id+' lost existing image');
     if(!old.illustratedCards&&now.illustratedCards)gains.push(g.id);
     for(const f of now.files.filter(f=>newFiles.has(f))){const p=rows.find(p=>p.file===f);assert.equal(g.site.id,p.id);assert(g.season>=p.year&&g.season<=(p.endYear??p.year));if(p.gameId)assert.equal(g.id,p.gameId);(matched[f]??=[]).push(g.id);}
   }
   for(const p of rows){
     const hit=(y,id)=>select(p.id,y,null,null,id).some(v=>v.file===p.file);
     assert(hit(p.year,p.gameId));assert(!hit(p.year-1,p.gameId));assert(!hit((p.endYear??p.year)+1,p.gameId));
     assert.equal(hit(p.year,'unrelated'),!p.gameId);
     if(p.gameId)assert.deepEqual(matched[p.file],[p.gameId]);
   }
   for(const h of [...priorHolds,...holds,...links,...alternate]){
     assert(!rows.some(p=>p.sourcePage===h.sourcePage||p.directUrl===h.directUrl));
   }
   const sf95=target.filter(g=>after.byGame.get(g.id).illustratedCards).map(g=>g.id);
   assert.equal(sf95.length,allowRange?8:0);
   assert.equal(gains.length,report.totals.illustratedCards-baseline.totals.illustratedCards);
   const output={name,totals:report.totals,display:report.display,newlyIllustrated:gains.length,newGameIds:gains.sort(),matchedGameIds:matched,soldierField1995:sf95,bySeason:compact(before.bySeason,after.bySeason),byVenue:compact(before.byVenue,after.byVenue),byFranchise:compact(before.byFranchise,after.byFranchise),byVenueSeason:compact(before.byVenueSeason,after.byVenueSeason),modernChecks:modernChecks.length};
   console.log(name,output.newlyIllustrated,'gain;',report.totals.illustratedCards,'illustrated;',sf95.length,'1995 Soldier Field; modern unchanged');
   return output;
 }finally{rmSync(temp,{recursive:true,force:true});}
}
const exact=await project('Current builder / existing allowed sources',standard);
const withExternal=await project('Separate precise external-endpoint approval; exact exposure years only',[...standard,...external],true);
const era=await project('Conditional documented Soldier Field 1994–2001 applicability',[...standard,...external.map(p=>p===soldier?{...p,endYear:2001}:p)],true,true);
assert(exact.newlyIllustrated<=withExternal.newlyIllustrated&&withExternal.newlyIllustrated<=era.newlyIllustrated);
assert.equal(era.soldierField1995.length,8);
const report={base:'2da3c9c0cf8ee94e54246e04f264c53235d1d0a6',scope:'1920–2022 unique actual games; franchise appearances count both participants separately, joint participants retain their own IDs. No modern images added. Projection only.',baseline:{totals:baseline.totals,display:baseline.display},exact,withExternal,era,modern:{regularFixtures:1088,checks:modernChecks.length,changedChoices:0},held:{priorDisputedMarks:7,newDatedDesigns:0,backupSoldierField:alternate.length}};
save('coverage.json',report);
const allGaps=Object.entries(before.byVenueSeason).filter(([key,t])=>!key.startsWith('unknown|')&&t.games>t.illustratedCards).map(([key,t])=>{const [site,season]=key.split('|');const a=exact.byVenueSeason[key]?.after??t,b=withExternal.byVenueSeason[key]?.after??t,c=era.byVenueSeason[key]?.after??t;return {site,season:+season,games:t.games,missing:t.games-t.illustratedCards,exact:t.games-a.illustratedCards,external:t.games-b.illustratedCards,era:t.games-c.illustratedCards};});
allGaps.sort((a,b)=>b.missing-a.missing||a.site.localeCompare(b.site)||a.season-b.season);
const csv='rank,site_id,season,games,missing_baseline,missing_standard,missing_with_external,missing_with_soldier_era\n'+allGaps.map((r,i)=>[i+1,r.site,r.season,r.games,r.missing,r.exact,r.external,r.era].join(',')).join('\n')+'\n';save('remaining.csv',csv);
assert.equal(allGaps.reduce((a,r)=>a+r.missing,0),16492-2018-25);
console.log('Verified exclusions, both record IDs, all 16,492 games, all dated designs and modern selectors; no live-data files changed.');
