import { rankSearch } from "./rank-search.js";
import { rotationHistory, laterPairings, chip } from "./rotation.js";
import { loadSeasonIndex, loadSeason, MATCHUP_LABELS } from "./data.js";
import { paintTeam, luminance } from "./colors.js";
import { divisionRow, otherMeeting } from "./match-alignment.js";

const rounds = { WC: "Wild Card", DIV: "Divisional round", CON: "Conference championship", SB: "Super Bowl" };
const samePair = (a,b) => (a.home === b.home && a.away === b.away) ||
  (a.home === b.away && a.away === b.home);
const division = (league,side) => league.divisionById.get(league.teamById.get(side)?.division ?? side?.division);

export function reason(g) {
  if (g.round || g.type === "POST") return "Postseason · " + (rounds[g.round] ?? "Playoff game");
  if (g.type === "PRE") return "Preseason";
  return g.explanation || MATCHUP_LABELS[g.matchup] ||
    (g.type==="REG" ? "Regular season · Scheduling reason unavailable" : "Scheduling reason unavailable");
}

export function matchupModel(league, game, seasons) {
  const x = division(league,game.away), y = division(league,game.home);
  if (!x || !y) return null;
  const annual = x === y, cross = x.conference !== y.conference;
  const kind = annual ? "division" : cross ? "interconference_rotation" : "conference_rotation";
  const slot = cross ? "interconference_17th" : "conference_standings";
  // Apply the search only to this preview. The actual game stays unresolved.
  const pending = typeof game.home !== "string" || typeof game.away !== "string";
  const candidates = typeof game.home === "string" ? x.teams : y.teams;
  const picks = game.rotationPicks ?? game.rankNotes?.map(n=>n.opponent) ?? candidates;
  const selected = (pending ? picks.filter(id=>candidates.includes(id)) : [null]).map(id=>{
    const note = game.rankNotes?.find(n=>n.opponent===id);
    const odds = note?.kind==="out" ? "Ruled out" : note?.kind==="locked" ? "Clinched" : note?.estimate;
    return {home:pending && typeof game.home!=="string" ? id : game.home,
      away:pending && typeof game.away!=="string" ? id : game.away, odds};
  });
  const matches = g => selected.some(pair=>samePair(pair,g));
  const guaranteed = [], conditional = [];
  if (!annual) {
    const history = rotationHistory(league,seasons);
    for (const row of laterPairings(history,slot,x,y,0)) {
      const s = seasons.find(s=>s.season===row.year);
      conditional.push({ ...row, projected:s.status==="projected",
        meeting:s.games.find(g=>g.matchup===slot && matches(g)) });
    }
  }
  for (const s of seasons) {
    for (const g of s.games) {
      if (g.matchup === kind && (!g.type || g.type==="REG") && matches(g))
        guaranteed.push({...g,season:s.season,seasonStatus:s.status});
    }
  }
  guaranteed.sort((a,b)=>a.season-b.season || (a.date??"").localeCompare(b.date??""));
  return {x,y,annual,cross,guaranteed,conditional,selected,pending};
}

// A playoff result may have only its season and round. Never invent a kickoff.
function order(g) {
  return g.season * 1000 + (g.round ? 900 + Object.keys(rounds).indexOf(g.round)
    : g.date ? (Date.parse(g.date) - Date.UTC(g.season,0,1))/86400000 : 0);
}

export function archiveGames(data) {
  return data.games.map(([season,date,kind,away,a,home,h,name,ot]) => ({
    season,date,away,home,venue:{name},result:{away:a,home:h,overtime:!!ot},
    ...(kind==="REG" ? {type:"REG"} : {type:"POST",round:kind}),
  }));
}

export async function loadArchive() {
  const res = await fetch(new URL("../data/matchup-history.json",import.meta.url));
  if (!res.ok) throw new Error("Archive unavailable");
  return archiveGames(await res.json());
}

