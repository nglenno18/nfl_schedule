// Source pages only. Never treat a logo as a helmet, a program as venue
// evidence or a stadium photograph as an image of the game.
const sources=new Set(["commons.wikimedia.org","www.profootballhof.com",
  "www.chicagobears.com","www.packers.com","www.sportslogos.net","www.opensfhistory.org",
  "www.digitalcommonwealth.org","www.detroithistorical.org","www.philageohistory.org",
  "www.philadelphiaeagles.com","digitalcommons.usf.edu"]);

function sourcePage(url){
  try{
    const u=new URL(url);
    return u.protocol==="https:" && !u.username && !u.password && sources.has(u.host);
  }catch{return false;}
}

export function selectMedia(rows,{year,game,teamId,siteId}){
  if(!Array.isArray(rows)||!Number.isInteger(year))return [];
  const teams=game?[game.away,game.home]:[teamId];
  // A stadium filter is never a fallback for an unknown game site.
  const facility=game?game.site?.id:siteId;
  const games=[],venues=[],clubs=[];
  for(const row of rows){
    if(!row||!(row.start<=year&&year<row.end))continue;
    if(row.gameId){
      if(row.gameId===game?.id)games.push(row);
    }else if(row.siteId){
      if(row.siteId===facility)venues.push(row);
    }else if(row.teamId&&teams.includes(row.teamId))clubs.push(row);
  }
  return [...games,...venues,...clubs].filter(r=>sourcePage(r.source));
}

// Game cards already use <details>. Avoid another summary inside a game
// and create the credited links only if someone opens this disclosure.
export function periodMedia(parent,rows,scope){
  const items=selectMedia(rows,scope);
  if(!items.length)return;
  const toggle=document.createElement("button");
  toggle.type="button";
  toggle.className="pchip archive-media-toggle";
  toggle.textContent="Archive links ("+items.length+")";
  toggle.setAttribute("aria-expanded","false");
  const panel=document.createElement("div");
  panel.className="archive-media-links";
  panel.hidden=true;
  toggle.onclick=()=>{
    panel.hidden=!panel.hidden;
    toggle.setAttribute("aria-expanded",String(!panel.hidden));
    if(panel.hidden||panel.children.length)return;
    for(const item of items){
      const a=document.createElement("a");
      a.href=item.source;
      a.target="_blank";
      a.rel="noopener noreferrer";
      a.className="franchise-source";
      a.textContent=item.label+" · "+item.period+" ↗";
      const credit=document.createElement("small");
      credit.className="franchise-source";
      credit.textContent=item.credit;
      panel.append(a,credit);
    }
  };
  parent.append(toggle,panel);
}
