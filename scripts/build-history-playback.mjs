// Build compact, deterministic per-season venue summaries and a dated facts index.
import {readFileSync,writeFileSync} from 'node:fs';
import {supplement} from "../js/stadium-history.js";
import {venueGroups,buildCatalog,activeAt} from '../js/history-model.js';
const read=f=>JSON.parse(readFileSync('data/'+f));
const sites=read('history/sites.json'),league=read('teams.json'),map=read('us-map.json');
supplement(sites.sites,read("history/venue-facts.json"));
const catalog=buildCatalog(read('history/manifest.json'),read('history/periods.json'),read('history/moves.json'),read('history/links.json'),read('history/alignments.json'),read('history/sources.json'));
const games=read('matchup-history.json').games;
const years={},dated=[];
const name=(year,id)=>activeAt(catalog,year).find(p=>p.id===id)?.name??id;
for(let year=catalog.first;year<2023;year++){
 const rows=year<1999?read('history/results/'+year+'.json'):games.filter(g=>g[0]===year);
 const venues=venueGroups(rows,sites,league,map);
 years[year]={total:rows.length,unknown:rows.length-venues.reduce((n,v)=>n+v.games.length,0),venues:venues.map(v=>({
  id:v.id,name:v.name,city:v.city,point:v.point,source:v.source,teams:v.teams,count:v.games.length,
  // Designated home counts are NOT proof of tenancy, especially neutral games.
  home:[...new Set(v.games.filter(g=>g.neutral===false).map(g=>g.home))],
  neutral:v.games.filter(g=>g.neutral===true).length,
  example:v.games[0].id,firstDate:v.games[0].date
 }))};
 const last=rows.at(-1);
 if(year===1932||year>=1933&&['POST','SB'].includes(last[2])){
  const [,date,,away,as,home,hs]=last;
  dated.push({year,date,id:[date,away,home].join('-'),title:`${name(year,away)} ${as}–${hs} ${name(year,home)}`,description:year===1932?'Title decider (regular-season treatment)':'Final documented NFL postseason game',source:year<1999?'https://github.com/fivethirtyeight/nfl-elo-game/tree/fbec1afa38ece5befe24fb21be8ddba8eb160fe6':'https://github.com/nflverse/nfldata'});
 }
}
const output=JSON.stringify({schema:1,release:catalog.manifest.release,years,dated})+'\n';
const path='data/history/playback-index.json';
if(process.argv.includes('--check')){if(readFileSync(path,'utf8')!==output)throw Error('Playback index is stale');}
else writeFileSync(path,output);
console.log('History playback index verified:',Object.keys(years).length,'seasons;',dated.length,'dated games');