export function priorMeetings(selected,seasons,archive) {
  const games = new Map();
  const cutoff = order(selected);
  function earlier(g) {
    if (g.season===selected.season && !selected.date && selected.week && !selected.round)
      return !g.round && g.week < selected.week;
    return order(g)<cutoff;
  }
  function add(g) {
    if (!samePair(selected,g) || (g.type && !["REG","POST"].includes(g.type)) ||
        !Number.isFinite(g.result?.home) || !Number.isFinite(g.result?.away) ||
        (selected.id && selected.id===g.id) || !earlier(g) ||
        (g.date && Date.parse(g.date)>Date.now())) return;
    const key = g.round ? g.season+"-"+g.round : g.date || g.id;
    if (!games.has(key)) games.set(key,g);
  }
  archive.forEach(add);
  for (const s of seasons) {
    if (s.status==="projected") continue;
    for (const g of s.games) if (samePair(selected,g)) add({...g,season:s.season});
    for (const g of s.playoffs ?? []) add({...g,type:"POST",season:s.season});
  }
  return [...games.values()].sort((a,b)=>order(b)-order(a));
}

function el(tag,cls,...children) {
  const node = document.createElement(tag);
  node.className = cls;
  node.append(...children);
  return node;
}

function badge(league,id) {
  if (typeof id !== "string") return chip(division(league,id));
  const logo = el("img","");
  logo.alt = "";
  logo.loading = "lazy";
  logo.referrerPolicy = "no-referrer";
  logo.onerror = () => logo.remove();
  logo.src = "https://a.espncdn.com/i/teamlogos/nfl/500/" + id.toLowerCase() + ".png";
  const node = el("span","match-team",logo,id);
  paintTeam(node,league.teamById.get(id));
  return node;
}

function venue(league,g) {
  if (g.venue?.name) return g.venue.name;
  if (g.venue || g.round || g.type==="POST") return "Venue unavailable";
  if (g.seasonStatus==="projected") return "Venue TBD";
  return league.teamById.get(g.stadiumKey ?? g.home)?.stadium?.name ?? "Venue unavailable";
}

// Keep the two hosts visually distinct even when their primary colors are alike.
function hostStyles(league, ids) {
  const [first,second] = [...ids].sort();
  if (!second) return new Map();
  const colors = id => league.teamById.get(id).colors;
  // Prefer a primary and a contrasting team accent. Reserve a light
  // outlined marker for the other club if both palettes are dark.
  const [a,c] = colors(first), [b,d] = colors(second);
  const fills = [[a,b],[c,b],[a,d],[c,d]].find(([x,y])=>{
    if (!x || !y) return false;
    const [lo,hi] = [luminance(x),luminance(y)].sort((m,n)=>m-n);
    return lo<=.18 && hi>.18 && (hi+.05)/(lo+.05)>=3;
  }) ?? [a,luminance(a)<=.18 ? "#ffffff" : "#111111"];
  return new Map([first,second].map((id,i)=>[id,fills[i]]));
}

function standingsStats(played,missed,pair) {
  const chances = [...played,...missed];
  const years = chances.map(c=>c.season);
  const split = id => id+" home "+played.filter(c=>c.home===id).length+"/"+chances.filter(c=>c.home===id).length;
  const span = Math.min(...years)===Math.max(...years) ? String(years[0]) : Math.min(...years)+"–"+Math.max(...years);
  return el("div","rotation-stats",
    el("strong","","Matched in "+played.length+" of "+chances.length+" chance"+(chances.length===1?"":"s")+
      (chances.length>1 ? " · "+Math.round(100*played.length/chances.length)+"%" : "")),
    el("small","muted","Division finishes · "+span),
    el("small","",[pair.home,pair.away].filter(id=>chances.some(c=>c.home===id)).map(split).join("  ·  ")));
}

