// node scripts/import-results.mjs path/to/nfl-elo-game/data/nfl_games.csv
import {readFileSync,writeFileSync} from 'node:fs'
import {season} from './history.mjs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const codes={
 AKR:'akron',BCL:'colts50',BFF:'buffalo',BKN:'brooklyn',BRL:'lions',BYK:'boston',
 CBD:'canton',CCL:'celts',CHT:'tigers',CIB:'cle23',CLI:'cle31',COL:'columbus',
 CRP:'joint44',CTI:'cle20',DAY:'dayton',DHR:'heralds',DPN:'panthers',DTI:'det21',
 DTX:'texans',DUL:'duluth',DWL:'wolverines',ECG:'evansville',FYJ:'frankford',
 GUN:'gunners',HAM:'hammond',HRT:'hartford',KCB:'kc24',KEN:'kenosha',LAB:'bucs',
 LOU:'louisville',MIL:'milwaukee',MNN:'minn',MUN:'muncie',NG1:'ny21',NYA:'yankees',
 NYY:'bulldogs',OAK:'LV',OOR:'oorang',PRV:'providence',PTB:'pottsville',RAC:'racine',
 RCH:'roch',RED:'reds',RII:'rock',SEN:'senators',SIS:'staten',SLA:'stars',
 STG:'joint43',TOL:'toledo',TON:'tonawanda',TOR:'orange',WSH:'WAS'
}
const raw=readFileSync(process.argv[2])
assert.equal(createHash('sha256').update(raw).digest('hex'),
 'af16cf3c5848393057fad07feea278f0a85ab7b57ddbfe42ed96b5c80e7d519d',
 'Source changed. Review league boundaries before importing.')
const lines=raw.toString().trim().split(/\r?\n/)
assert(lines.shift().startsWith('date,season,neutral,playoff,team1,team2,'))
const report={}
for(let y=1920;y<=1998;y++){
 const roster=season(y).map(t=>t.id)
 const id=k=>k==='BYK'&&y===1945?'joint45':codes[k]??k
 const games=[]
 let excluded=0
 for(const line of lines){
   const [date,year,neutral,post,a,b,,,,hs,as]=line.split(',')
   if(+year!==y)continue
   const home=id(a),away=id(b)
   if(!roster.includes(home)||!roster.includes(away)){excluded++;continue}
   assert(hs&&as&&['0','1'].includes(post))
   games.push([y,date,post==='1'?'POST':'REG',away,+as,home,+hs,null,Number(neutral)])
 }
 const missing=roster.filter(id=>!games.some(g=>g[3]===id||g[5]===id))
 report[y]={games:games.length,excluded,missing}
 assert.deepEqual(missing,[])
 const exclusions={1920:50,1946:57,1947:57,1948:58,1949:45,1960:57,1961:57,1962:57,
  1963:58,1964:57,1965:57,1966:65,1967:65,1968:73,1969:74}
 assert.equal(excluded,exclusions[y]??0,'Review excluded participants for '+y)
 if(y>=1933)assert.equal(games.at(-1)[2],'POST')
 writeFileSync('data/history/results/'+y+'.json','[\n'+games.map(g=>JSON.stringify(g)).join(',\n')+'\n]\n')
}
writeFileSync('data/history/results/audit.json',JSON.stringify(report,null,2)+'\n')
