import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {normalize} from "../js/results.js";
import {periodViews} from "../js/venue-evidence.js";

const read=p=>JSON.parse(readFileSync(p+".json"));
const photos=read("data/history/period-photos");
const exact=photos.filter(p=>p.exactSeason);
for(const p of exact){
  for(let y=1920;y<=2026;y++){
    if(y>=p.year&&y<=(p.endYear??p.year))continue;
    for(const [a,b] of [[null,null],[p.year,p.endYear??p.year],[1920,2026]]){
      const views=periodViews(p.id,y,a,b,p.gameId);
      assert(!views.some(v=>v.file===p.file),p.file+" leaked into "+y);
    }
  }
}
const sites=read("data/history/sites");
const recent=read("data/matchup-history").games;
const games=[];
for(let y=1920;y<=2022;y++){
  games.push(...normalize(y<1999?read("data/history/results/"+y):recent.filter(r=>r[0]===y),sites));
}
const cotton=games.filter(g=>g.site?.id==="cotton-bowl");
assert.equal(cotton.length,86);
const guide=photos.find(p=>p.id==="cotton-bowl"&&p.year===1965);
assert(guide.exactSeason&&!guide.endYear&&!guide.gameId);
const shown=cotton.filter(g=>periodViews(g.site.id,g.season,null,null,g.id).some(p=>p.file===guide.file));
assert.equal(shown.length,7);
assert(shown.every(g=>g.season===1965&&g.home==="DAL"));
const event="1987-01-25-DEN-NYG";
assert(periodViews("rose-bowl",1986,null,null,event).some(p=>p.gameId===event));
assert(!periodViews("rose-bowl",1986).some(p=>p.gameId===event));
assert(!periodViews("rose-bowl",1987,null,null,event).some(p=>p.gameId===event));
const coverage=read("docs/verified-coverage");
const ids=new Set(games.map(g=>g.site?.id).filter(Boolean));
const covered=new Set(games.filter(g=>g.site&&periodViews(g.site.id,g.season).some(p=>!p.kind)).map(g=>g.site.id));
assert.equal(coverage.display.scheduledVenues,ids.size);
assert.equal(coverage.display.venuesWithGeneralView,covered.size);
assert.equal(coverage.display.venuesWithoutGeneralView,ids.size-covered.size);
assert.deepEqual(new Set(coverage.venueImageGaps.map(g=>g.id)),new Set([...ids].filter(id=>!covered.has(id))));
// Keep the original holds immutable. Any subsequent release must point
// back to that exact asset and supply both evidence and date boundaries.
const held=read("docs/period-photo-holds-8");
const {reviews}=read("docs/period-photo-review-9");
const links=read("data/history/period-media");
assert.equal(reviews.length,held.length);
for(const p of held){
  assert(p.status==="hold"&&p.reason&&p.sourcePage&&p.directUrl&&p.rights&&p.availability?.checked);
  const review=reviews.find(r=>r.id===p.id&&r.previousUrl===p.directUrl);
  assert(review?.reason&&["hold","link-only","display"].includes(review.decision));
  const active=photos.filter(row=>row.sourcePage===p.sourcePage||row.directUrl===p.directUrl);
  if(review.decision==="display"){
    assert(review.evidence&&active.length===1);
    const [r]=active;
    assert(r.id===p.id&&r.exactSeason&&r.sourcePage===p.sourcePage&&r.directUrl===p.directUrl);
    assert.equal(r.year,review.first);
    assert.equal(r.endYear??r.year,review.last);
  }else{
    assert.equal(active.length,0);
    if(review.decision==="link-only"){
      assert(links.some(r=>r.id===review.referenceId&&r.source===p.sourcePage&&r.gameId===p.gameId));
    }
  }
}
console.log(exact.length,"date-restricted views checked. Cotton Bowl guide on 7 of 86 games.",covered.size,"of",ids.size,"venues with general imagery.");