function playoffFacts({home,away},seasons,{pairs,through}) {
  const [start,...games] = pairs[[home,away].sort().join("-")] ?? [];
  if (!start) return document.createDocumentFragment();
  for (const s of seasons) {
    if (s.season!==through+1 || s.status!=="final" || !s.playoffs?.length) continue;
    for (const g of s.playoffs) if (samePair(g,{home,away}) && g.result)
      games.push([s.season,g.date,g.away,g.result.away,g.home,g.result.home]);
    through=s.season;
  }
  const wins = games.filter(([, ,a,x,b,y])=>(x>y?a:b)===home).length;
  const losses = games.length-wins;
  const record = wins===losses ? "Tied "+wins+"–"+losses :
    (wins>losses?home:away)+" leads "+Math.max(wins,losses)+"–"+Math.min(wins,losses);
  const title = games.length+" playoff meeting"+(games.length===1?"":"s")+" in "+(through-start+1)+" seasons";
  const caption = start+"–"+through+(games.length?" · "+record:"");
  if (!games.length) return el("div","playoff-facts",title,el("small","muted",caption));
  const details = el("details","playoff-facts",el("summary","",title,el("small","muted",caption)));
  for (const [year,date,a,x,b,y] of games) {
    const day = date ? new Date(date+"T00:00:00Z").toLocaleDateString("en-US",{timeZone:"UTC",month:"short",day:"numeric",year:"numeric"}) : "";
    const team = (id,n,m) => el(n>m?"strong":"span","",id+" "+n);
    details.append(el("div","playoff-score",el("span","",year+" season",el("small","muted",day)),
      team(a,x,y),"–",team(b,y,x)));
  }
  return details;
}

// Each dot is a year when the two clubs drew different opponents.
// Look up the host’s real game so the dot never implies the pair met.
function otherOpponents(league,missed) {
  const title = el("output","rotation-caption","Different opponents");
  const head = el("div","rotation-dot-head",title);
  const track = el("div","rotation-dot-track");
  const bar = el("div","rotation-missed",head,track);
  const hosts = new Set();
  const fills = hostStyles(league,new Set(missed.map(g=>g.home)));
  function style(node,team) {
    paintTeam(node,team);
    const fill = fills.get(team.id) ?? team.colors[0];
    node.style.setProperty("--dot",fill);
    node.style.setProperty("--ink",luminance(fill)>.18 ? "#000" : "#fff");
    node.classList.toggle("ringed",luminance(fill)>.18);
  }
  for (const {season,home,actual} of missed) {
    const team = league.teamById.get(home);
    if (!hosts.has(home)) {
      const key = el("span","rotation-dot-key",home);
      style(key,team);
      head.append(key);
      hosts.add(home);
    }
    const label = season+" · "+home+" hosted "+actual.away;
    const dot = el("button","rotation-dot",String(season).slice(-2));
    dot.type = "button";
    dot.dataset.year = season;
    dot.title = label;
    dot.setAttribute("aria-label",label);
    dot.setAttribute("aria-pressed","false");
    style(dot,team);
    dot.onclick = () => {
      const active = dot.getAttribute("aria-pressed")==="true";
      for (const item of track.children) item.setAttribute("aria-pressed","false");
      if (!active) dot.setAttribute("aria-pressed","true");
      title.textContent = active ? "Different opponents" : label;
    };
    track.append(dot);
  }
  return track.childElementCount ? bar : document.createDocumentFragment();
}

