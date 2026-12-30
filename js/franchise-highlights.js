// These event descriptions refer to the historical model; branches are not
// franchise continuity or transfers of wins, records, or championships.
import {teamMark,markEvents} from "./era.js";
const node=(tag,text="",cls="")=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
const factbook="https://static.www.nfl.com/image/upload/league/apps/league-site/media-guides/2022/2022_NFL_Record_and_Fact_Book.pdf";
const types={
  combined:["Temporary combination","Teams fielded a shared club during wartime; their independent identities and records remain distinct."],
  operations:["Operations transfer","Baltimore began a separate franchise; Cleveland retained its identity and historical records."],
  "possible-continuity":["Disputed continuity","Sources disagree about whether the clubs were the same franchise."],
  purchase:["Franchise purchase","A documented purchase links distinct historical clubs; the records remain separate."],
  transfer:["Transfer","A documented transfer connects separately recorded clubs."],
  assets:["Asset transfer","Assets were transferred; this is not the same as franchise continuity."],
  "successive-owner":["Shared owner","The same owner held these franchises successively; the clubs remain distinct."]
};
export function absenceReason(id,year,rows,links,evidence){
  const first=rows[0].start,last=rows.at(-1).end-1;
  if(year<first){
    const grant=evidence?.events.find(e=>e.type==="franchise"&&e.participants.includes(id)&&Number(e.date.slice(0,4))<=year);
    if(grant)return {title:"NFL debut in "+first,text:grant.text,sources:grant.sources};
    return {title:"Not yet in the league",text:"Joined the league in "+first+".",sources:rows[0].sources};
  }
  const gap=evidence?.absences.find(g=>g.id===id&&g.start<=year&&year<g.end);
  if(gap)return gap;
  const exit=evidence?.departures.find(d=>d.id===id&&d.start<=year);
  if(exit&&year>last)return exit;
  const combined=links.find(l=>l.type==="combined"&&l.from===id&&l.year===year);
  if(combined)return {title:"Temporary wartime combination",text:"The franchise did not field an independent team in "+year+". Its games belong to the combined club.",sources:combined.sources,related:combined.to};
  if(id==="canton"&&year===1924)return {title:"Franchise held inactive",text:"Canton's franchise was purchased by the Cleveland club's owner and kept inactive for 1924. Canton returned as a separate club in 1925.",urls:["https://www.profootballhof.com/news/from-the-vault-canton-bulldogs"],related:"cle23"};
  if(id==="frankford"&&year>1931)return {title:"Franchise folded",text:"Frankford ceased league operations during the 1931 season. The archive does not establish a more specific cause.",urls:["https://www.profootballhof.com/news/1876"]};
  if(id==="LAR"&&year===1943)return {title:"Wartime suspension",text:"The Cleveland Rams suspended operations for the 1943 season during World War II and returned in 1944.",urls:[factbook]};
  if(id==="CLE"&&year>=1996&&year<=1998)return {title:"1996–98 league hiatus",text:"Cleveland retained the Browns identity and records while football operations moved to Baltimore. The Browns returned in 1999.",sources:["cle"],related:"BAL"};
  if(year>last)return {title:"No longer listed as an active league team",text:"Last documented independent league season: "+last+". The reason for its departure is not established here.",sources:rows.at(-1).sources};
  return {title:"Inactive · reason not established",text:"No independent league season is recorded for "+year+". The archive does not establish why."};
}
export function sourceLinks(root,event,sources){
  for(const key of event.sources??[]){
    const s=sources[key]; if(!s||!s.url?.startsWith("https://")||s.url.includes("{"))continue;
    root.append(Object.assign(node("a",s.credit,"franchise-source"),{href:s.url,target:"_blank",rel:"noopener noreferrer"}));
  }
  for(const url of event.urls??[])root.append(Object.assign(node("a",url===factbook?"NFL Record and Fact Book":"Historical source","franchise-source"),{href:url,target:"_blank",rel:"noopener noreferrer"}));
}

// Do not infer a story from a shared team, year, venue or related game.
export function gameStories(...collections){
  const stories=new Map();
  for(const collection of collections){
    for(const event of collection?.events??[]){
      if(event.gameId)stories.set(event.gameId,{event,sources:collection.sources});
    }
  }
  return stories;
}

