import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {periodMedia,selectMedia} from "../js/period-media.js";
const read=p=>JSON.parse(readFileSync("data/"+p+".json"));
const rows=read("history/period-media");
const additions=JSON.parse(readFileSync("docs/period-media-supplement.json","utf8"));
for(const item of additions){
  assert.equal(item.reuse,"reference-only");
  const host=new URL(item.directUrl).host;
  const referenceHosts=["bpldcassets.blob.core.windows.net","wwwfiles.detroithistorical.org",
    "www.opensfhistory.org","www.philageohistory.org","static.clubs.nfl.com","digitalcommons.usf.edu"];
  assert((item.rightsId==="REF"?referenceHosts:["upload.wikimedia.org","thumb.wikimedia.org"]).includes(host));
  if(item.rightsId==="REF"){
    assert.equal(new URL(item.directUrl).protocol,"https:");
    assert(rows.some(row=>row.id===item.id&&row.source===item.sourcePage&&row.rights==="REF"));
  }
  assert(item.availability.mime.startsWith("image/"));
  assert(item.credit&&item.licenseStatus);
  if(item.confidence==="low")assert(!rows.some(r=>r.id===item.id));
}
const games=new Map(read("matchup-history").games.map(g=>[[g[1],g[3],g[5]].join("-"),g]));
for(let y=1920;y<1999;y++)for(const g of read("history/results/"+y))games.set([g[1],g[3],g[5]].join("-"),g);
const periods=read("history/periods");
const facilities=new Set(Object.values(read("history/sites").sites).map(s=>s.id));
assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
assert(rows.length>=100);
for(const row of rows){
  assert(row.credit&&row.period&&row.label&&row.source&&row.id&&row.rights);
  assert.equal([row.gameId,row.teamId,row.siteId].filter(Boolean).length,1);
  assert(!("directUrl" in row));
  assert(row.start<row.end);
  if(row.gameId) assert.equal(games.get(row.gameId)?.[0],row.start,row.gameId);
  if(row.teamId)for(let y=row.start;y<row.end;y++)
    assert(periods.some(p=>p.id===row.teamId&&p.start<=y&&y<p.end));
  if(row.siteId)assert(facilities.has(row.siteId),row.siteId);
  assert(selectMedia([row],{year:row.start,teamId:row.teamId,siteId:row.siteId,
    game:row.gameId?{id:row.gameId}:undefined}).length);
}
const team=(teamId,year)=>selectMedia(rows,{year,teamId});
assert(team("akron",1920).some(r=>r.label.includes("photo")));
assert(!team("akron",1921).length);
assert(!team("GB",1921).length);
assert(!team("LAR",1943).length);
assert(team("LAR",1945).some(r=>r.label.includes("Cleveland")));
assert(team("LAR",1946).some(r=>r.label.includes("Los Angeles")));
assert(!team("CLE",1998).length);
const opener={id:"1942-11-15-GB-CHI",away:"GB",home:"CHI",site:{id:"wrigley-field"}};
const hits=selectMedia(rows,{year:1942,game:opener});
assert.equal(hits[0].gameId,opener.id);
assert(hits.some(r=>r.siteId==="wrigley-field"));
assert(!hits.some(r=>r.period.includes("1950")));
assert(!selectMedia(rows,{year:1942,game:{...opener,id:"1942-11-15-CHI-GB",site:null},siteId:"wrigley-field"}).some(r=>r.gameId||r.siteId));
assert(!selectMedia(rows,{year:1943,game:opener}).some(r=>r.gameId));
assert(selectMedia(rows,{year:1965,game:{id:"1966-01-02-CLE-GB"}}).some(r=>r.gameId));
assert(!selectMedia(rows,{year:1942,siteId:"original-city-stadium"}).length);
assert.deepEqual(selectMedia(null,{}),[]);
for(const source of ["javascript:alert(1)","https://commons.wikimedia.org.example.com/","https://upload.wikimedia.org/a.png","https://evil@commons.wikimedia.org/wiki/File:x"]){
  assert(!selectMedia([{...hits[0],source}],{year:1942,game:opener}).length);
}
// Exercise the disclosure without an external network or browser session.
class Node {
  children=[]; attrs={};
  constructor(tag){this.tag=tag}
  append(...nodes){this.children.push(...nodes)}
  setAttribute(key,value){this.attrs[key]=String(value)}
}
globalThis.document={createElement:tag=>new Node(tag)};
const parent=new Node("section");
periodMedia(parent,[],{year:1942,game:opener});
assert.equal(parent.children.length,0);
periodMedia(parent,rows,{year:1942,game:opener});
const [toggle,panel]=parent.children;
assert(panel.hidden);
assert.equal(toggle.attrs["aria-expanded"],"false");
toggle.onclick();
assert(!panel.hidden&&toggle.attrs["aria-expanded"]==="true");
assert(panel.children.some(e=>e.tag==="a"&&e.href===hits[0].source&&e.rel.includes("noreferrer")));
assert(!panel.children.some(e=>e.tag==="img"||e.tag==="summary"));
toggle.onclick();
assert(panel.hidden);
console.log(rows.length+" archive media references verified");
