// The wheel and the conference table share these rows. Never pair teams by
// array position: a named standings matchup must exist in the season's games.
import {paintTeam} from "./colors.js";

export function el(tag, cls, ...children) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (tag === "button") node.type = "button";
  for (const child of children) if (child != null) node.append(child);
  return node;
}

export function chip(d) {
  const [conf, part] = d.name.split(" ");
  return el("span", `dv dv-${part[0]}`, el("span", "dv-c", conf), ` ${part}`);
}

const fields = ["all", "home", "away"];
const label = {all:"All 4", home:"Home", away:"Away"};
const division = (m, id) => m.league.divisionById.get(id);
const short = d => d.name.slice(4);
const nickname = (m, id) => m.league.teamById.get(id).name;

function club(m, id) {
  const team = m.league.teamById.get(id);
  const span = el("span", "tm-name", team.name);
  span.dataset.team = id;
  span.title = team.location + " " + team.name;
  paintTeam(span, team);
  return span;
}

function samePlace(m, away, home) {
  const box = el("div", "tm-block");
  const games = m.matchups.get(away + "@" + home);
  if (!games?.length) {
    const pending = m.status === "projected" ? `Pairings depend on the ${m.year-1} standings` : "Team pairings unavailable";
    box.append(el("div", "tm-pending", pending));
    for (const id of [away,home]) {
      const d = division(m,id);
      box.append(el("div", "tm-list", el("b", "", d.name + (id === away ? " · Away" : " · Home")),
        ...d.teams.map(team => club(m,team))));
    }
    return box;
  }
  const rankLabel = games.some(g => g.rank) ? m.year - 1 : "";
  box.append(el("div", "tm-row tm-headers", el("span","","Away"), el("span","",rankLabel), el("span","","Home")));
  for (const g of games) {
    const rank = ["at","1st","2nd","3rd","4th"][g.rank ?? 0];
    const line = el("div", "tm-row tm-game", club(m,g.away), el("span","tm-rank",rank), club(m,g.home));
    line.setAttribute("aria-label", nickname(m,g.away) + " at " + nickname(m,g.home)
      + (g.rank ? `, both ${rank} in ${m.year-1}` : ""));
    box.append(line);
  }
  return box;
}

function fullDivision(m, id, field) {
  const d = division(m,id);
  const box = el("div", "tm-block", el("div","tm-full tm-headers",
    ...[d.name,"Home","Away"].map(title=>el("span","",title))));
  for (const team of d.teams) {
    const split = m.splits.get(team)[field];
    const line = el("div","tm-full tm-schedule",club(m,team));
    for (const site of ["home","away"]) {
      const cell = el("div","",...split[site].map(other=>club(m,other)));
      cell.dataset.site = site;
      line.append(cell);
    }
    box.append(line);
  }
  const status = m.status === "projected" ? "projection" : "schedule";
  box.append(el("div","tm-note",`${m.year} ${status} · Designated home and away`));
  return box;
}

function calendar(box, state, own, other) {
  const {model:m, models, base, changeYear} = state;
  const bar = el("div","lr-strip");
  box.append(el("div","ha-info",`${division(m,own).name} vs ${division(m,other).name} · ${short(division(m,own))} schedule`),bar);
  for (let year=base; year<base+6; year++) {
    const match = models.get(year)?.byDivision.get(own);
    const role = fields.find(f=>match?.[f]===other);
    const tag = el("span","",label[role] ?? "—");
    if (role) tag.dataset.kind = role;
    const item = el("button","",el("b","",year),tag);
    item.disabled = !role;
    item.dataset.focus = "year-" + year;
    item.setAttribute("aria-pressed", m.year === year);
    item.addEventListener("click",()=>changeYear(year));
    bar.append(item);
  }
  const {away,all} = m.byDivision.get(own);
  if (other === all) box.append(fullDivision(m,own,"all"));
  else {
    const a = other === away ? own : other, h = other === away ? other : own;
    const pair = el("div","ha-pair",el("strong","",division(m,a).name),el("small",""," at "),el("strong","",division(m,h).name));
    pair.dataset.conf = division(m,a).conference;
    box.append(pair,samePlace(m,a,h));
  }
}

