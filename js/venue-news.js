import {sourceLinks} from "./franchise-highlights.js";

const el=(tag,cls,text="")=>Object.assign(document.createElement(tag),{className:cls,textContent:text});

// A club can return to the same ground after a gap. Use the stadium stop's
// year when browsing the timeline, even if the calendar is on another year.
export function venueHeadlines(news,teamId,siteId,year,gameId){
  return (news?.links??[]).filter(({team,site,start,end,id})=>
    team===teamId&&site===siteId&&start<=year&&year<=end&&
    (!gameId||news.stories[id].gameId!==gameId));
}

function article(event,title,sources){
  const row=el("details","activity-item");
  const summary=el("summary","");
  const year=event.date.slice(0,4);
  summary.append(el("time","",year),el("span","",title));
  const copy=el("div","news-text");
  for(const text of [event.text,event.why,event.after,event.detail]){
    if(text)copy.append(el("p","",text));
  }
  if(event.context)copy.append(el("small","",event.context));
  const refs=el("details","");
  sourceLinks(refs,event,sources);
  if(refs.childElementCount){
    refs.prepend(el("summary","","Sources ("+refs.childElementCount+")"));
    copy.append(refs);
  }
  row.append(summary,copy);
  return row;
}

export function addVenueNews(card,news,teamId,siteId,year,gameId){
  if(!teamId||!siteId)return;
  const entries=venueHeadlines(news,teamId,siteId,year,gameId);
  if(!entries.length)return;
  const {start,end}=entries[0];
  const span=start===end?String(start):start+"–"+end;
  const label="News from this era";
  const flag=el("span","newsflag");
  flag.append(el("b","",entries.length));
  flag.title=label+" · "+span+" · "+entries.length+(entries.length===1?" story":" stories");
  flag.setAttribute("role","img");
  flag.setAttribute("aria-label",flag.title);
  card.querySelector(".venue-body").append(flag);

  // Keep the list outside the facts refreshed after the card opens.
  const section=el("section","era-news");
  section.setAttribute("aria-label",label);
  const heading=el("div","activity-title",label);
  heading.append(el("span","",span));
  section.append(heading);
  for(const {id,title} of entries)section.append(article(news.stories[id],title,news.sources));
  card.querySelector(".venue-evidence").after(section);
}
