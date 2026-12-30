// Export only the reviewed, same-day stories. Related games, editorial notes,
// research assets and franchise branches stay out of the game card.
import {readFileSync,writeFileSync} from "node:fs";
const packet=JSON.parse(readFileSync("docs/franchise-stories-01.json","utf8"));
const events=packet.events.filter(e=>e.gameId).map(({gameId,date,title,text,why,after,detail,sources})=>
  ({gameId,date,title,text,why,after,detail,sources}));
const sources={};
for(const key of new Set(events.flatMap(e=>e.sources))){
  const {credit,url}=packet.sources[key];
  sources[key]={credit,url};
}
const output=JSON.stringify({events,sources},null,2)+"\n";
const file="data/history/game-stories.json";
if(process.argv.includes("--check")){
  if(readFileSync(file,"utf8")!==output)throw Error("Run node scripts/build-game-stories.mjs to refresh game stories");
}else writeFileSync(file,output);
console.log(events.length,"dated stories and",Object.keys(sources).length,"references");
