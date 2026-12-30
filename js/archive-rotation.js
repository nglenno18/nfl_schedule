// The schedule establishes meetings. Only the reviewed era register can
// establish an opponent-selection rule (docs/why-checkpoint.md).
import {meetings} from "./results.js";
import {divisionRow, groupName, otherMeeting} from "./match-alignment.js";

const cohort = (games,game) => meetings(games,game.away,game.home)
  .slice().sort((a,b)=>a.date.localeCompare(b.date));
// Short labels on the return score should preserve multiword names.
const shortName = name => name==="Washington Football Team" ? "Washington"
  : name.match(/(?:Crimson Giants|(?:Red|Yellow) Jackets|Steam Roller|\S+)$/)?.[0] ?? name;
const seasonSource = year => new URL(year<1999 ? "../data/history/results/"+year+".json"
  : "../data/matchup-history.json", import.meta.url).href;

// Mirror docs/why-audit.py. Distinguish full 4×4 blocks from the four
// standings slots only when we have the full season, never a filtered list.
function modernSlot(year,games,groups,x,y) {
  const planned = games.filter(g=>g.round==="REG");
  if (year===2022) planned.push({away:"BUF",home:"CIN"}); // canceled, never a result
  if (planned.length!==(year>=2021 ? 272 : 256)) return null;
  const pairs = new Set();
  for (const {away,home} of planned) {
    const a=groups.get(away), b=groups.get(home);
    if (a===x && b===y) pairs.add(away+"|"+home);
    if (b===x && a===y) pairs.add(home+"|"+away);
  }
  const same=x.slice(0,3)===y.slice(0,3);
  if (pairs.size===16) return same ? "conference_rotation" : "interconference_rotation";
  if (pairs.size===4 && (same || year>=2021)) return same ? "conference_standings" : "interconference_17th";
  return null;
}

