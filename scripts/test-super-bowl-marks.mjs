import assert from "node:assert/strict";
import {superBowlRecord} from "../js/super-bowl-marks.js";
const records=Array.from({length:61},(_,i)=>superBowlRecord(1966+i));
assert.equal(new Set(records.map(r=>r.url)).size,61);
for(const [i,r] of records.entries()){
  assert.equal(new URL(r.url).host,"www.sportslogos.net");
  assert(r.url.endsWith("/"+(1966+i)+"/Primary-Logo"));
}
assert.equal(records[0].edition,"I");
assert.equal(records[4].edition,"V");
assert.equal(records[44].edition,"XLV");
assert.equal(records[49].edition,"50");
assert.equal(records[59].edition,"LX");
assert.equal(records[60].edition,"LXI");
assert.equal(superBowlRecord(1965),null);
assert.equal(superBowlRecord(2027),null);
console.log("61 distinct season-specific Super Bowl references verified");
