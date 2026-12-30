// Link only reviewed club/stadium pairs. A title game moved from Fenway
// to the Polo Grounds belongs to both stories, without moving the game.
import {readFileSync,writeFileSync} from "node:fs";
const read=file=>JSON.parse(readFileSync(file,"utf8"));
const packet=read("docs/franchise-stories-01.json");
const {teams}=read("data/history/stadium-history.json");
const {sites}=read("data/history/sites.json");
const placements=[
 ['dayton','triangle-park','triangle','Dayton wins its first league game'],
 ['pottsville','braves-field','bulldogs29','The Maroons move to Boston'],
 ['brooklyn','ebbets-field','sale','Brooklyn takes the Dodgers name'],
 ['WAS','braves-field','braves','The Boston Braves join the NFL'],
 ['WAS','fenway-park','fenway33','Boston moves to Fenway Park'],
 ['brooklyn','ebbets-field','partners','Two former Giants buy the Dodgers'],
 ['WAS','fenway-park','gate36','Boston’s home title game moves to New York'],
 ['WAS','polo-grounds','gate36','New York hosts Boston’s title game'],
 ['WAS','griffith-stadium','capital','Washington moves into Griffith Stadium'],
 ['CHI','wrigley-field','baugh','Baugh leads Washington to its first title'],
 ['brooklyn','ebbets-field','telecast','The NFL’s first televised game'],
 ['brooklyn','ebbets-field','safety','Brooklyn upsets unbeaten Washington'],
 ['WAS','griffith-stadium','rematch','Chicago wins the championship 73–0'],
 ['joint43','shibe-park','steagles','Philadelphia and Pittsburgh form the Steagles'],
 ['joint43','forbes-field','steagles','Philadelphia and Pittsburgh form the Steagles'],
 ['joint44','forbes-field','cardpitt','The Cardinals and Steelers form Card-Pitt'],
 ['joint44','comiskey-park','cardpitt','The Cardinals and Steelers form Card-Pitt'],
 ['brooklyn','ebbets-field','tigers44','The Dodgers become the Tigers'],
 ['joint45','fenway-park','joint','The Yanks split home games between two cities'],
 ['joint45','yankee-stadium','joint','The Yanks split home games between two cities'],
 ['bulldogs','polo-grounds','polo49','The Bulldogs rally as visitors at their home field']
];

// Reader-facing qualifications. Keep research notes and unlicensed assets out.
const notes={
  triangle:'Dayton’s game paired two league members. Rock Island had already played a nonmember. The order of the opening kickoffs is unknown.',
  bulldogs29:'Joe Horrigan is the sole source here for the guarantee and forfeiture date. The fate of other contracts and liabilities remains unclear.',
  sale:'Carroll argues for continuity through the sale. The Hall lists separate clubs. The archive keeps their records separate, and a complete roster transfer is unproven.',
  braves:'The Hall of Fame is the sole source here for Boston’s reported $46,000 loss. The other investors’ motives remain unclear.',
  fenway33:'July 5 marks the announcement. Cheaper rent is a later theory. The museum headline says 21–10, but the quarter scores and league results give 21–20.',
  partners:'The Albany report estimated about $50,000. Grosshandler gives $25,000. Neither published a signed agreement. August dates the announcement. The closing date is unknown.',
  gate36:'The game took place December 13. Carr gave his explanation six days earlier. The Globe attributed the weak turnout to pricing and competition.',
  capital:'The club announced the move in December 1936. League approval followed in February and the home opener came in September.',
  baugh:'The 1937 draft took place on December 12, 1936, the day before Boston lost the championship.',
  telecast:'Audience and attendance estimates vary. No surviving broadcast footage has been established.',
  rematch:'The Bears later recalled the clipping and the football. The evidence cannot explain the margin of victory.',
  cardpitt:'The league lists April 21. Horrigan gives April 22. The league dates the end to December 3, while Dvorchak describes a December 4 split.',
  tigers44:'May 10 marks the announcement. The report explains the confusion with baseball but leaves the choice of Tigers unexplained.',
  joint:'Despite the Hall’s wording, the schedule shows no home game in Brooklyn.',
  polo49:'The territorial payment covered rights. No rent amount is established.'
};


const stories={},sources={};
const links=placements.map(([team,site,id,title])=>{
  const {date,gameId,text,why,after,detail,sources:refs}=packet.events.find(e=>e.id===id);
  const year=Number(date.slice(0,4));
  const rows=teams[team].filter(([a,b,name])=>sites[name].id===site&&a<=year&&year<=b);
  if(rows.length!==1)throw Error("Check stadium era for "+team+" / "+site+" / "+id);
  const [[start,end]]=rows;
  stories[id]={date,gameId,text,why,after,detail,context:notes[id],sources:refs};
  for(const key of refs){
    const {credit,url}=packet.sources[key];
    sources[key]={credit,url};
  }
  return {team,site,start,end,id,title};
}).sort((a,b)=>stories[a.id].date.localeCompare(stories[b.id].date));
const output=JSON.stringify({links,stories,sources},null,2)+"\n";
const file="data/history/venue-news.json";
if(process.argv.includes("--check")){
  if(readFileSync(file,"utf8")!==output)throw Error("Refresh venue news with node scripts/build-venue-news.mjs");
}else writeFileSync(file,output);
console.log(Object.keys(stories).length,"stories across",links.length,"reviewed venue links");