export function archiveRotationModel({year,game,teams,games,stage,name},rules) {
  const groups = new Map(teams.map(t=>[t.id,t.division]));
  const x=groups.get(game.away), y=groups.get(game.home);
  const selected = [...new Set([x,y].filter(Boolean))];
  const members = Object.fromEntries(selected.map(code=>[groupName(code),
    teams.filter(t=>t.division===code).map(t=>t.name).sort()]));
  const rows=cohort(games,game);
  const post=game.round!=="REG";
  const result = {
    groups:selected.map(groupName),members,
    rows,series:post?[]:rows.filter(g=>g.round==="REG"), sources:[seasonSource(year)], category:"unclassified",
    text:"The season record confirms this meeting. The specific scheduling rule is unavailable."
  };
  const era = rules?.[post?"postseason":"regular"]?.find(e=>e.start<=year && year<e.end);
  if (!era || !rules.sources || !Array.isArray(rules.exceptions)) return result;
  const exception = rules.exceptions.find(e=>e.season===year && (!e.phase||e.phase===game.round) &&
    (!e.date||e.date===game.date) && (!e.home||e.home===game.home) && (!e.away||e.away===game.away));
  function explain(category,text,keys=era.sources) {
    const urls=keys.filter(key=>key!=="nflCancellation" && (key!=="hall1982" || year===1982) && (key!=="hallStrike" || year===1982))
      .map(key=>rules.sources[key]).filter(url=>url?.startsWith("https://"));
    return {...result,category,text,sources:[...result.sources,...urls]};
  }
  const both = [game.away,game.home];
  const same = x && x===y;
  if (post) {
    const format = year===1982 ? "The strike led to a special tournament with eight teams per conference."
      : year<1967 ? "Group winners contested the NFL title. Tied groups could require an extra game."
      : year<1970 ? "Division winners met for their conference titles. The winners played for the NFL championship."
      : year<1978 ? "Each conference sent three division winners and one wild card."
      : year<1990 ? "Two wild cards played for a place alongside three division winners in each conference."
      : era.reason;
    return explain("postseason",(stage || "Postseason")+" · "+format);
  }
  if (exception && year===1932) return explain("decider",exception.reason,exception.sources);
  if (exception && year===1982) return explain("strike","A strike cut the season to nine games. Only the games played appear here.",exception.sources);
  // The existing strike link in the register points to 1982. Cite the
  // schedule-length record for 1987 instead of misattributing the page.
  if (exception && year===1987) return explain("strike","The 1987 strike shortened the regular season to 15 games.",["hallLengths"]);
  if (year<1933) return explain("unclassified","Clubs arranged their own schedules before divisions existed. The reason for this particular meeting is unknown.");
  if (!x || !y) return result;
  const expansion = year===1960 ? "DAL" : year===1966 ? "ATL" : null;
  if (expansion && both.includes(expansion))
    return explain("expansion","The expansion "+name(expansion)+" faced every other team once in "+year+".");
  if (year===1976 || year===1977) {
    const newcomers=both.filter(id=>id==="SEA" || id==="TB");
    if (newcomers.length) {
      const matchup = newcomers.length===2 ? "Seattle and Tampa Bay met as expansion partners in both 1976 and 1977."
        : "The expansion "+name(newcomers[0])+" faced each established team in its conference once.";
      return explain("expansion",matchup+" The two expansion clubs switched conferences in 1977.");
    }
  }
  if (year===1968 && exception && both.some(id=>["GB","NO","NYG"].includes(id)) && x.split("-")[0]!==y.split("-")[0])
    return explain("alignment","The Giants and Saints traded divisions in 1968. This cross-conference game appears on the schedule, but the exact opponent-selection rule is unverified.",exception.sources);
  // Describe both clubs’ actual regular schedules. Never count a playoff
  // rematch, a disputed designation or a neutral site as a return fixture.
  if (same && year>=1970 && result.series.length===2) {
    const rivals=teams.filter(t=>t.division===x);
    const total=rivals.length-1;
    const schedules=both.map(id=>games.filter(g=>g.round==="REG"&&(g.away===id||g.home===id)));
    const pairs=schedules.flatMap((schedule,i)=>rivals.filter(t=>t.id!==both[i])
      .map(t=>meetings(schedule,both[i],t.id)));
    const paired=pairs.every(pair=>pair.length===2);
    // An alternate site can rule out a home-and-away description without
    // changing the verified meeting count (e.g. Green Bay in Milwaukee).
    const homeAway=paired&&pairs.every(pair=>pair[0].home!==pair[1].home &&
      pair.every(g=>!g.neutral&&!g.venueEvidence?.designationDisputed&&!g.venueEvidence?.alternateHomeSource));
    const seasonLength=year<1978?14:year<2021?16:17;
    if (paired && schedules.every(schedule=>schedule.length===seasonLength)) {
      const keys=year>=1978&&year<1995 ? ["hallLengths"] : era.sources;
      const [away,home]=both.map(id=>shortName(name(id)));
      const clubs=away==="Washington"?"Washington and the "+home:"The "+away+" and "+home;
      return explain("division",clubs+" played all "+total+" "+groupName(x)+" rivals "+(homeAway?"home and away":"twice")+". That accounted for "+(total*2)+" of "+seasonLength+" regular-season games.",keys);
    }
  }
  if (year===1967)
    return explain("alignment",same ? "Six of the 14 games were against division rivals."
      : "The 1967 schedule included four games against the conference’s other division and four across conferences.");
  if (year>=1970 && year<1976)
    return same ? explain("division","Division opponents met twice in the 14-game season.")
      : explain("unclassified","The 14-game schedule included games outside each division. The exact selection rule for this opponent is unverified.");
  if (year>=1995 && year<2002 && same) {
    const count=year>=1999 && x==="AFC-C" ? "ten" : "eight";
    return explain("division","These clubs shared the "+groupName(x)+". Each team played "+count+" games within the division.");
  }
  if (year>=2002) {
    if (same) return explain("division","Division opponents played home and away, accounting for six games per team.");
    const slot=modernSlot(year,games,groups,x,y);
    if (!slot) return result;
    const text={
      conference_rotation:"Same-conference rotation. Each team was scheduled to face all four teams in the other division.",
      interconference_rotation:"Cross-conference rotation. Each team was scheduled to face all four teams in the other division.",
      conference_standings:year===2002 ? "A same-conference standings slot in the realignment season. The prior positions are unverified."
        : "This same-conference pairing was based on the teams’ division finishes the previous season.",
      interconference_17th:"The 17th game matched teams by their previous division finish, outside the full cross-conference rotation."
    }[slot];
    return explain(slot,text,year>=2021 ? ["nfl2021","nflOperations"] : era.sources);
  }
  // Before realignment, contacts between divisions were not proof of a
  // recurring rotation. Show the season's actual coverage for this pairing.
  const opponents = new Set();
  for (const {home,away,round} of games) {
    if (round!=="REG") continue;
    const other=home===game.away ? away : away===game.away ? home : null;
    if (other && groups.get(other)===y) opponents.add(other);
  }
  const total=teams.filter(t=>t.id!==game.away && t.division===y).length;
  const coverage="The "+name(game.away)+" faced "+opponents.size+" of "+total+" "+groupName(y)+(same?" rivals":" teams")+" in "+year+".";
  const context = year===1983 && !same && x.slice(0,3)===y.slice(0,3) && total===5 && members[groupName(x)].length===5 ?
    " First and fourth each faced both first and fourth in other five-team divisions. Second and third each faced both second and third. Fifth place had separate rules. The precise slot here is unverified."
    : year>=1995 && year<1999 ? " Each team faced four nondivision opponents in its conference and four outside it."
    : same ? " The rows show recorded meetings only." : " The exact opponent-selection rule is unverified.";
  const keys=year>=1978 && year<1995 ? ["hallLengths",...(year===1983?["bucs1983"]:[])] : era.sources;
  return explain(same?"division":"unclassified",coverage+context,keys);
}