export function rotation(league,game,seasons,facts) {
  const model = matchupModel(league,game,seasons);
  const box = el("section","match-rotation",el("h3","","Division Rotation"));
  if (!model) {
    box.append("Division data unavailable");
    return box;
  }
  if(game.type==="POST")box.append(el("p","muted","Regular-season rotation only. Playoff matchups depend on postseason results and seeding."));
  const {x,y,annual,cross,guaranteed,conditional,selected,pending} = model;
  const year = n => el("span","match-year",String(n),el("small","",
    n===game.season ? "Selected" : n<game.season ? "Prior" : "Later"));
  const rowClass = n => "match-row" + (n===game.season ? " current" : "");
  const isSelected = g => game.type!=="POST" && g.season===game.season &&
    g.home===game.home && g.away===game.away;
  const scheduled = g => el("div",rowClass(g.season),year(g.season),badge(league,g.away),"@",badge(league,g.home),
    el("small","match-venue",(g.seasonStatus==="projected" ? "Projected · " : "")+venue(league,g)));

  if (game.type!=="POST" && game.type!=="PRE") {
    const label = MATCHUP_LABELS[game.matchup] ?? "Regular season";
    const choices = el("div","match-choices",
      el("small","muted",label+(pending ? " · Conditional" : "")));
    const commonHome = selected.length>1 && selected.every(pair=>pair.home===game.home);
    if (commonHome) choices.append(el("small","match-host",league.teamById.get(game.home).location+" hosts"));
    for (const pair of selected) {
      const host = league.teamById.get(pair.home);
      const line = el("div","match-choice",badge(league,pair.away),"@",badge(league,pair.home));
      if (pair.odds) line.append(el("strong","match-odds",pair.odds));
      choices.append(line);
      if (!commonHome) choices.append(el("small","match-host",
        (game.neutral || game.venue?.neutral) ? host.name+" designated home · Neutral site" : host.location+" hosts"));
    }
    if (!pending && game.venue?.name) choices.append(el("small","muted",game.venue.name));
    box.append(el("div","match-row current match-selected",year(game.season),choices));
  }
  if (facts && selected.length===1) box.append(playoffFacts(selected[0],seasons,facts));
  box.append(el("div","pr-pair",chip(x),...(annual ? [] : [" ↔ ",chip(y)])));
  if (annual) {
    box.append(el("p","muted","Division rivals play twice each season, once at each team’s stadium."));
    const history = el("details","rotation-archive",el("summary","","Other seasons"));
    for (const g of guaranteed.filter(g=>!isSelected(g))) {
      (g.season===game.season ? box : history).append(scheduled(g));
    }
    if (history.childElementCount>1) box.append(history);
    return box;
  }

  // Use each game's actual designation, including exceptions to the usual alternation.
  function byHost(parent, rows, verb="hosts") {
    const groups = new Map();
    for (const {home,away,season,projected} of rows) {
      const key = selected.length>1 ? home+"-"+away : home;
      if (!groups.has(key)) {
        const years = el("div","rotation-years");
        const label = el("div","rotation-club",badge(league,home),
          el("small","",selected.length>1 ? verb+" "+away : verb));
        const row = el("div","rotation-host",label,years);
        row.dataset.host = home;
        parent.append(row);
        groups.set(key,years);
      }
      const tag = el("span","rotation-year",String(season));
      if (projected) tag.classList.add("projected");
      if (game.season===season && game.type!=="POST") {
        tag.classList.add("selected");
        tag.setAttribute("aria-current","true");
      }
      groups.get(key).append(tag);
    }
  }

  const full = el("section","rotation-full",el("h4","","Full division rotation · Every "+(cross ? 4 : 3)+" years"));
  byHost(full,guaranteed.map(g=>({...g,projected:g.seasonStatus==="projected"})));
  const venues = [...guaranteed,...conditional.flatMap(c=>c.meeting ? [{...c.meeting,season:c.year,seasonStatus:c.projected?"projected":"final"}] : [])]
    .filter(g=>g.seasonStatus!=="projected").sort((a,b)=>a.season-b.season);
  if (venues.length) {
    const details = el("details","rotation-archive",el("summary","","Past and scheduled venues"));
    for (const g of venues) details.append(scheduled(g));
    full.append(details);
  }
  if (conditional.length) {
    const section = el("section","rotation-conditional",el("h4","",cross ? "17th game" : "Standings games"));
    const pair = selected[0];
    const example = ["","first","second","third","fourth"][game.rankNotes?.[0]?.path?.place];
    const explanation = pending && selected.length===1
      ? "The "+league.teamById.get(pair.home).name+" host the "+league.teamById.get(pair.away).name+" in "+game.season+
        " if their "+(game.season-1)+" division rankings match."+
        (example ? " For example, both could finish "+example+"." : "")
      : "Each team plays the team that finished in the same place in the other division the year before. First plays first, second plays second, and so on.";
    section.append(el("p","muted",explanation));
    const future = [], missed = [], played = [];
    for (const c of conditional) {
      if (c.meeting) {
        played.push({...c.meeting,season:c.year,seasonStatus:c.projected?"projected":"final"});
      } else {
        for (const {home,away} of selected) {
          const sides = c.host.teams.includes(home) ? {home,away} : {home:away,away:home};
          (c.projected ? future : missed).push({...sides,season:c.year,projected:c.projected});
        }
      }
    }
    const resolved = played.filter(g=>g.seasonStatus!=="projected");
    const slot = cross ? "interconference_17th" : "conference_standings";
    const known = missed.flatMap(m=>{
      const actual = seasons.find(s=>s.season===m.season)?.games.find(g=>
        g.matchup===slot && g.home===m.home && typeof g.away==="string");
      return actual ? [{...m,actual}] : [];
    });
    if (selected.length===1 && resolved.length+known.length)
      section.append(standingsStats(resolved,known,pair));
    if (future.length) {
      section.append(el("small","rotation-caption","Possible matchups by host"));
      byHost(section,future);
    }
    if (played.length) {
      section.append(el("small","rotation-caption","Confirmed matchups"));
      byHost(section,played,played.every(g=>g.result) ? "hosted" : "hosts");
    }
    if (known.length) section.append(otherOpponents(league,known));
    box.append(section);
  }
  if (guaranteed.some(g=>g.seasonStatus==="projected")) full.append(el("small","rotation-key","Blue years are projected."));
  box.append(full);
  return box;
}

