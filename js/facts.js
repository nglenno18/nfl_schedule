// Stadium facts (data/stadium-facts.json): capacity, roof, surface, age,
// distance from downtown, ratings, future plans and game day souvenirs.
//
// Shown in two places inside the Map panel:
// - a card for each stadium picked on the map, right under the matches, and
// - a "Stadium Facts" section: what's changing and when, then every stadium.

import { paintTeam } from "./colors.js";

function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c != null && c !== false) e.append(c);
  return e;
}

const ROOF = { open: "Open air", retractable: "Retractable roof", dome: "Dome", canopy: "Fixed roof, open sides" };
const SURFACE = { grass: "Grass", turf: "Turf", hybrid: "Hybrid grass" };
const FUTURE = {
  new: "New stadium",
  replacing: "Being replaced",
  renovating: "Renovating",
  exploring: "Plans in talks",
  upgrades: "Upgrades planned",
};
// The "Changes coming" list already shows the year, so its wording leaves it out.
const LIST_TEXT = { replacing: "Moving to a new stadium", renovating: "Big renovation", exploring: "Renovation or new stadium in talks", upgrades: "Upgrades planned" };
const nf = new Intl.NumberFormat();
const miles = (n) => (n < 1 ? "under 1 mi" : `${n} mi`);

/** Short tag for a stadium's future, e.g. "New stadium 2031", or null when nothing is planned. */
export function futureTag(f) {
  if (!f || f.future.status === "none") return null;
  const { status, year } = f.future;
  if (status === "replacing") return year ? `Moving out ${year}` : "Moving out, year TBD";
  if (status === "new") return `Opened ${year}`;
  return `${FUTURE[status]}${year ? ` ${year}` : ""}`;
}

function sourceLinks(facts, ids) {
  const span = el("span", "sf-src");
  ids.forEach((id, i) => {
    const s = facts.sources[id];
    if (!s) return;
    const a = el("a", null, String(i + 1));
    a.href = s.url;
    a.target = "_blank";
    a.rel = "noopener";
    a.title = s.name;
    span.append(i ? " " : "", a);
  });
  return span;
}

/** One stadium's facts as a card. r = stadium row { name, city, hosts }. */
export function factCard(league, facts, r) {
  const f = facts?.stadiums[r.name];
  if (!f) return null;
  const card = el("article", `sf-card sf-${f.future.status}`);
  const hosts = r.hosts.map((id) => league.teamById.get(id).name).join(" & ");
  const unsure = (k) => (f.unsure?.includes(k) ? el("span", "sf-unsure", " (unsure)") : null);
  card.append(el("h4", "sf-name", r.name, el("span", "st-hosts", `${hosts} · ${r.city}`)));

  const tag = futureTag(f);
  if (tag) {
    card.append(el("div", "sf-future",
      el("b", "sf-tag", tag),
      " ", f.future.text, " ", sourceLinks(facts, f.future.sources)));
  }

  const stat = (k, v) => el("div", "sf-stat", el("dt", null, k), el("dd", null, v));
  card.append(el("dl", "sf-stats",
    stat("Seats", nf.format(f.capacity)),
    stat("Opened", `${f.opened}${f.opened < 2026 ? ` (${2026 - f.opened} yrs)` : ""}`),
    stat("Roof", ROOF[f.roof]),
    stat("Field", el("span", null, SURFACE[f.surface], f.surfaceDetail !== SURFACE[f.surface] ? el("span", "muted", ` · ${f.surfaceDetail}`) : null)),
    stat("Downtown", `${miles(f.miles)} to ${f.downtown}`),
    stat("Rated", el("span", null,
      f.rank.usaToday ? `#${f.rank.usaToday} of 30 by USA TODAY` : "Too new for USA TODAY's list",
      unsure("usatRank"),
      el("span", "muted", ` · #${f.rank.fanVote} in a fan vote`)))));
  card.append(el("p", "sf-rep", f.reputation, " ", sourceLinks(facts, f.sources)));

  const pin = f.souvenirs;
  const pinText = { yes: "Game day pin sold", seen: "Game day pins seen", unknown: "No souvenir found" }[pin.pins];
  card.append(el("p", `sf-souv sf-souv-${pin.pins}`, el("b", null, `🎟 ${pinText}: `), pin.note, pin.sources ? " " : null, pin.sources ? sourceLinks(facts, pin.sources) : null));
  paintTeam(card, league.teamById.get(r.hosts[0]));
  return card;
}

