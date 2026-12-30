import { rotationHistory, laterPairings, chip } from "./rotation.js";
import { loadSeasonIndex, loadSeason, MATCHUP_LABELS } from "./data.js";
import { paintTeam } from "./colors.js";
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
  const guaranteed = [], conditional = [], pairingYears = [];
  if (!annual) {
    const history = rotationHistory(league,seasons);
    pairingYears.push(...laterPairings(history,kind,x,y,0).map(r=>r.year));
    for (const row of laterPairings(history,slot,x,y,0)) {
      const s = seasons.find(s=>s.season===row.year);
      conditional.push({ ...row, projected:s.status==="projected",
        meeting:s.games.find(g=>g.matchup===slot && samePair(game,g)) });
    }
  }
  for (const s of seasons) {
    for (const g of s.games) {
      if (g.matchup === kind && (!g.type || g.type==="REG") && samePair(game,g))
        guaranteed.push({...g,season:s.season,seasonStatus:s.status});
    }
  }
  guaranteed.sort((a,b)=>a.season-b.season || (a.date??"").localeCompare(b.date??""));
  return {x,y,annual,cross,guaranteed,conditional,pairingYears};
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

export function rotation(league,game,seasons) {
  const model = matchupModel(league,game,seasons);
  const box = el("section","match-rotation",el("h3","","Division Rotation"));
  if (!model) {
    box.append("Division data unavailable");
    return box;
  }
  if(game.type==="POST")box.append(el("p","muted","Regular-season rotation only. Playoff matchups depend on postseason results and seeding."));
  const {x,y,annual,cross,guaranteed,conditional} = model;
  box.append(el("div","pr-pair",chip(x),...(annual ? [] : [" ↔ ",chip(y)])),
    el("p","muted",annual ? "Every season · Home and away" :
      "Guaranteed · Full division every " + (cross ? 4 : 3) + " seasons"));
  const year = n => el("span","match-year",String(n),el("small","",
    n===game.season ? "Selected" : n<game.season ? "Prior" : "Later"));
  const rowClass = n => "match-row" + (n===game.season ? " current" : "");
  if (guaranteed.length) box.append(el("div","match-row muted",...["Season","Away","","Home"].map(t=>el("span","",t))));
  else {
    box.append("Team assignments unavailable until opponents are known.");
    for (const n of model.pairingYears) {
      const projected = seasons.find(s=>s.season===n).status==="projected";
      box.append(el("div",rowClass(n),year(n),el("span","match-slot",
        projected ? "Projected rotation" : "Full rotation")));
    }
  }
  for (const g of guaranteed) {
    const row = el("div",rowClass(g.season),year(g.season),badge(league,g.away),"@",badge(league,g.home),
      el("small","match-venue",(g.seasonStatus==="projected" ? "Projected · " : "")+venue(league,g)));
    box.append(row);
  }
  if (conditional.length) {
    box.append(el("h4","",cross ? "Conditional · 17th game" : "Conditional · Same-conference standings"),
      el("p","muted","These divisions pair teams with matching finishes from the previous season. Only a matching finish produces this game."));
    for (const c of conditional) {
      const g = c.meeting;
      if (g && !c.projected) {
        box.append(el("div",rowClass(c.year),year(c.year),badge(league,g.away),"@",badge(league,g.home),
          el("small","match-venue",venue(league,g))));
      } else {
        const host = [game.away,game.home].find(id=>c.host.teams.includes(id));
        const label = c.projected ? (host ?? c.host.name)+" would host · Projected" : "Different opponents";
        box.append(el("div",rowClass(c.year),year(c.year),el("span","match-slot",label)));
      }
    }
  }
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
      const index=await loadSeasonIndex();
      const seasons=(await Promise.all(index.map(entry=>entry.archive
        ? loadSeason(entry).catch(()=>null) : loadSeason(entry)))).filter(Boolean);
      seasons.sort((a,b)=>a.season-b.season);
      if (!seasons.length) throw new Error("No seasons available");
      extra.replaceChildren(rotation(league,game,seasons));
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