function historySection(league,game,seasons,openDetail) {
  const section = el("details","match-history");
  const summary = el("summary","","Matchup History · Last 5");
  const list = el("div","","Loading meetings…");
  section.append(summary,list);
  section.addEventListener("toggle",async () => {
    let archive = [], failed = false;
    try { archive = await loadArchive(); } catch { failed = true; }
    const all = priorMeetings(game,seasons,archive);
    function render(full) {
      summary.textContent = "Matchup History · "+(full ? "All available" : "Last 5");
      list.replaceChildren(el("p","muted",failed ? "Earlier archive unavailable. Some playoff details may be missing." :
        "Regular season and postseason since 1999 · Current franchise codes. Earlier scheduling reasons may be unavailable."));
      if (!all.length) list.append("No earlier completed meetings available.");
      for (const g of full ? all : all.slice(0,5)) {
        const {away,home} = g.result;
        const score = (value,other) => el(value>other ? "strong" : "span","",String(value));
        const date = g.season+" season · "+(g.date || "Date unavailable");
        const title = reason(g);
        const stadium = venue(league,g);
        const button = el("button","meeting",el("small","muted",date),
          el("span","match-score",badge(league,g.away),score(away,home),"@",score(home,away),badge(league,g.home)),
          el("span","",stadium),el("small","muted",title));
        // Archive rows carry game-day venues. Schedule rows carry week,
        // Game Plan ID and the verified explanation for the same meeting.
        const season=seasons.find(s=>s.season===g.season);
        const scheduled=!g.round && season?.games.find(row=>row.date===g.date && row.home===g.home && row.away===g.away);
        button.onclick=()=>openDetail({...g,...scheduled,venue:g.venue??scheduled?.venue},button,seasons);
        list.append(button);
      }
      if (all.length>5 && !full) {
        const more = el("button","match-action","View full matchup history");
        more.onclick = () => {
          render(true);
          list.querySelectorAll(".meeting")[5].focus();
        };
        list.append(more);
      }
    }
    render(false);
  },{once:true});
  return section;
}

// Use the actual, dated regular-season pair. The expanded rotation may
// include undated projections or playoff history that do not belong here.
async function showReturnGame(section,league,game,season) {
  if(!season){
    const entry=(await loadSeasonIndex()).find(e=>e.season===game.season);
    if(!entry)return;
    season=await loadSeason(entry);
  }
  const pair=season.games.filter(g=>g.type==="REG" && g.date && samePair(game,g));
  const other=pair.find(g=>g.date!==game.date);
  if(pair.length!==2 || !other || !pair.some(g=>g.date===game.date))return;
  section.append(otherMeeting({year:game.season,first:game.date<other.date,date:other.date,
    venue:venue(league,other),away:league.teamById.get(other.away).name,
    home:league.teamById.get(other.home).name,awayScore:other.result?.away,homeScore:other.result?.home}));
}

function showAlignment(why,league,game,season) {
  if(!why || !game.season || game.season<2023)return;
  const divisions=new Set([division(league,game.away),division(league,game.home)]);
  const overview=el("div","why-preview");
  for(const d of divisions){
    if(!d)continue;
    const clubs=d.teams.map(id=>{
      const t=league.teamById.get(id);
      return {id,name:t.location+" "+t.name};
    });
    overview.append(divisionRow(d.name,clubs,{league,game,year:game.season}));
  }
  why.after(overview);
  if(game.matchup==="division" && game.type==="REG" && game.date)
    showReturnGame(why.parentElement,league,game,season).catch(()=>{});
}

