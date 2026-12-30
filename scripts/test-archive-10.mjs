// Check the actual release against the game-by-game #144 review.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalize} from '../js/results.js';
import {periodViews} from '../js/venue-evidence.js';
import {reviewedPhotos} from '../js/period-photos.js';
import {supplement} from '../js/stadium-history.js';
import {marks} from './historical-marks.mjs';
import {markEvents} from '../js/era.js';

const read=path=>JSON.parse(readFileSync(path+'.json'));
const batch=file=>read('docs/batch-10/'+file);
const plan=batch('coverage');
const active=read('data/history/period-photos');
const additions=[...batch('period-photos'),...batch('external-photos')];
const files=new Set(additions.map(p=>p.file));
assert.equal(files.size,42);
assert.equal(additions.filter(p=>p.gameId).length,6);
for(const p of additions){
  const row=active.find(v=>v.file===p.file);
  assert(row?.archiveOnly && row.exactSeason && !row.endYear,'Missing archive-only photo '+p.file);
  const photo=reviewedPhotos.find(v=>v.file===p.file);
  assert(photo?.archiveOnly && photo.exactSeason);
  for(const key of ['id','year','caption','gameId','sourcePage','credit','license','byline','previewUrl']){
    assert.deepEqual(row[key],p[key],p.file+' register '+key);
    assert.deepEqual(photo[key],p[key],p.file+' projection '+key);
  }
  assert.equal(row.directUrl,p.directUrl);
  const hit=(y,id)=>periodViews(p.id,y,null,null,id).some(v=>v.file===p.file);
  assert(hit(p.year,p.gameId));
  assert(!hit(p.year-1,p.gameId) && !hit(p.year+1,p.gameId));
  assert.equal(hit(p.year,'unrelated'),!p.gameId);
}
for(const p of [...batch('period-photo-holds-10'),...read('docs/period-photo-holds-9'),...batch('period-media-supplement')]){
  assert(!reviewedPhotos.some(v=>v.file===p.file || v.previewUrl===p.directUrl || v.sourcePage===p.sourcePage),p.sourcePage);
}

const sites=read('data/history/sites');
supplement(sites.sites,read('data/history/venue-facts'));
const recent=read('data/matchup-history').games;
const gains=[],individual=[];
// Preserve the frozen Batch 10 recount when subsequent reviewed archive
// photos are active; the current total is checked independently below.
const afterBatch10=new Set([...read('docs/batch-11/period-photos'),...read('docs/batch-11/external-photos'),
  ...active.filter(p=>p.research==='packers-ballparks')].map(p=>p.file));
const originalGeneral=new Set(),currentGeneral=new Set();
let count=0,illustrated=0,batch10Illustrated=0;
for(let y=1920;y<=2022;y++){
  const rows=y<1999?read('data/history/results/'+y):recent.filter(r=>r[0]===y);
  for(const game of normalize(rows,sites)){
    count++;
    const pictures=periodViews(game.site?.id,y,null,null,game.id);
    if(pictures.length)illustrated++;
    for(const p of pictures.filter(p=>!p.gameId&&!p.kind)){
      currentGeneral.add(game.site.id);
      if(!afterBatch10.has(p.file))originalGeneral.add(game.site.id);
    }
    if(pictures.some(p=>!afterBatch10.has(p.file)))batch10Illustrated++;
    if(pictures.length && pictures.every(p=>files.has(p.file))) gains.push(game.id);
    for(const p of pictures.filter(p=>files.has(p.file)&&p.gameId)){
      assert.equal(p.gameId,game.id);
      assert.equal(pictures[0].file,p.file);
      individual.push(game.id);
    }
  }
}
assert.equal(count,plan.games);
assert.equal(batch10Illustrated,plan.withExternal.illustrated);
assert.deepEqual(gains.sort(),[...plan.newGameIds,...plan.additionalExternalGameIds].sort());
assert.deepEqual(individual.sort(),additions.filter(p=>p.gameId).map(p=>p.gameId).sort());
const verified=read('docs/verified-coverage');
assert.equal(originalGeneral.size,plan.standardOnly.venuesWithGeneralView);
assert.equal(verified.display.venuesWithGeneralView,currentGeneral.size);
assert.equal(verified.totals.illustratedCards,illustrated);
assert.equal(verified.totals.datedMarkAppearances,plan.marks.appearancesProposed);
assert.equal(new Set(marks.map(m=>m.directUrl)).size,plan.marks.distinctProposed);
const dayton=batch('historical-marks-10');
assert.deepEqual(marks.filter(m=>m.id==='dayton'),dayton.marks);
assert.deepEqual(markEvents('dayton'),[]);
for(const held of dayton.holds)assert(!marks.some(m=>m.directUrl===held.directUrl));
console.log(gains.length,'additional games,',illustrated,'illustrated cards, six exact events and the 1922 Dayton graphic verified.');
