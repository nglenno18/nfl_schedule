// Negative control. Exercise the unchanged selector in a disposable, non-served directory.
// Nothing in the live app imports any of the research files.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,copyFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {reviewedPhotos} from '../js/period-photos.js';
import {displayViews,periodViews} from '../js/venue-evidence.js';
import {completedPlayoffs} from '../js/completed-seasons.js';
import {modernVenuePhoto} from '../js/modern-venue-media.js';
import {normalize} from '../js/results.js';
import {supplement} from '../js/stadium-history.js';

const read=file=>JSON.parse(readFileSync(file+'.json','utf8'));
const dir='docs/batch-13/',proposals=read(dir+'period-photos');
const windows=proposals.filter(p=>p.status==='proposal-only');
const places=read('data/history/sites'),archive=read('data/matchup-history'),weeks=read('data/completed-weeks');
supplement(places.sites,read('data/history/venue-facts'));
const totals=read(dir+'coverage'),test=mkdtempSync(tmpdir()+'/period-replay-');
try {
  mkdirSync(test+'/js');
  mkdirSync(test+'/data/history',{recursive:true});
  writeFileSync(test+'/package.json','{"type":"module"}');
  const rejected=[];
  for(const p of [...proposals,...read(dir+'external-photos')]){
    writeFileSync(test+'/data/history/period-photos.json',JSON.stringify([p]));
    const r=spawnSync(process.execPath,[process.cwd()+'/scripts/build-period-photos.mjs','--write'],{cwd:test,encoding:'utf8'});
    assert.equal(r.status,1,p.file);
    assert.match(r.stderr,/AssertionError/);
    const check=r.stderr.includes('outside?.year===year')?'archive interval':'file or endpoint';
    rejected.push({file:p.file,check});
  }
  // A hypothetical append bypasses the builder only in this disposable fixture.
  copyFileSync('js/venue-evidence.js',test+'/js/venue-evidence.js');
  writeFileSync(test+'/js/period-photos.js','export const reviewedPhotos='+JSON.stringify([...reviewedPhotos,...windows]));
  const probe=await import(pathToFileURL(test+'/js/venue-evidence.js'));
  const risks={},exact=p=>p.filter(v=>v.gameId).map(v=>v.file);
  let photos=0,illustrated=0,rows=0;
  for(let y=1920;y<=2022;y++){
    const games=y<1999?read('data/history/results/'+y):archive.games.filter(g=>g[0]===y);
    for(const g of normalize(games,places)){
      const id=g.site?.id;
      const before=periodViews(id,y,null,null,g.id),after=probe.periodViews(id,y,null,null,g.id);
      rows++;
      assert.deepEqual(exact(after),exact(before));
      photos+=+after.some(v=>!v.kind);
      illustrated+=+!!after.length;
      if(windows.some(p=>p.id===id&&p.year<=y&&y<=p.endYear))continue;
      assert.deepEqual(before,after);
      const ref=views=>views(id,y).find(p=>p.reference);
      const a=ref(displayViews),b=ref(probe.displayViews);
      if(a?.file===b?.file&&a?.year===b?.year)continue;
      const r=risks[id]??={games:0,years:[],fileChanges:0};
      r.games++;r.fileChanges+=+(a?.file!==b?.file);
      if(!r.years.includes(y))r.years.push(y);
    }
  }
  assert.equal(rows,totals.historical.games);
  assert.equal(photos,totals.historical.afterPhoto);
  assert.equal(illustrated,totals.historical.afterIllustrated);
  assert.equal(risks['pontiac-silverdome'].games,75);
  const aliases={};
  let playoffs=0;
  for(let y=2023;y<=2025;y++){
    const season=read('data/seasons/'+y);
    for(const g of completedPlayoffs(season,{archive,places,weeks})){
      playoffs++;
      const label=g.venue.name;
      if(!await modernVenuePhoto(label,y,0,g.id))aliases[label]=(aliases[label]??0)+1;
    }
  }
  assert.equal(playoffs,39);
  assert.equal(Object.values(aliases).reduce((a,b)=>a+b),6);
  const report={rejected,rows,photos,illustrated,risks,playoffs,aliases};
  const file=dir+'replay.json';
  if(process.argv.includes('--write'))writeFileSync(file,JSON.stringify(report,null,2)+'\n');
  else assert.deepEqual(read(dir+'replay'),report);
  console.log(report);
} finally {
  rmSync(test,{recursive:true,force:true});
}