export function gameStory({event,sources},venue){
  const story=node("details","","game-story");
  const heading=node("summary");
  heading.append(node("span","Game story"),node("b",event.title));
  story.append(heading);
  // The live scoreboard already supplies the matchup and scores on debut cards.
  const lead=event.type==="first-league-game"?event.text.replace(/^.*? · \d+–\d+\. /,""):event.text;
  const copy=node("div","","game-story-copy");
  copy.append(node("p",lead));
  for(const text of [event.why,event.after,event.detail])if(text)copy.append(node("p",text));
  const refs=node("details","","game-story-sources");
  sourceLinks(refs,event,sources);
  if(refs.childElementCount){
    refs.prepend(node("summary","Story sources ("+refs.childElementCount+")"));
    copy.append(refs);
  }
  story.append(copy,venue);
  story.open=true;
  venue.querySelector(".venue-more").open=true;
  return story;
}
// Merge dated evidence into existing links. A season with two linked clubs
// keeps both branches on one card. Separations remain distinct events.
const chronological=(a,b)=>a.year-b.year||(a.date??String(a.year)).localeCompare(b.date??String(b.year));
export function franchiseEvents(id,links,evidence){
  const events=[];
  const replaces={combination:"combined",operations:"operations",purchase:"purchase",assets:"assets",transfer:"transfer"};
  for(const e of evidence?.events??[]){
    if(!e.participants.includes(id))continue;
    const year=Number(e.date.slice(0,4));
    const related=e.participants.length<=3&&!["merger-announcement","league-entry"].includes(e.type)?
      e.participants.filter(other=>other!==id):[];
    events.push({...e,year,related});
  }
  for(const link of links){
    if(link.from!==id&&link.to!==id)continue;
    const other=link.from===id?link.to:link.from;
    if(events.some(e=>e.year===link.year&&replaces[e.type]===link.type&&e.related.includes(other)))continue;
    if(link.type==="combined"){
      const existing=events.find(e=>e.type==="combination"&&e.year===link.year);
      if(existing){
        if(!existing.related.includes(other))existing.related.push(other);
        existing.sources=[...new Set([...existing.sources,...link.sources])];
        continue;
      }
    }
    const [title,text]=types[link.type]??["Related franchise","Documented relationship between separately recorded clubs."];
    events.push({year:link.year,type:link.type==="combined"?"combination":link.type,title,text:link.reason??text,related:[other],sources:link.sources});
  }
  for(const item of evidence?.absences??[]){
    if(item.id!==id)continue;
    if(events.some(e=>e.year===item.start&&(e.related.includes(item.related)||e.type==="suspension")))continue;
    events.push({...item,year:item.start,related:item.related?[item.related]:[]});
  }
  // A team's first absent season may follow its final transaction. Link to
  // that exact event while keeping the season boundary for absenceReason.
  for(const item of evidence?.departures??[]){
    if(item.id!==id)continue;
    const date=item.eventDate??String(item.start);
    if(item.eventType&&events.some(e=>e.date===date&&e.type===item.eventType))continue;
    events.push({...item,date,year:Number(date.slice(0,4)),related:[]});
  }
  return events.sort(chronological);
}