export function prepareSheet(card,league,game,detailsCard) {
  card.classList.add("match-sheet");
  const header = el("button","match-grip","Explore matchup");
  const why=card.querySelector("button.why-h");
  showAlignment(why,league,game);
  const toggle = el("button","match-action");
  const extra = el("div","match-extra");
  const content = el("div","match-scroll",...card.childNodes,extra);
  const detail = el("div","match-detail");
  detail.hidden = true;
  card.append(header,content,toggle,detail);
  let expanded = false, loaded = false;
  function openDetail(g,source,seasons) {
    const back = el("button","match-action","‹ Back to matchup");
    const scroll = content.scrollTop;
    content.hidden = toggle.hidden = header.hidden = true;
    detail.hidden = false;
    detail.replaceChildren(back,detailsCard(g,seasons));
    showAlignment(detail.querySelector(".why-h"),league,g,seasons.find(s=>s.season===g.season));
    back.focus();
    function restore() {
      window.removeEventListener("popstate",restore);
      detail.hidden = true;
      detail.replaceChildren();
      content.hidden = toggle.hidden = header.hidden = false;
      content.scrollTop = scroll;
      source.focus({preventScroll:true});
    }
    history.pushState({...history.state,matchDetail:true},"");
    window.addEventListener("popstate",restore);
    back.onclick = () => history.back();
    card.closest("dialog").onclose = () => {
      if (!detail.hidden) history.back();
    };
  }
  async function load() {
    extra.textContent = "Loading rotation…";
    try {
      // The extra historical dates must not block modern rotation when
      // the companion archive is unavailable.
      const facts = import("./playoff-facts.js").catch(()=>null);
      const index=await loadSeasonIndex();
      const seasons=(await Promise.all(index.map(entry=>entry.archive
        ? loadSeason(entry).catch(()=>null) : loadSeason(entry)))).filter(Boolean);
      seasons.sort((a,b)=>a.season-b.season);
      if (!seasons.length) throw new Error("No seasons available");
      let preview = game;
      const live = seasons.find(s=>s.status==="in_progress");
      // Opening a division slot outside a search shows each possible opponent.
      if (!game.rankNotes && live && game.season===live.season+1 &&
          (game.home?.finish==="same" || game.away?.finish==="same")) {
        const slot = typeof game.home==="string" ? game.away : game.home;
        const picks = game.rotationPicks ?? division(league,slot).teams;
        [preview] = await rankSearch(league,live,[game],new Set(),new Set(picks));
      }
      extra.replaceChildren(rotation(league,preview,seasons,await facts));
      if ([game.home,game.away].every(t=>typeof t==="string"))
        extra.append(historySection(league,game,seasons,openDetail));
    } catch {
      extra.textContent = "Rotation and history unavailable. Reload to try again.";
    }
  }
  function setExpanded(value) {
    expanded = value;
    toggle.textContent = value ? "⌄ Collapse" : "⌃ Swipe up to explore rotation";
    header.setAttribute("aria-label",toggle.textContent+" · "+header.textContent);
    for (const b of [toggle,header]) b.setAttribute("aria-expanded",String(value));
    why?.setAttribute("aria-expanded",String(value));
    extra.hidden = !value;
    if (!value) content.scrollTop = 0;
    if (value && !loaded) {
      loaded = true;
      load();
    }
  }
  setExpanded(false);
  if(why){
    why.type="button";
    why.setAttribute("aria-label",why.textContent);
    why.onclick=()=>setExpanded(!expanded);
  }
  for (const b of [header,toggle]) {
    let start, dragged;
    b.onpointerdown = e => {
      start = e.clientY;
      dragged = false;
      b.setPointerCapture(e.pointerId);
    };
    b.onpointercancel = () => { start = null; };
    b.onpointerup = e => {
      if (start != null && Math.abs(start-e.clientY)>30) {
        dragged = true;
        setExpanded(start>e.clientY);
      }
      start = null;
    };
    b.onclick = e => { if (!dragged || !e.detail) setExpanded(!expanded); };
  }
}
