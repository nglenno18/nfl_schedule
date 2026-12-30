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
const code = (m, id) => m.league.teamById.get(id).code ?? id;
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

export function interconference(view, state) {
  const {model:m, mode, picked, follow} = state;
  const extra = mode === "extra";
  if (!picked && !extra) {
    view.append(el("div","sr-foot","All four opponents · Four-year rotation"));
    return;
  }
  const board = el("div","sr-board");
  if (extra) {
    view.append(el("div","sr-head", el("strong","","Same-place matchups"),el("span","",`${m.year-1} standings`)));
    if (!picked) board.append(el("div","sr-grid sr-cols",el("b","","Away"),el("b","","Home")));
  }
  function pair(left, right) {
    if (!left || !right || (picked && picked !== left && picked !== right)) return;
    const a = division(m,left), b = division(m,right), join = extra ? "at" : "vs";
    const row = el("button","sr-grid sr-match",chip(a),el("span","",join),chip(b));
    row.setAttribute("aria-expanded", !!picked);
    row.setAttribute("aria-label", `${a.name} ${join} ${b.name}, ${picked ? "hide" : "show"} teams`);
    // Keep focus on the selected division even when it becomes the host.
    row.dataset.focus = picked || left;
    row.addEventListener("click", () => follow(picked ? "" : left));
    board.append(row);
    if (picked) board.append(extra ? samePlace(m,left,right) : fullDivision(m,left,"cross"));
  }
  if (extra) {
    for (const dir of "NESW") {
      const id = "NFC-" + dir, {extra:other, extraSite} = m.byDivision.get(id);
      if (extraSite === "home") pair(other,id);
      else if (extraSite === "away") pair(id,other);
    }
  } else pair(picked,m.byDivision.get(picked).cross);
  view.append(board);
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
    const pair = el("div","ha-pair",el("strong","",division(m,a).name),el("small","","at"),el("strong","",division(m,h).name));
    pair.dataset.conf = division(m,a).conference;
    box.append(pair,samePlace(m,a,h));
  }
}

// A single team's return years, or the two home/away assignments for an
// entire division. Use the abbreviation that was active in each season.
function teamRows(box, state, id, team) {
  const {model:m, models, follow, changeYear} = state;
  const other = m.byDivision.get(id).all;
  const title = division(m,other).name;
  if (team) box.append(el("div","ha-teamtitle",el("strong","",nickname(m,team)+" vs "+title)));
  else box.append(el("div","ha-pair",el("strong","",division(m,id).name),el("small","",m.year),el("strong","",title)));
  const head = el("div","ha-head",el("b","",team ? "Season" : "Teams"));
  for (const site of ["home","away"]) {
    const header = el("b","",label[site]);
    header.dataset.kind = site;
    head.append(header);
  }
  box.append(head);
  function assignment(season, group) {
    const split = season.splits.get(group[0]).all;
    const key = el("div","ha-match");
    if (team) {
      const b = el("button","ha-season",season.year);
      b.setAttribute("aria-pressed",season.year === m.year);
      b.dataset.focus = "season-" + season.year;
      b.addEventListener("click",()=>changeYear(season.year));
      key.append(b);
    } else {
      for (const t of group) {
        const b = el("button","ha-club",code(season,t));
        b.dataset.focus = "season-" + season.year;
        paintTeam(b,season.league.teamById.get(t));
        b.setAttribute("aria-label","Follow "+nickname(season,t));
        b.addEventListener("click",()=>follow(t));
        key.append(b);
      }
    }
    const row = el("div","ha-split",key);
    for (const site of ["home","away"]) {
      const col = el("div","ha-match",...split[site].map(t=>el("span","",code(season,t))));
      col.dataset.field = site;
      row.append(col);
    }
    box.append(row);
  }
  if (team) {
    const ordered = [...models.values()].sort((a,b)=>a.year-b.year);
    const projected = ordered.find(s=>s.status==="projected");
    if (projected) box.querySelector(".ha-teamtitle").append(el("span","",projected.year+" onward projected"));
    for (const s of ordered) if (s.byDivision.get(id).all === other) assignment(s,[team]);
  } else {
    const groups = new Map();
    for (const t of division(m,id).teams) {
      const {home,away} = m.splits.get(t).all;
      const key = [...home].sort().join() + "/" + [...away].sort().join();
      if (!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(t);
    }
    for (const group of groups.values()) assignment(m,group);
  }
}

export function sameConference(view, state) {
  const {model:m, picked, team, expanded, expand} = state;
  if (team) teamRows(view,state,picked,team);
  const rules = el("div","ha-info",
    el("div","ha-rule",el("b","","All four"),"2 home, 2 away · Three-year rotation"),
    el("div","ha-rule rot-standings-description",el("b","","Home / Away"),`Same division rank in ${m.year-1}`));
  if (m.cancelled?.BUF && m.cancelled.CIN && (!picked || picked === "AFC-E" || picked === "AFC-N")) {
    rules.append(el("div","ha-rule", "Bills at Bengals was canceled in "+m.year+"."));
  }
  view.append(rules);
  for (const conf of ["NFC","AFC"]) {
    if (picked && division(m,picked).conference !== conf) continue;
    const header = el("div","ha-labels ha-row",...[conf,"All four","Home","Away"].map(x=>el("b","",x)));
    header.dataset.c = conf;
    const board = el("div","ha-table",header);
    for (const dir of "NESW") {
      const id = conf+"-"+dir;
      if (picked && picked !== id) continue;
      const d = division(m,id), game = m.byDivision.get(id);
      const row = el("div","ha-row");
      row.dataset.division = id;
      function toggle(other, text, field) {
        const active = expanded?.id === id && expanded.other === other;
        const b = el("button",field ? "" : "ha-dir",text);
        b.dataset.focus = id + (other ?? "");
        b.setAttribute("aria-pressed",active);
        b.setAttribute("aria-expanded",active);
        const verb = {all:"plays all of",home:"hosts",away:"visits"};
        b.setAttribute("aria-label",field ? `${d.name} ${verb[field]} ${division(m,other).name}` : d.name+" team matchups");
        if (field) b.dataset.kind = field;
        b.addEventListener("click",()=>expand(active ? null : {id,other}));
        row.append(b);
      }
      toggle(null,short(d));
      for (const field of fields) {
        const other = game[field];
        if (other) toggle(other,short(division(m,other)),field);
        else row.append(el("span","","—"));
      }
      board.append(row);
      if (expanded?.id === id) {
        const box = el("div","ha-expanded");
        if (expanded.other) calendar(box,state,id,expanded.other);
        else teamRows(box,state,id,null);
        board.append(box);
      }
    }
    view.append(board);
  }
}
