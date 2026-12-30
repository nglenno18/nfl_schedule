// Read-only selectors and external evidence. --write refreshes only Batch 13 reports.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {normalize} from '../js/results.js';
import {supplement} from '../js/stadium-history.js';
import {periodViews,displayViews} from '../js/venue-evidence.js';
import {reviewedPhotos} from '../js/period-photos.js';
import {modernPhotos} from '../js/modern-venue-photos.js';
import {modernVenuePhoto} from '../js/modern-venue-media.js';

const dir='docs/batch-13/';
const read=path=>JSON.parse(readFileSync(path+'.json','utf8'));
const load=name=>read(dir+name);
function output(name,text){
  if(process.argv.includes('--write'))writeFileSync(dir+name,text);
  else assert.equal(readFileSync(dir+name,'utf8'),text,'Stale report: '+name);
}
const quote=v=>'"'+String(v??'').replaceAll('"','""')+'"';
function csv(name,rows){
  const keys=Object.keys(rows[0]);
  output(name+'.csv',keys.join(',')+'\n'+rows.map(r=>keys.map(k=>quote(r[k])).join(',')).join('\n')+'\n');
}
const reg=read('data/history/sites'),facts=read('data/history/facility-evidence').facilities;
supplement(reg.sites,read('data/history/venue-facts'));
const proposals=load('period-photos'),windows=proposals.filter(p=>p.status==='proposal-only'),[fair]=load('external-photos'),changes=load('changes').sites;
const probes=load('delivery').files, modern=load('modern'), recent=read('data/matchup-history').games;
const general=p=>!p.kind&&!p.gameId;
const catalog=[...reviewedPhotos,...modernPhotos];
for(const [id,y] of Object.entries({'original-city-stadium':1948,'milwaukee-county-stadium':1960,
  'wrigley-field':1950,'griffith-stadium':1925,'lambeau-field':2003})){
  for(const p of periodViews(id,y).filter(p=>!p.id)){
    catalog.push({...p,id});
    if(p.alternate)catalog.push({...p,id,file:p.alternate,secondary:true});
  }
}
const metadata=new Map(read("data/history/period-photos").map(p=>[p.file,p]));
const byFile=new Map(catalog.map(p=>[p.file,p]));
assert.equal(byFile.size,catalog.length);
assert.deepEqual([...byFile.keys()].sort(),Object.keys(probes).sort());
const available=p=>!!probes[p.file]?.decoded;
for(const p of catalog){
  const d=probes[p.file];
  if(!d.url.includes('/media/venues/'))assert.equal(d.url,p.previewUrl??'https://upload.wikimedia.org/wikipedia/commons/'+
    (p.thumb?'thumb/'+p.file+'/960px-'+p.file.split('/').pop():p.file));
  if(d.decoded)assert(d.status===200&&d.decoded.every(v=>v>0));
}
const inside=(p,id,y)=>p.id===id&&p.year<=y&&y<=(p.endYear??p.year);
const patchByFile=new Map(windows.map(r=>[r.file,r]));
assert.equal(patchByFile.size,windows.length);
for(const p of [...proposals,fair]){
  assert(general(p)&&p.exactSeason&&p.archiveOnly&&p.year<=p.endYear&&p.endYear<=2022);
  for(const key of ['file','creator','subject','caption','credit','rights','byline','restrictions','alt','captureDate','periodNote','directUrl','sourcePage'])assert(p[key]?.trim(),p.file+' lacks '+key);
  assert.equal(p.applicability.captureDate,p.captureDate);
  assert(p.evidence.length>=2&&p.rightsEvidence.length&&p.aliases.length);
  assert(p.availability.checked&&p.availability.method);
  assert(p.applicability.firstSeason===p.year&&p.applicability.lastSeason===p.endYear);
  if(p===fair)continue;
  const old=byFile.get(p.file);
  if(old){
    assert(general(old)&&p.id===old.id);
    assert.deepEqual(p.priorApprovedYears,[old.year,old.endYear??old.year]);
  }else assert.equal(p.priorApprovedYears,null);
  for(const k of ['mobileProbe','desktopProbe'])assert(p.availability[k].http===200&&p.availability[k].decoded[0]>0);
  assert(!inside(p,p.id,p.year-1)&&!inside(p,p.id,p.endYear+1)&&!inside(p,'unrelated',p.year));
}
// Separate the two football bowls and Kansas City's 1955 reconstruction. Preserve registry IDs.
function building(id,y){
  if(id==='research-elksfield')return 'akron-league-park';
  if(id==='soldier-field')return id+(y<2002?'@1924':'@2003');
  if(id==='research-municipalstadiumkansascitymissouri')return id+(y<1955?'@1923':'@1955');
  return id;
}
const weeks=read('data/completed-weeks').games;
const observations=new Map(),observedIds=new Set(),missing=[],sourceGames=new Set();
function add(id,y,name,n,post,neutral,completed,matched,ref){
  const b=building(id,y),key=b+'/'+y;
  observedIds.add(id);
  if(!observations.has(key))observations.set(key,{building:b,id,y,names:new Set(),games:0,completed:0,post:0,neutral:0,matched,ref});
  const o=observations.get(key);
  assert.equal(o.matched?.file,matched?.file);
  assert.equal(o.ref?.file,ref?.file);
  o.names.add(name);o.games+=n;o.post+=post;o.neutral+=neutral;o.completed+=completed;
}
let historical={games:0,photo:0,event:0,reference:0,program:0,illustration:0,illustrated:0,afterPhoto:0,afterIllustrated:0};
for(let y=1920;y<=2022;y++){
  const rows=y<1999?read('data/history/results/'+y):recent.filter(x=>x[0]===y);
  for(const g of normalize(rows,reg)){
    const id=g.site?.id;
    assert(!sourceGames.has(g.id));sourceGames.add(g.id);
    const actual=periodViews(id,y,null,null,g.id),shown=displayViews(id,y,null,null,g.id);
    const hasPhoto=actual.some(p=>!p.kind),proposal=windows.find(p=>inside(p,id,y));
    historical.games++;
    historical.photo+=+hasPhoto;
    historical.reference+=+shown.some(p=>p.reference);
    historical.program+=+actual.some(p=>p.kind==='program');
    historical.illustration+=+actual.some(p=>p.kind==='illustration');
    historical.event+=+actual.some(p=>p.gameId&&!p.kind);
    historical.illustrated+=+!!actual.length;
    historical.afterPhoto+=+!!(hasPhoto||proposal);
    historical.afterIllustrated+=+!!(actual.length||proposal);
    if(!id){assert.equal(g.round,'REG');missing.push(g.id);continue}
    if(g.id==='1981-09-06-GB-CHI')assert(id==='soldier-field'&&!hasPhoto&&shown[0].year===1988&&shown[0].reference&&!proposal);
    for(const p of actual)if(p.gameId)assert.equal(p.gameId,g.id);
    // Stadium inventory ignores unrelated event photos, covers and drawings, including in the fallback.
    const matched=periodViews(id,y).find(general);
    const ref=displayViews(id,y).find(p=>p.reference);
    assert(!ref||(!matched&&building(id,ref.year)===building(id,y)));
    add(id,y,g.site.name,1,+(g.round!=='REG'),+(g.neutral===true||!!weeks[g.id]?.[2]),1,matched,ref);
  }
}
assert.equal(observedIds.size,167);
assert.equal(missing.length,25);
assert.deepEqual(missing,read('docs/verified-coverage').unknown);
for(const [key,val] of Object.entries({games:16492,photo:2108,event:70,program:27,illustration:8,illustrated:2135}))assert.equal(historical[key],val);
const archiveIds=observedIds.size;
const selectorNames={'huntington-bank-field':'Huntington Bank Field','northwest-stadium':'Northwest Stadium','nrg-stadium':'NRG Stadium'};
const modernCities=new Map([['orchard-park-2026','Orchard Park, NY']]),modernSources=new Map();
for(let y=2023;y<=2026;y++){
  const known=read('data/seasons/'+y).games.filter(g=>g.venue);
  for(const game of known){
    const group=modern.groups.find(g=>g.selectorIds.includes(game.id));
    assert(group&&group.name===game.venue.name);
    modernCities.set(group.id,[game.venue.city,game.venue.country].filter(Boolean).join(', '));
  }
}
for(const ranges of Object.values(read('docs/modern-names-6'))){
  for(const [id,,url] of Object.values(ranges)){
    modernSources.set(id==='research-newhighmarkstadium'?'orchard-park-2026':id,url);
  }
}
let modernExact=0;
for(const g of modern.groups){
  const {id,season:y}=g;
  assert(g.games>0&&g.completed<=g.games);
  // Only call the selector with the name of the evidenced building, never a team's home fallback.
  let name=g.name;
  if(!await modernVenuePhoto(name,y))name=selectorNames[id]??name;
  const ref=await modernVenuePhoto(name,y);
  if(ref)assert.equal(ref.id,id);
  const eligible=modernPhotos.filter(p=>general(p)&&p.exactSeason&&p.id===id&&p.year===y);
  let matched;
  if(eligible.length){
    assert.equal(g.selectorIds.length,g.games);
    for(const key of g.selectorIds){
      const hit=eligible.find(p=>p.eligibleGames.includes(key));
      assert(hit,key);
      const active=await modernVenuePhoto(name,y,0,key,true);
      assert(active&&(active.file===hit.file||active.gameId===key));
      matched=hit;
    }
    modernExact+=g.games;
  }
  add(id,y,g.name,g.games,g.playoffs,g.neutral,g.completed,matched,matched?undefined:ref);
}
const obs=[...observations.values()];
const sum=(arr,fn)=>arr.reduce((a,o)=>a+fn(o),0);
assert.equal(sum(obs,o=>o.games)+missing.length,17619);
assert.equal(sum(obs,o=>o.games-o.completed),32);
assert.equal(sum(obs,o=>o.post),630);
assert.equal(modernExact,19);
assert.equal(displayViews('soldier-field',2002).length,0);
assert.equal(observations.get('soldier-field@1924/2001').matched.year,1994);
assert.equal(observations.get('soldier-field@2003/2003').matched.year,2003);
assert.equal(observations.get('memorial-stadium-(champaign)/2002').games,8);
assert.equal(observations.get('orchard-park-2026/2026').games,8);
assert(observations.has('orchard-park-1973/2025'));
assert.notEqual(building('original-city-stadium',1948),building('lambeau-field',1957));
assert.equal(reg.sites['Civic Stadium (Buffalo)'].id,reg.sites['War Memorial Stadium'].id);
assert.equal(reg.sites['Monster Park']?.id??reg.sites['3Com Park']?.id,'candlestick-park');
assert.equal(building('research-elksfield',1922),building('akron-league-park',1920));
const keys=['period','reference','none','failure'];
const buildings=Map.groupBy(obs,o=>o.building);
assert.equal(buildings.size,177);
assert.equal(obs.length,2435);
for(const [id,[name]] of Object.entries(changes)){
  assert(observedIds.has(id),id);
  assert(readFileSync(dir+name,'utf8').length>0);
}
function option(o,after){
  if(o.matched)return o.matched;
  if(after)return (after==='conditional'?proposals:windows).find(p=>inside(p,o.id,o.y));
}
function state(o,after){
  const p=option(o,after);
  if(p)return proposals.includes(p)||available(p)?'period':'failure';
  return o.ref?(available(o.ref)?'reference':'failure'):'none';
}
function groupCounts(rows,after){
  const categories={};
  for(const k of keys){
    const records=rows.filter(o=>state(o,after)===k);
    categories[k]={seasons:records.length,games:sum(records,o=>o.games),completed:sum(records,o=>o.completed),facilitiesTouched:new Set(records.map(o=>o.building)).size};
  }
  const approved=rows.filter(o=>option(o,after));
  const fully=[...Map.groupBy(rows,o=>o.building).values()].filter(group=>group.every(o=>option(o,after)));
  const rollup=arr=>({facilities:new Set(arr.map(o=>o.building)).size,seasons:arr.length,games:sum(arr,o=>o.games),completed:sum(arr,o=>o.completed)});
  const facilityBest={period:0,reference:0,failure:0,none:0};
  for(const group of Map.groupBy(rows,o=>o.building).values()){
    const states=new Set(group.map(o=>state(o,after)));
    facilityBest[Object.keys(facilityBest).find(k=>states.has(k))]++;
  }
  return {facilityBest,all:rollup(rows),eligible:rollup(approved),fullyEligibleFacilities:fully.length,referenceEligible:rollup(rows.filter(o=>!option(o,after)&&o.ref)),delivery:categories};
}
function runs(values){
  const r=[];
  for(const y of [...new Set(values)].sort((a,b)=>a-b)){
    if(r.at(-1)?.[1]===y-1)r.at(-1)[1]=y;
    else r.push([y,y]);
  }
  return r.map(([a,b])=>a===b?a:a+'–'+b).join(' / ');
}
const rows=[],seasons=[],segments=[];
for(const [b,list] of buildings){
  list.sort((a,c)=>a.y-c.y);
  const {id}=list[0],raw=[...new Set(list.map(o=>o.id))];
  const alias=[...new Set([...list.flatMap(o=>[...o.names]),...Object.entries(reg.sites)
    .filter(([label,s])=>raw.includes(s.id)&&(!b.endsWith('@1923')||label==='Muehlebach Field')&&
      (!b.endsWith('@1955')||label!=='Muehlebach Field')).map(([label])=>label)])];
  const extras={'research-offermannstadium':['Offermann Stadium'],'research-spartanmunicipalstadium':['Spartan Municipal Stadium','Spartan Stadium'],
    'research-municipalstadiumkansascitymissouri@1923':['Ruppert Stadium','Blues Stadium'],'research-firstbankstadium':['Dudley Field','FirstBank Stadium']};
  for(const extra of extras[b]??[])if(!alias.includes(extra))alias.push(extra);
  const places=Object.values(reg.sites).filter(site=>raw.includes(site.id));
  const before=groupCounts(list,false),after=groupCounts(list,true);
  const row={facility:b,registryIds:raw.join(' | '),namesAsPlayed:[...new Set(list.flatMap(o=>[...o.names]))].join(' | '),aliases:alias.join(' | '),
    cities:[...new Set([...places.map(site=>site.city),modernCities.get(id)].filter(Boolean))].join(' | '),
    sources:[...new Set([...places.map(site=>site.source),modernSources.get(id),...(facts[id]?.sources??[])].filter(Boolean))].join(' | '),
    scheduledYears:runs(list.map(o=>o.y)),seasons:list.length,games:before.all.games,completed:before.all.completed,
    postseason:sum(list,o=>o.post),explicitNeutral:sum(list,o=>o.neutral),
    approvedSeasons:before.eligible.seasons,approvedGames:before.eligible.games,uncoveredSeasons:list.length-before.eligible.seasons,
    uncoveredGames:before.all.games-before.eligible.games,openYears:runs(list.filter(o=>!o.matched).map(o=>o.y))};
  for(const [prefix,counts] of [['before',before],['after',after]])for(const k of keys){
    row[prefix+'_'+k+'_seasons']=counts.delivery[k].seasons;
    row[prefix+'_'+k+'_games']=counts.delivery[k].games;
  }
  row.noGeneralView=!list.some(o=>o.matched||o.ref);
  row.proposedSeasons=after.eligible.seasons;row.proposedGames=after.eligible.games;
  row.stillOpen=runs(list.filter(o=>!option(o,true)).map(o=>o.y));
  row.registerChangeYears=(facts[id]?.renovations??[]).join(' | ');
  row.reviewBreaks=(changes[id]?.[1]??[]).join(' | ');
  row.evidence=changes[id]?.[0]??(facts[id]?'data/history/facility-evidence.json':'');
  row.review=changes[id]?'focused or prior period notes':facts[id]?'registry evidence, further review':'schedule only, changes unresolved';
  rows.push(row);
  const breaks=new Set(changes[id]?.[1]??[]);
  for(const v of facts[id]?.renovations??[]){
    const [first,last]=String(v).split('–');
    breaks.add(Number(first));
    if(last)breaks.add(Number(first.slice(0,4-last.length)+last)+1);
  }
  // Investigation intervals, never an assumption of continuous or unchanged construction.
  let span;
  for(const o of list){
    const proposal=windows.find(p=>inside(p,o.id,o.y));
    const identity=[o.matched?.file,proposal?.file,o.ref?.file].join('|');
    if(!span||span.through!==o.y-1||breaks.has(o.y)||span.identity!==identity){
      span={facility:b,from:o.y,through:o.y,games:0,names:new Set(),identity,
        boundary:breaks.has(o.y)?'check physical change':'schedule or media break',
        status:state(o,false),approved:o.matched?.caption,reference:o.ref?.caption,proposal:proposal?.captureDate,
        review:row.review,notes:row.evidence};
      segments.push(span);
    }
    span.through=o.y;span.games+=o.games;
    for(const name of o.names)span.names.add(name);
  }
  for(const o of list){
    const p=option(o,true), prior=o.matched??o.ref;
    seasons.push({facility:b,id:o.id,year:o.y,name:[...o.names].join(' | '),games:o.games,completed:o.completed,playoffs:o.post,explicitNeutral:o.neutral,
      approved:!!o.matched,before:state(o,false),basis:o.matched?'period':o.ref?'reference':'none',file:prior?.file,dateLabel:prior?.caption,
      after:state(o,true),proposedFile:p&&!o.matched?p.file:'',proposedCapture:p&&!o.matched?p.captureDate:''});
  }
}
rows.sort((a,b)=>Number(b.noGeneralView)-Number(a.noGeneralView)||Number(!!a.approvedSeasons)-Number(!!b.approvedSeasons)||b.uncoveredSeasons-a.uncoveredSeasons||b.uncoveredGames-a.uncoveredGames||a.facility.localeCompare(b.facility));
csv('gaps',rows);
assert.equal(sum(segments,s=>s.games),17594);
assert.equal(sum(segments,s=>s.through-s.from+1),obs.length);
csv('period-inventory',segments.map(({identity,...s})=>({...s,names:[...s.names].join(' | ')})));
csv('stadium-seasons',seasons.sort((a,b)=>a.facility.localeCompare(b.facility)||a.year-b.year));
const gains=windows.map(p=>{
  const adds=obs.filter(o=>!o.matched&&inside(p,o.id,o.y));
  assert(adds.length);
  return {id:p.id,from:p.year,to:p.endYear,capture:p.captureDate,seasons:adds.length,games:sum(adds,o=>o.games)};
});
const covered=(q)=>obs.filter(o=>inside(q,o.id,o.y));
const audit=catalog.map(p=>{
  const candidate=patchByFile.get(p.file);
  const remaining=obs.filter(o=>o.id===p.id&&building(p.id,p.year)===o.building&&!o.matched);
  const held=proposals.find(q=>q.file===p.file&&q.status!=='proposal-only');
  const restriction=held?'Hold extension for rights or dating':p.gameId?'Exact event only':p.kind?'Separate illustration':candidate?'Review bounded supplement':
    !remaining.length?'No open stadium-season in this building':p.secondary?'Secondary enlargement only':
    /postcard|issue|guide|c\. | or /i.test(p.caption)?'Issue date or estimate cannot extend the period':
    /baseball|soccer|college|rally|olympic|world series|family day|world cup|practice|army|navy|super bowl/i.test(p.caption)?'Event setup requires independent structural comparison':
    /exterior|gate|entrance|street|atrium|road|facade|colonnade/i.test(p.caption)?'Need independent facade, gate and signage dates':
    /aerial|overhead|skyline|campus/i.test(p.caption)?'Need dated roof, tier and site comparison':'No substantiated wider window in reviewed evidence';
  const record=metadata.get(p.file)??p;
  return {id:p.id,file:p.file,caption:p.caption,approvedFrom:p.year,approvedTo:p.endYear??p.year,
    gameId:p.gameId,kind:p.kind??(p.gameId?'event photo':'general'),outcome:restriction,
    widerWindow:candidate?candidate.year+'–'+candidate.endYear:'',delivery:probes[p.file].result,
    source:p.sourcePage??'https://commons.wikimedia.org/wiki/File:'+p.file.split('/').at(-1),credit:p.credit,
    byline:p.byline,rights:record.rights,license:p.license?.join(' | '),constraints:record.restrictions,
    deliveryUrl:probes[p.file].url,periodNote:record.periodNote};
});
csv('photo-audit',audit);
const artifacts=[];
for(const [scope,records] of [['active links',read('data/history/period-media')],['Batch 12 pending',read('docs/batch-12/poster-links')]]){
  for(const r of records.filter(v=>/^(Program|Poster) ·/.test(v.label))){
    artifacts.push({scope,kind:r.label.split(' · ')[0],id:r.id,label:r.label,gameId:r.gameId,
      period:r.period,credit:r.credit,rights:r.rights,source:r.source});
  }
}
assert.equal(artifacts.length,93);
csv('programs-and-posters',artifacts);
const leads=load('delivery-leads').leads;
for(const lead of leads){
  assert(!available(lead)&&lead.status===200&&lead.decoded.every(v=>v>0));
  assert(lead.url.includes('/thumb/'+lead.file+'/'));
  assert.equal(lead.scheduledGames,sum(obs.filter(o=>(o.matched??o.ref)?.file===lead.file),o=>o.games));
}
const summary={archiveIds,ids:observedIds.size,unknownGames:missing.length,historical,
  mobileFiles:{total:catalog.length,general:catalog.filter(general).length,generalFailures:catalog.filter(p=>general(p)&&!available(p)).length,
    otherFailures:catalog.filter(p=>!general(p)&&!available(p)).length},gains,
  conditionalStateFair:{seasons:covered(fair).length,games:sum(covered(fair),o=>o.games)},
  scope:{}};
for(const [name,subset] of Object.entries({archive:obs.filter(o=>o.y<=2022),modern:obs.filter(o=>o.y>2022),league:obs})){
  const before=groupCounts(subset,false),after=groupCounts(subset,true);
  summary.scope[name]={before,after,includingHolds:groupCounts(subset,"conditional")};
  for(const s of [before,after])for(const metric of ['games','seasons','completed']){
    assert.equal(sum(Object.values(s.delivery),d=>d[metric]),s.all[metric]);
  }
  if(name==='league')for(const metric of ['games','seasons'])assert.equal(after.eligible[metric]-before.eligible[metric],sum(gains,g=>g[metric]));
}
output('coverage.json',JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify(summary.scope.league),historical);