// Both rotations use the same division and season. Keep the club lists behind
// the corresponding opponent, without asking the visitor to choose a club.
export function rotationDetails(view, state) {
  const {model:m, picked, expanded, expand} = state;
  const hasExtra = [...m.byDivision.values()].some(d=>d.extra);
  const section = (title, count, conference) => {
    const box = el("section","lr-section");
    if (conference) box.dataset.conf = conference;
    box.append(el("h3","",title,el("small","",count)));
    view.append(box);
    return box;
  };
  const note = (host, text, cls="") => host.append(el("p","lr-note "+cls,text));
  const game = m.byDivision.get(picked);
  const mine = game && division(m,picked);
  const full = game && division(m,game.cross);
  const inConference = section("Same conference","4 + 2 games",mine?.conference);
  const cross = section("AFC vs NFC",hasExtra ? "4 + 1 games" : "4 games",full?.conference);

  if (!game) {
    // Only combine the two conferences when their actual pairings agree.
    const pairs = conf => [..."NESW"].flatMap((d,i)=>{
      const opp = m.byDivision.get(conf+"-"+d)?.all;
      return opp && "NESW".indexOf(opp.at(-1))>i
        ? [short(division(m,conf+"-"+d))+" vs "+short(division(m,opp))] : [];
    }).join(" · ");
    const nfc = pairs("NFC"), afc = pairs("AFC");
    inConference.append(el("b","lr-pairs",nfc === afc ? nfc : "NFC "+nfc+" / AFC "+afc));
    note(inConference,"Play all four teams in the paired division.");
    note(inConference,`Same division rank in ${m.year-1} gives one opponent from each remaining division, one home and one away.`,"rot-standings-description");
    note(cross,"Aligned divisions play all four teams, two home and two away.");
    if (hasExtra) {
      const host = m.league.divisions.find(d=>m.byDivision.get(d.id).extraSite==="home");
      note(cross,`Follow a division to see its same-place 17th game. The ${host.conference} hosts.`);
    }
  } else {
    const row = (title,...controls) => el("div","lr-row",el("span","lr-label",title),...controls);
    const trigger = field => {
      const id = game[field], name = division(m,id).name;
      const all = field==="all" || field==="cross";
      const role = field==="extra" ? game.extraSite : field;
      const site = role==="home" ? "Host" : "Visit";
      const button = all
        ? el("button","lr-full",el("span","",name))
        : el("button","lr-ranked",el("span","",site),name);
      button.dataset.field = field;
      button.dataset.focus = field;
      button.setAttribute("aria-label",all ? "Full division "+name+" matchups" : site+" "+name+", same-place game");
      button.setAttribute("aria-expanded",id===expanded);
      button.addEventListener("click",()=>expand(expanded===id ? null : id));
      return button;
    };
    inConference.append(row("Full division",trigger("all")),
      row("Same place",trigger("home"),trigger("away")));
    cross.append(row("Full division",trigger("cross")));
    if (game.extra) cross.append(row("Same place",trigger("extra"),el("small","lr-extra","17th game")));
    if (expanded && fields.some(f=>game[f]===expanded)) {
      const box = el("div","lr-details");
      calendar(box,state,picked,expanded);
      inConference.append(box);
    } else if (expanded && (expanded===game.cross || expanded===game.extra)) {
      const slot = expanded===game.cross ? "cross" : "extra";
      const detail = slot==="cross" ? fullDivision(m,picked,"cross")
        : game.extraSite==="home" ? samePlace(m,expanded,picked) : samePlace(m,picked,expanded);
      const meetings = [...state.models.values()].filter(s=>s.year!==m.year &&
        s.byDivision.get(picked)?.[slot]===expanded).sort((a,b)=>a.year-b.year);
      const target = meetings.find(s=>s.year>m.year) ?? meetings.at(-1);
      if (target) {
        const prefix = state.incomplete ? "View" : target.year>m.year ? "Next" : "Previous";
        const host = target.byDivision.get(picked).extraSite==="home" ? mine : division(m,expanded);
        const again = el("button","sr-next",prefix+" meeting · "+target.year+
          (slot==="extra" ? " · "+host.conference+" hosts" : ""));
        again.dataset.focus = "return";
        again.addEventListener("click",()=>state.changeYear(target.year));
        detail.append(again);
      }
      cross.append(detail);
    }
  }
  if (m.cancelled?.BUF && m.cancelled.CIN && (!picked || picked==="AFC-E" || picked==="AFC-N")) {
    note(inConference,"Bills at Bengals was canceled in "+m.year+".");
  }
  note(view,picked ? `Same-place games use the ${m.year-1} division standings.`
    : "Six division games · Each rival at home and away", "lr-footer");
}
