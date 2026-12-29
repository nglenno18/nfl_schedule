import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {marks} from "./historical-marks.mjs";
import {teamMark,lineage,markEvents} from "../js/era.js";

class Element {
  children=[];
  classList={add(){},remove(){}};
  setAttribute(){}
  append(...parts){this.children.push(...parts);}
  replaceChildren(...parts){this.children=parts;}
}
globalThis.document={createElement:()=>new Element()};
globalThis.Image=class extends Element {remove(){this.removed=true;}};
const league={teamById:new Map([["GB",{}],["TEN",{}]])};
const mark=(id,name,year,periodOnly=true)=>teamMark(id,name,league,{year,periodOnly});
const src=(...args)=>mark(...args).children[0]?.src;
const gb=["GB","Green Bay Packers"];
assert.match(src(...gb,1960),/Packers_green_wordmark/);
assert.match(src(...gb,1970),/Packers_old_logo/);
assert.equal(src(...gb,1958),undefined);
assert.match(src(...gb,1958,false),/espncdn/);
assert.equal(src("CHI","Chicago Bears",1973),undefined);
assert.equal(src("NYG","New York Giants",1975),undefined);
assert.equal(src("NE","Boston Patriots",1971),undefined);
assert.equal(src("TEN","Houston Oilers",1979),undefined);
assert.match(src("TEN","Tennessee Oilers",1997),/Houston_Oilers_logo/);
assert.equal(src("TEN","Houston Oilers",1997),undefined);
assert.equal(src("TEN","Tennessee Oilers",1999),undefined);
assert.match(src("CHI","Chicago Bears",2001),/wordmark/);
assert.match(src("CHI","Chicago Bears",2002),/Chicago_Bears_logo/);
assert.match(src(...gb,1980),/Green_Bay_Packers_logo/);
assert.equal(src("KC","Kansas City Chiefs",1971),undefined);
assert.match(src("KC","Kansas City Chiefs",1972),/Chiefs_logo/);
assert.equal(src("ARI","Chicago Cardinals",1944),undefined);
const bills=["BUF","Buffalo Bills"];
assert.equal(src(...bills,1969),undefined);
assert.match(src(...bills,1970),/Buffalo_Bills_classic_logo/);
assert.match(src(...bills,1973),/Buffalo_Bills_classic_logo/);
assert.match(src(...bills,1974),/Buffalo_Bills_logo_1974-present/);
const bulldogs=["canton","Canton Bulldogs"];
assert.match(src(...bulldogs,1922),/Bulldogs.png/);
for(const year of [1920,1921,1923,1924,1925,1926])assert.equal(src(...bulldogs,year),undefined);
const dayton=["dayton","Dayton Triangles"];
const program=mark(...dayton,1922);
assert.match(program.children[0].src,/Dayton_Triangles_%28AFPA%29_logo\.png$/);
program.children[0].onload();
assert.equal(program.title,"Dayton Triangles · Program graphic · 1922 · Wikimedia Commons");
for(const year of [undefined,1920,1921,1923,1924,1925,1926,1927,1928,1929,1930]){
  for(const periodOnly of [true,false])assert.equal(src(...dayton,year,periodOnly),undefined);
}
const failed=mark(...gb,1962);
failed.children[0].onerror();
assert.equal(failed.children[0].removed,true);
assert.equal(failed.textContent,"GBP");
assert.equal(failed.title,"Team initials");

const periods=JSON.parse(readFileSync("data/history/periods.json"));
for(const {id,subject,start,end,kind,directUrl,sourcePage,dating,credit,rightsId} of marks){
  assert.ok(credit&&rightsId&&dating.length&&start<end);
  assert.match(sourcePage,/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
  assert.match(directUrl,/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//);
  for(let y=start;y<end;y++){
    assert.ok(periods.some(p=>p.id===id&&p.start<=y&&y<p.end&&[p.market,p.nickname].filter(Boolean).join(" ")===subject),subject+" "+y);
    assert.equal(src(id,subject,y),directUrl);
    assert.equal(src(id,subject,y,false),directUrl);
  }
  for(const y of [start-1,end,undefined])assert.notEqual(src(id,subject,y),directUrl);
  assert.equal(src("wrong",subject,start),undefined);
  assert.equal(src(id,"Other club",start),undefined);
  if(!["Championship graphic","Program graphic"].includes(kind)){
    const event=markEvents(id).find(e=>e.year<=start&&end<=e.end&&e.names.includes(subject));
    assert.equal(event?.kind,kind);
    assert.equal(decodeURIComponent(event.urls[0]),decodeURIComponent(sourcePage));
  }
  const badge=mark(id,subject,start);
  badge.children[0].onload();
  assert.match(badge.title,/Wikimedia Commons/);
}
const track=lineage(periods.filter(p=>p.id==="GB"),1963,league);
assert.equal(track.children[0].children[0].children[0].children[0].src,src(...gb,1963));
console.log("Checked "+marks.length+" dated mark windows and historical image fallbacks.");

assert.deepEqual(markEvents("GB").map(e=>[e.year,e.title]),[[1959,"Wordmark"],[1970,"Primary logo"],[1980,"Primary logo"]]);
assert.equal(markEvents("dayton").length,0);
assert.equal(markEvents("canton").length,0);
assert.match(markEvents("BUF")[0].urls[0],/File:Buffalo_Bills_classic_logo.svg$/);
assert.equal(markEvents("IND").length,2);
assert.equal(markEvents("IND")[1].year,2004);
assert.equal(markEvents("TEN").length,1);
assert.deepEqual(markEvents("TEN")[0].names,["Houston Oilers","Tennessee Oilers"]);
assert.match(markEvents("IND")[0].text,/Indianapolis Colts/);
