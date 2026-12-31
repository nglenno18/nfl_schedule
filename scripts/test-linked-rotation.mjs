import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadLeague, loadSeasonIndex, loadSeason } from "../js/data.js";
import { rotationModel } from "../js/rotation-model.js";
import { linkedRings } from "../js/rotation-wheel.js";

globalThis.fetch = async url => ({ ok:true, json:async () => JSON.parse(await readFile(new URL(url),"utf8")) });
const league = await loadLeague();
const seasons = await Promise.all((await loadSeasonIndex()).map(loadSeason));
const models = seasons.map(s => rotationModel(league,s));
const ids = league.divisions.map(d => d.id);
let checks = 0;
for (const [i,m] of models.entries()) {
  const neutral = linkedRings(m,"");
  assert.deepEqual(new Set([...neutral.inner,...neutral.outer]),new Set(ids));
  neutral.inner.forEach((id,index) => {
    assert.equal(m.byDivision.get(id).cross,neutral.outer[index]);
  });
  for (const id of ids) {
    const rings = linkedRings(m,id);
    assert.deepEqual(new Set([...rings.inner,...rings.outer]),new Set(ids.filter(other=>other!==id)));
    for (const [track,field,n] of [["inner","all",3],["outer","cross",4]]) {
      const ordered = rings[track];
      assert.equal(ordered.length,n);
      assert.equal(ordered[0],m.byDivision.get(id)[field]);
      for (let j=1; j<n; j++) {
        const later = models[i+j], earlier = models[i-j];
        if (later) assert.equal(ordered[j],later.byDivision.get(id)[field],m.year+" "+id);
        if (earlier) assert.equal(ordered[n-j],earlier.byDivision.get(id)[field],m.year+" "+id);
      }
    }
    const row = m.byDivision.get(id);
    assert.deepEqual(new Set(rings.inner.slice(1)),new Set([row.home,row.away]));
    if (row.extra) assert.equal(rings.outer[2],row.extra);
    checks++;
  }
}

// A missing season must not shift any slots. The loaded assignments, not
// interpolation or the year number, set both pointers after a gap or retry.
const source = models.find(m=>m.year===2026);
const pinned = linkedRings(source,"NFC-N");
assert.deepEqual(pinned.inner,["NFC-S","NFC-W","NFC-E"]);
assert.deepEqual(pinned.outer,["AFC-E","AFC-W","AFC-S","AFC-N"]);
assert.deepEqual(linkedRings({...source,year:2029},"NFC-N"),pinned);
const incomplete = {byDivision:new Map([["NFC-N",{all:null,cross:"AFC-E"}]])};
assert.equal(linkedRings(incomplete,"NFC-N"),null);
assert.equal(linkedRings(incomplete,""),null);
console.log("Linked rotation passed for "+checks+" division-seasons.");
