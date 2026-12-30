import {superBowlMark} from "./super-bowl-marks.js";

const clubs = g => [g.away,g.home];
const winner = g => g.as>g.hs ? g.away : g.home;

// Build paths backwards from the finalists. The next opponent is recorded,
// not implied by a fixed seed position. This also handles reseeding and byes.
export function playoffPaths({year,rounds,group,qualifiers=[],byes}) {
  const final = rounds.at(-1).games[0];
  const sides = year>=1970 ? ["AFC","NFC"] : clubs(final).map(group).sort();
  const stages = rounds.slice(0,-1).map(({label,games})=>({
    label, nodes:games.map(game=>({game,id:winner(game)}))
  }));
  if (qualifiers.length) stages.unshift({label:"Qualification",nodes:qualifiers});
  if (year>=1978 && stages.length>=2) {
    const opening = new Set(rounds[0].games.flatMap(clubs));
    for (const id of byes??rounds[1].games.flatMap(clubs)) {
      if (!opening.has(id)) stages[0].nodes.push({id,bye:true});
    }
  }
  function wing(label) {
    let next=final?[final]:[];
    const path=[];
    for (let i=stages.length-1;i>=0;i--) {
      const stage=stages[i];
      const nodes=stage.nodes.filter(n=>group(n.id)===label);
      if (!nodes.length) continue;
      for (const node of nodes) node.target=next.find(g=>clubs(g).includes(node.id));
      nodes.sort((a,b)=>next.indexOf(a.target)-next.indexOf(b.target));
      path.unshift({label:stage.label,nodes});
      next=nodes.map(n=>n.game);
    }
    return {label,rounds:path};
  }
  return {final,wings:stages.length?sides.map(wing):[]};
}

export function playoffCode(id,year) {
  return ({
    LAC:year<2017?"SD":"LAC", LAR:year>=1995&&year<=2015?"STL":"LAR",
    LV:year<1982?"OAK":year<1995?"LA":year<2020?"OAK":"LV",
    TEN:year<1997?"HOU":"TEN", IND:year<1984?"BAL":"IND",
    ARI:year<1960?"CHC":year<1988?"STL":year<1994?"PHX":"ARI"
  })[id]??id;
}

function el(tag,cls,...children) {
  const node=document.createElement(tag);
  node.className=cls;
  node.append(...children);
  return node;
}

// Four equally spaced slots narrow to two and then one. Drawing relative
// to the row means a resize or expansion needs no observer or measurements.
function connectors(nodes,lower) {
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("aria-hidden","true");
  svg.setAttribute("viewBox","0 0 100 24");
  svg.setAttribute("preserveAspectRatio","none");
  const targets=[...new Set(nodes.map(n=>n.target).filter(Boolean))];
  for (const [i,{id,target}] of nodes.entries()) {
    if (!target) continue; // Still waiting for a recorded matchup.
    const x=100*(i+.5)/nodes.length;
    const dest=100*(targets.indexOf(target)+.5)/targets.length;
    const path=document.createElementNS(svg.namespaceURI,"path");
    path.setAttribute("d","M"+x+" "+(lower?24:0)+"V12H"+dest+"V"+(lower?0:24));
    path.dataset.club=id;
    path.dataset.target=clubs(target).join(",");
    svg.append(path);
  }
  return svg;
}

export function playoffTree(options) {
  const {year,rounds,mark,name,gameButton,seed}=options;
  const {final,wings}=playoffPaths(options);
  const tree=el("div","playoff-tree");
  tree.dataset.season=year;
  const description=id=>seed?.(id) ? "No. "+seed(id)+" "+name(id) : name(id);
  function team(id,advanced,score) {
    const row=el("span","playoff-team"+(advanced?" advanced":""));
    row.dataset.team=id;
    if (seed?.(id)) row.append(el("small","playoff-seed",String(seed(id))));
    const code=el("span","playoff-code",playoffCode(id,year));
    code.setAttribute("aria-hidden","true");
    row.append(mark(id),el("span","playoff-club",name(id)),code);
    if (score!=null) row.append(el("b","",String(score)));
    return row;
  }
  function match(game,label) {
    const btn=gameButton(game);
    btn.classList.add("era-match");
    btn.dataset.teams=clubs(game).join(",");
    btn.dataset.winner=winner(game);
    const date=game.date?new Date(game.date+"T12:00:00Z").toLocaleDateString("en-US",
      {month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}):"";
    const extra=game.result?.overtime?"OT":"";
    if (date||extra) {
      const time=el("time","",[date,extra].filter(Boolean).join(" · "));
      if(game.date)time.dateTime=game.date;
      btn.append(time);
    }
    const scoreline=description(game.away)+" "+game.as+", "+description(game.home)+" "+game.hs;
    const winnerText=name(winner(game))+(game===final?" won the championship":" advanced");
    const text=[label,date,scoreline,extra,winnerText,game.site?.name??game.venue?.name].filter(Boolean).join(" · ");
    btn.setAttribute("aria-label",text);
    btn.title=text;
    btn.append(team(game.away,game.as>game.hs,game.as),team(game.home,game.hs>game.as,game.hs));
    return btn;
  }
  function slot(node,label) {
    if (node.game) return match(node.game,label);
    if (node.qualifier) return node.qualifier;
    const bye=el("div","era-bye",team(node.id,false),el("span","","Bye"));
    bye.dataset.winner=node.id;
    bye.setAttribute("role","group");
    bye.setAttribute("aria-label",description(node.id)+" · First-round bye");
    return bye;
  }
  function path({label,rounds},lower) {
    const wing=el("div","playoff-wing");
    wing.setAttribute("role","group");
    wing.setAttribute("aria-label",label);
    const body=el("div","playoff-rounds");
    const tag=el("strong","wing-name",label);
    for (const [i,round] of rounds.entries()) {
      const heading=({"Conference championships":"Conference championship",
        "Division / conference tiebreak":"Tiebreak"})[round.label]??round.label;
      const section=el("section",round.label==="Qualification"?"era-qualification":"");
      const nodes=el("div","playoff-slots");
      nodes.style.setProperty("--slots",round.nodes.length);
      for (const node of round.nodes) nodes.append(el("div","playoff-slot",slot(node,heading)));
      const caption=el("h4","",el("span","",heading));
      if (!i) caption.prepend(tag);
      const lines=connectors(round.nodes,lower);
      if (lower) {
        section.append(lines,nodes,caption);
        body.prepend(section);
      } else {
        section.append(caption,nodes,lines);
        body.append(section);
      }
    }
    wing.append(body);
    return wing;
  }
  const title=el("div","title-game");
  if (wings.length) tree.append(path(wings[0],false),title,path(wings[1],true));
  else tree.append(title);
  const label=rounds.at(-1).label;
  const emblem=year>=1970 && superBowlMark(year);
  const heading=el("h4","",label);
  if (emblem?.childElementCount) {
    heading.className=emblem.className;
    heading.replaceChildren(...emblem.childNodes);
  }
  title.append(heading,final ? match(final,label) : el("p","playoff-pending","Matchup pending"));
  return tree;
}