export function franchiseHighlights(root,{id,rows,year,links,sources,league,name,navigate,track,ownership,evidence}){
  const card=node("article","","franchise-event-card");
  card.hidden=true;
  card.setAttribute("aria-live","polite");
  let active;
  const button=(label,fn)=>Object.assign(node("button",label,"pchip"),{type:"button",onclick:fn});
  function show(b,event){
    if(active===b&&!card.hidden){card.hidden=true;b.setAttribute("aria-expanded","false");return;}
    active?.setAttribute("aria-expanded","false");
    active=b;b.setAttribute("aria-expanded","true");card.hidden=false;
    card.replaceChildren(node("small",event.date??String(event.year),"muted"),node("strong",event.title),node("p",event.text));
    // A pre-entry event may predate the first NFL market or visual identity.
    if(event.year>=rows[0].start)card.prepend(teamMark(id,event.period?[event.period.market,event.period.nickname].filter(Boolean).join(" "):name(id,event.year),league,{year:event.year,periodOnly:true}));
    for(const related of event.related??[]){
      const branch=node("div","","franchise-branch");
      branch.append(teamMark(related,name(related,event.year),league,{year:event.year,periodOnly:true}),button("Explore "+name(related,event.year),()=>navigate(related)));
      card.append(branch);
    }
    const next=events.find(e=>chronological(e,event)>0);
    if(next){
      const jump=button("Next event · "+next.year+" · "+next.title+" →",()=>{
        const target=eventButtons.get(next);
        target.click();
        target.focus({preventScroll:true});
      });
      jump.className="story-next";
      card.append(jump);
    }
    const references=node("details","","story-sources");
    sourceLinks(references,event,sources);
    if(event.ownershipRecord)sourceLinks(references,event.ownershipRecord,ownership.sources);
    if(references.childElementCount){
      references.prepend(node("summary","Sources ("+references.childElementCount+")"));
      card.append(references);
    }
    const close=button("×",()=>{show(b,event);b.focus({preventScroll:true});});
    close.className="story-close";
    close.setAttribute("aria-label","Close franchise story");
    card.append(close);
  }
  if(track){
    const buttons=[...track.querySelectorAll("button")];
    for(const [i,b] of buttons.entries()){
      const p=b.period,prev=buttons[i-1]?.period;
      const title=[p.market,p.nickname].filter(Boolean).join(" ");
      const text=!prev?"First documented identity in this timeline.":prev.end<p.start?
        "Returned to independent league play in "+p.start+" as "+title+". See the documented inactivity and relationship evidence.":
        "The franchise changed its "+(prev.market!==p.market?"market or location":"name")+" to "+title+" in "+p.start+". Records remain with the same franchise.";
      b.onclick=()=>show(b,{year:p.start,title,text,sources:p.sources,period:p});
    }
  }
  const events=timelineEvents(id,links,evidence,ownership);
  const eventButtons=new Map();
  if(events.length){
    const line=node("div","","franchise-highlights");
    for(const e of events.sort(chronological)){
      const b=button("",()=>show(b,e));
      eventButtons.set(e,b);
      b.className="franchise-dot";
      b.append(node("b",String(e.year)),node("span",e.title));
      if(e.category){
        b.dataset.kind=e.category;
        b.setAttribute("aria-label",(e.category==="ownership"?"Ownership":"Team mark")+" · "+e.year+" · "+e.title);
        if(e.category==="logo")b.prepend(teamMark(id,e.identity,league,{year:e.year,periodOnly:true}));
      }
      b.setAttribute("aria-expanded","false");
      if(e.year===year)b.setAttribute("aria-current","date");
      line.append(b);
    }
    root.append(node("strong","Franchise highlights"),line);
  }
  if(track||events.length)root.append(card);
}

export function timelineEvents(id,links,evidence,ownership){
  const events=franchiseEvents(id,links,evidence);
  if(id==="GB")events.push({year:1921,date:"1921-08-27",title:"Joined the APFA",text:"The Packers joined the American Professional Football Association on August 27, 1921.",sources:["hall"]},
    {year:1929,title:"Three consecutive titles",text:"Green Bay won league championships by standings in 1929, 1930 and 1931.",urls:["https://www.packers.com/history/championship-seasons"]},
    {year:1967,title:"Three consecutive titles again",text:"The Packers won the 1965, 1966 and 1967 NFL championships.",urls:["https://www.packers.com/history/championship-seasons"]});
  if(id==="canton"&&!events.some(e=>e.year===1924))events.push({year:1924,title:"Inactive after purchase",text:"The Cleveland owner acquired Canton and kept the franchise inactive for the 1924 season. The clubs retain separate records.",related:["cle23"],urls:["https://www.profootballhof.com/news/from-the-vault-canton-bulldogs"]});
  if(id==="LAR"&&!events.some(e=>e.type==="suspension"))events.push({year:1943,title:"Wartime suspension",text:"Cleveland suspended operations for one season and returned in 1944.",urls:[factbook]});
  if(id==="CLE"&&!events.some(e=>e.type==="return"))events.push({year:1999,title:"Returned to the NFL",text:"The Browns resumed league play after the 1996–98 hiatus.",sources:["cle","hall"]});
  // Keep the detailed franchise entry and its branch links for shared transactions.
  const shared={"gb-organize":"ownership","gb-reorganization":"ownership",
    "reds-default":"purchase","modell-transfer":"operations",
    "staley-transfer":"relocation","det-move":"relocation"};
  for(const e of events){
    if(["ownership","shared-owner","transfer","purchase"].includes(e.type))e.category="ownership";
  }
  for(const record of ownership?.events??[]){
    if(!record.franchises.includes(id)||record.type==="merger")continue;
    if(record.type==="relocation"&&!shared[record.id])continue;
    const year=Number(record.date.slice(0,4));
    const existing=shared[record.id]&&events.find(e=>e.type===shared[record.id]&&e.year===year);
    if(existing){
      existing.category="ownership";
      existing.ownershipRecord=record;
      if(record.type==="relocation"){
        existing.title=record.title;
        existing.text=record.note;
      }
      continue;
    }
    events.push({year,date:record.date,category:"ownership",ownershipRecord:record,
      title:(record.status==="disputed"?"Disputed · ":"")+record.title,
      text:record.note});
  }
  events.push(...markEvents(id));
  return events;
}