const el = (tag,cls,...children) => {
  const node=document.createElement(tag);
  node.className=cls;
  node.append(...children);
  return node;
};

let evidence;
function loadRules() {
  return evidence ??= fetch(new URL("../docs/why-eras.json",import.meta.url),{cache:"no-cache"})
    .then(r=>{
      if (!r.ok) throw Error("Scheduling register unavailable");
      return r.json();
    })
    .catch(()=>{evidence=null; return null;});
}

function matchupRow(g,selected,teams) {
  const current=g.id===selected.id;
  const team=id=>teams.find(t=>t.id===id)?.name ?? id;
  const date=new Date(g.date+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",
    year:g.date.startsWith(g.season+"-") ? undefined : "numeric",timeZone:"UTC"});
  const row=el("div","match-row"+(current?" current":""),
    el("span","match-year",String(g.season),el("small","",date)),
    el("span","archive-team",team(g.away)),g.neutral || g.venueEvidence?.designationDisputed ? "vs" : "@",el("span","archive-team",team(g.home)));
  const detail=[g.round==="REG"?"":"Playoffs",g.as+"–"+g.hs,g.site?.name].filter(Boolean);
  row.append(el("small","match-venue",detail.join(" · ")));
  if (current) row.setAttribute("aria-current","true");
  return row;
}

const labels={
  pfraClubs:"Club schedules",hallLengths:"Season lengths",hall1932:"1932 title",hallDivisions:"Division history",
  hall1950:"1950 alignment",hall1967:"1967 alignment",packers1967:"1967 yearbook",hallWildCards:"Playoff history",
  bucsSeries:"Expansion series",bucsExpansion:"Expansion rules",bucs1982:"1982 guide",bucs1983:"1983 guide",
  hall1982:"1982 season",hallStrike:"Strike history",bears1995:"1995 guide",browns1999:"1999 alignment",
  nflFormula:"NFL format",nfl2021:"NFL record book",nflOperations:"NFL scheduling",nflCancellation:"Cancellation",
  hallPlayoffs:"Playoff results",nflAgreement:"League agreement",packers1960:"1960 schedule"
};
function source(label,url) {
  const link=el("a","",label+" ↗");
  return Object.assign(link,{href:url,target:"_blank",rel:"noopener noreferrer"});
}