/** The "Stadium Facts" section: what's changing, by year, then every stadium. */
export function renderFacts(league, rows, facts) {
  const box = el("details", "st-facts");
  box.open = sessionStorage.getItem("nfl-schedule:facts-open") === "1";
  box.addEventListener("toggle", () => sessionStorage.setItem("nfl-schedule:facts-open", box.open ? "1" : "0"));
  const changing = rows.filter((r) => { const f = facts.stadiums[r.name]; return f && !["none", "new"].includes(f.future.status); });
  box.append(el("summary", null, `🏟 Stadium Facts · ${changing.length} stadiums changing`));

  // What's changing, soonest first; undated plans last.
  box.append(el("h4", "st-group", "Changes coming", el("span", "muted", " · new stadiums and big renovations")));
  const ol = el("ol", "sf-changes");
  const yr = (r) => facts.stadiums[r.name].future.year ?? 9999;
  for (const r of [...changing].sort((a, b) => yr(a) - yr(b) || a.name.localeCompare(b.name))) {
    const f = facts.stadiums[r.name];
    const li = el("li", `sf-change sf-${f.future.status}`,
      el("span", "sf-year", f.future.year ? String(f.future.year) : "TBD"),
      el("span", null, el("b", null, `${r.hosts.map((id) => league.teamById.get(id).name).join(" & ")}: `), LIST_TEXT[f.future.status], el("span", "muted", ` · ${r.name}`)));
    paintTeam(li, league.teamById.get(r.hosts[0]));
    ol.append(li);
  }
  box.append(ol);

  // Every stadium, sortable; tap one to open its card.
  box.append(el("h4", "st-group", "Every stadium"));
  const sorts = [
    ["name", "A–Z", (a, b) => a.name.localeCompare(b.name)],
    ["rank", "Best rated", (a, b) => (facts.stadiums[a.name].rank.usaToday ?? 99) - (facts.stadiums[b.name].rank.usaToday ?? 99)],
    ["seats", "Most seats", (a, b) => facts.stadiums[b.name].capacity - facts.stadiums[a.name].capacity],
    ["old", "Oldest", (a, b) => facts.stadiums[a.name].opened - facts.stadiums[b.name].opened],
    ["near", "Closest to downtown", (a, b) => facts.stadiums[a.name].miles - facts.stadiums[b.name].miles],
  ];
  let sort = sessionStorage.getItem("nfl-schedule:facts-sort") ?? "name";
  const bar = el("div", "st-mode", el("span", "muted", "Sort:"));
  const list = el("div", "sf-list");
  const draw = () => {
    const by = sorts.find((s) => s[0] === sort) ?? sorts[0];
    list.replaceChildren(...rows.filter((r) => facts.stadiums[r.name]).sort(by[2]).map((r) => {
      const f = facts.stadiums[r.name];
      const d = el("details", "sf-item");
      const tag = futureTag(f);
      d.append(el("summary", null,
        el("span", "sf-item-name", r.name, el("span", "st-hosts", r.hosts.map((id) => league.teamById.get(id).name).join(" & "))),
        el("span", "sf-item-sub muted", `${nf.format(f.capacity)} seats · ${f.opened} · ${ROOF[f.roof]} · ${SURFACE[f.surface]}`),
        tag ? el("span", `sf-tag sf-${f.future.status}`, tag) : null));
      d.addEventListener("toggle", () => { if (d.open && !d.querySelector(".sf-card")) d.append(factCard(league, facts, r)); }, { once: false });
      paintTeam(d, league.teamById.get(r.hosts[0]));
      return d;
    }));
    for (const b of bar.querySelectorAll("button")) b.classList.toggle("on", b.dataset.sort === sort);
  };
  for (const [k, text] of sorts) {
    const b = el("button", "pchip", text);
    b.type = "button";
    b.dataset.sort = k;
    b.addEventListener("click", () => { sort = k; sessionStorage.setItem("nfl-schedule:facts-sort", k); draw(); });
    bar.append(b);
  }
  draw();
  box.append(bar, list);
  box.append(el("p", "muted sf-foot", facts.souvenirNote, " ", facts.note, ` Updated ${facts.updated}.`));
  return box;
}
