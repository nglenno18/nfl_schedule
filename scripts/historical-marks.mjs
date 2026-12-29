// Resolve display choices without revising a previous batch's evidence.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const catalog=n=>JSON.parse(readFileSync("docs/historical-marks-"+n+".json"));
const previous=catalog(6),current=catalog(7),additional=catalog(9);
const batch10=JSON.parse(readFileSync("docs/batch-10/historical-marks-10.json"));
const overlap=new Set();
for(const row of current.marks){
  assert(current.rights[row.rightsId]&&current.availability[row.availability]);
  for(const old of previous.marks){
    if(old.id!==row.id||old.start>=row.end||row.start>=old.end)continue;
    // Replace only the trailing portion of an earlier wordmark.
    assert(old.subject===row.subject&&old.kind==="Wordmark"&&row.start>=old.start&&row.end>=old.end);
    old.end=row.start;
    overlap.add(old.id);
  }
}
assert.deepEqual([...overlap].sort(),["CHI","MIN","TEN"]);
for(const batch of [additional,batch10]){
  for(const row of batch.marks)assert(batch.rights[row.rightsId]&&batch.availability[row.availability]);
}
export const marks=[...previous.marks.filter(m=>m.start<m.end),...current.marks,...additional.marks,...batch10.marks];
const slots=new Set();
for(const {start,end,id} of marks){
  for(let year=start;year<end;year++){
    const slot=id+"-"+year;
    assert(!slots.has(slot),"Overlapping dated designs for "+slot);
    slots.add(slot);
  }
}
