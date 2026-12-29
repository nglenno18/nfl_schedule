// Cross-check dates, source links and licensing decisions against live selectors.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {periodViews} from "../js/venue-evidence.js";
import {selectMedia} from "../js/period-media.js";
import {marks} from "./historical-marks.mjs";

const read=path=>JSON.parse(readFileSync(path+".json"));
const general=(site,season)=>periodViews(site,season).filter(p=>!p.gameId&&!p.kind);
for(const [id,start,end,fragment] of [
  ["research-minersvillepark",1925,1925,"minersville-park.jpg"],
  ["tampa-stadium",1976,1979,"usf-gandy-g34-00240.jpg"],
  ["foxboro-stadium",2001,2001,"Foxborostade.png"]
]){
  for(let y=start-1;y<=end+1;y++){
    const found=general(id,y).some(p=>p.file.endsWith(fragment));
    assert.equal(found,start<=y&&y<=end,id+" "+y);
  }
  assert(!periodViews(id,2026,start,end).some(p=>p.file.endsWith(fragment)));
}
for(const [id,year,game] of [["foxboro-stadium",1984,"1984-12-02-ARI-NE"],
    ["azteca-stadium",2019,"2019-11-18-KC-LAC"]]){
  assert(periodViews(id,year,null,null,game).some(p=>p.gameId===game));
  for(const key of [null,"another-game"])assert(!periodViews(id,year,null,null,key).some(p=>p.gameId===game));
}
for(const [id,start,end] of [["BUF",1974,2027],["DAL",1960,2002],["PHI",1996,2022],["LAR",1972,1984]]){
  assert(marks.some(m=>m.id===id&&m.start===start&&m.end===end));
}
const media=read("data/history/period-media");
for(const [id,host] of [["1934-10-07-NYG-WAS","www.digitalcommonwealth.org"],
    ["1934-11-29-CHI-DET","www.detroithistorical.org"],["1939-12-10-NYG-GB","www.packers.com"],
    ["1952-12-14-GB-SF","www.opensfhistory.org"],["1960-12-10-GB-SF","www.opensfhistory.org"]]){
  const year=Number(id.slice(0,4));
  const item=selectMedia(media,{year,game:{id}}).find(m=>new URL(m.source).host===host);
  assert(item&&!item.directUrl,id);
  assert(!selectMedia([item],{year,game:{id:"another-game"}}).length);
  assert(!selectMedia([{...item,source:"https://"+host+".example.com/"}],{year,game:{id}}).length);
}
const photos=read("data/history/period-photos");
for(const row of read("docs/period-photo-holds-9")){
  assert(row.sourcePage&&row.rights&&row.status==="hold"&&row.reason);
  assert(!photos.some(p=>p.directUrl===row.directUrl||p.sourcePage===row.sourcePage));
}
console.log("Batch 9 venue windows, event restrictions, logos, holds and archive links passed.");
