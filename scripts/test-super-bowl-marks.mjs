import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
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
// The source register includes I–IV, but those seasons have NFL-only title
// games. Only explicitly reviewed artwork should trigger an image request.
const supported = [1970,1971,1972,1973,1974,1975,1976,1978,1979,1980,1981,1987,1989,1990,2003,2005,2011,2012];
const withArt = records.map((r,i)=>r.image ? 1966+i : null).filter(Boolean);
assert.deepEqual(withArt,supported);
const files = new Set();
for(const season of supported) {
  const {edition,image} = superBowlRecord(season);
  if(season===2012) {
    assert.equal(image,"data/super-bowl/XLVII.jpg");
    const photo=readFileSync(new URL("../"+image,import.meta.url));
    assert.equal(photo.readUInt16BE(0),0xffd8);
    files.add(photo);
    continue;
  }
  assert.equal(image,`data/super-bowl/${edition}.svg`);
  const svg = readFileSync(new URL("../"+image,import.meta.url),"utf8");
  assert.match(svg,/^<svg\b[^>]*viewBox=/);
  assert.doesNotMatch(svg,/<!DOCTYPE|<!ENTITY|@import|javascript:/i);
  assert.doesNotMatch(svg,/<(?:script|image|foreignObject)\b|\son\w+=|href=["'](?!#)|url\((?!#)/i);
  files.add(svg);
}
assert.equal(files.size,supported.length);
console.log("Checked 61 season-specific references and",files.size,"local Super Bowl marks");