export function archiveRotation(context) {
  const {year,game,teams,adjacent}=context;
  const explanation=el("p","archive-explanation");
  const rotation=el("section","match-rotation");
  const preview=el("div","why-preview");
  const toggle=el("button","why-h","Why They Play");
  toggle.type="button";
  toggle.setAttribute("aria-label",toggle.textContent);
  toggle.setAttribute("aria-expanded","false");
  rotation.hidden=true;
  toggle.onclick=()=>{
    rotation.hidden=!rotation.hidden;
    toggle.setAttribute("aria-expanded",String(!rotation.hidden));
  };
  const section=el("section","archive-why",toggle,preview,rotation);
  const heading=el("h3","",year+" · Recorded meetings");
  const prior=el("div",""), later=el("div",""), citations=el("div","archive-sources");
  const model=archiveRotationModel(context,null);
  for (const group of model.groups) {
    const clubs=teams.filter(t=>groupName(t.division)===group).sort((a,b)=>a.name.localeCompare(b.name));
    preview.append(divisionRow(group,clubs,context));
  }
  if (!model.groups.length) preview.append(el("small","muted",year<1933 ? "No divisions in "+year : "Alignment unavailable"));
  preview.append(explanation);
  if(model.series.length===2){
    const first=model.series[0].id===game.id;
    const other=model.series[first?1:0];
    const index=first?"Game 1 of 2":"Game 2 of 2";
    toggle.setAttribute("aria-description",index);
    toggle.append(el("span","series-index",index));
    preview.append(otherMeeting({year,first,date:other.date,venue:other.site?.name,
      away:shortName(context.name(other.away)),home:shortName(context.name(other.home)),
      awayScore:other.as,homeScore:other.hs}));
  }
  rotation.append(heading,
    el("div","match-row muted",...["Season","Away","","Home"].map(t=>el("span","",t))),prior,
    ...model.rows.map(g=>matchupRow(g,game,teams)),later);
  if (adjacent) {
    const more=el("button","pchip","Nearby seasons");
    more.type="button";
    more.setAttribute("aria-expanded","false");
    more.onclick=async()=>{
      if (more.dataset.loaded) {
        prior.hidden=later.hidden=!prior.hidden;
        more.setAttribute("aria-expanded",String(!prior.hidden));
        more.textContent=prior.hidden ? "Nearby seasons" : "Hide nearby seasons";
        return;
      }
      more.disabled=true;
      more.textContent="Loading meetings…";
      await Promise.all([year-1,year+1].map(async y=>{
        if (y<1920 || y>2022) return;
        const holder=y<year ? prior : later;
        try {
          const archive=await adjacent(y);
          const games=cohort(archive.games,game);
          if (games.length) holder.append(...games.map(g=>matchupRow(g,game,archive.teams)));
          else holder.append(el("p","muted",y+" · No recorded meeting"));
          if (y<1999 || year<1999) holder.append(el("small","archive-sources",source(y+" schedule",seasonSource(y))));
        } catch {
          holder.append(el("p","muted",y+" · Results unavailable"));
        }
      }));
      more.dataset.loaded="true";
      more.disabled=false;
      more.textContent="Hide nearby seasons";
      more.setAttribute("aria-expanded","true");
    };
    rotation.append(more);
  }
  rotation.append(citations);
  explanation.textContent=model.text;
  citations.append(source("Schedule",model.sources[0]));
  loadRules().then(rules=>{
    if (!rules) return;
    const verified=archiveRotationModel(context,rules);
    explanation.textContent=verified.text;
    for (const url of verified.sources.slice(1)) {
      const key=Object.keys(rules.sources).find(k=>rules.sources[k]===url);
      citations.append(" · ",source(labels[key] ?? "Era source",url));
    }
  });
  return section;
}
