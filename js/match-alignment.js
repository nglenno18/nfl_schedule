// Keep alignment visible at first glance. Full names and changes belong to
// the division toggle, separate from the schedule and its rotation details.
import {teamMark} from "./era.js";
import {chip} from "./rotation.js";

export const groupName = code => code.replace(/-([NSEWC])$/, (_,letter) =>
  " "+({N:"North",S:"South",E:"East",W:"West",C:"Central"})[letter]).replace("-"," ");

// Only translate a stable franchise ID to an abbreviation when it fits the
// identity for this season (e.g. never label the Baltimore Colts as IND).
function codeFor({name,id},league){
  const team=league.teamById.get(id);
  if(team && name===team.location+" "+team.name)return id;
  return name.split(/\s+/).map(s=>s[0]).join("").slice(0,3);
}

function alignmentNote(host,group,clubs,year,rosterAt,game){
  const ids=new Set(clubs.map(t=>t.id));
  const line=(heading,teams)=>{
    const entry=document.createElement("div");
    const yearLabel=document.createElement("b");
    yearLabel.textContent=heading+" · ";
    entry.append(yearLabel);
    for(const [i,team] of teams.entries()){
      if(i)entry.append(", ");
      const playing=team.id===game.away||team.id===game.home;
      if(!playing&&(!ids.has(team.id)||!team.division||groupName(team.division)===group)){
        entry.append(team.name);
        continue;
      }
      const mark=document.createElement(playing?"strong":"span");
      mark.className=playing?"playing":"realigned";
      mark.textContent=team.name;
      if(!playing)mark.title="In "+group+" in "+year;
      entry.append(mark);
    }
    host.append(entry);
  };
  line(year+" "+group,clubs);
  if(!rosterAt)return;
  // Compare the same franchises with the nearest different roster. The
  // periods table excludes inactive clubs and supplies names at each date.
  for(const step of [-1,1]){
    for(let y=year+step;y>=1933 && y<=2022;y+=step){
      const roster=rosterAt(y);
      const sameGroup=roster.filter(t=>groupName(t.division)===group);
      if(sameGroup.length===clubs.length && sameGroup.every(t=>ids.has(t.id)))continue;
      const other=roster.filter(t=>ids.has(t.id) && t.division && groupName(t.division)!==group);
      if(sameGroup.length)line(y+" "+group,sameGroup);
      for(const code of new Set(other.map(t=>t.division))){
        line(y+" "+groupName(code),roster.filter(t=>t.division===code));
      }
      break;
    }
  }
}

export function divisionRow(group,clubs,{league,year,game,rosterAt}){
  const row=document.createElement("div");
  row.className="match-division";
  const button=document.createElement("button");
  button.type="button";
  button.setAttribute("aria-label",group+" teams in "+year);
  button.setAttribute("aria-expanded","false");
  const badge=chip({name:group});
  button.className=badge.className;
  button.append(...badge.childNodes);
  const members=document.createElement("div");
  members.className="archive-members";
  members.hidden=true;
  button.onclick=()=>{
    members.hidden=!members.hidden;
    button.setAttribute("aria-expanded",String(!members.hidden));
    if(!members.childElementCount)alignmentNote(members,group,clubs,year,rosterAt,game);
  };
  const strip=document.createElement("span");
  strip.className="division-clubs";
  for(const club of clubs){
    const badge=teamMark(club.id,club.name,league,{year,periodOnly:!!rosterAt});
    if(badge.firstChild?.nodeType===Node.TEXT_NODE && !badge.classList.contains("staley-mark"))
      badge.firstChild.textContent=codeFor(club,league);
    badge.classList.toggle("playing",club.id===game.away || club.id===game.home);
    const label=document.createElement("span");
    label.title=club.name;
    label.setAttribute("role","img");
    label.setAttribute("aria-label",club.name);
    label.append(badge);
    strip.append(label);
  }
  row.append(button,strip,members);
  return row;
}

// Never infer order, a score or even a date for a projected pair.
export function otherMeeting({year,first,date,venue,away,home,awayScore,homeScore}){
  const fixture=document.createElement("div");
  fixture.className="series-other";
  const label=document.createElement("span");
  label.className="series-next";
  const day=new Date(date+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",
    year:date.startsWith(year+"-")?undefined:"numeric",timeZone:"UTC"});
  label.textContent=(first?"Return game":"First game")+" · "+day;
  const site=document.createElement("span");
  site.className="series-site";
  site.textContent=venue??"Venue unknown";
  const score=document.createElement("strong");
  score.textContent=Number.isFinite(awayScore)&&Number.isFinite(homeScore)
    ? away+" "+awayScore+"–"+homeScore+" "+home : away+" vs "+home;
  fixture.append(label,site,score);
  return fixture;
}
