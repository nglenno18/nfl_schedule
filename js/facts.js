// Stadium facts (data/stadium-facts.json): capacity, roof, surface, age,
// distance from downtown, ratings, future plans and game day souvenirs.
//
// Shown inside the Map panel: a collapsed card for each stadium picked on the
// map, and in the Stadium List a badge (e.g. "Moving out 2031") plus a
// "Stadium facts" toggle on every row that opens the same card.

import { sessionStorage } from "./storage.js";

import { paintTeam } from "./colors.js";
import { attachModernVenuePhoto } from "./modern-venue-media.js";

function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c != null && c !== false) e.append(c);
  return e;
}

const ROOF = { open: "Open air", retractable: "Retractable roof", dome: "Dome", canopy: "Fixed roof, open sides", tbd: "Not decided yet" };
const SURFACE = { grass: "Grass", turf: "Turf", hybrid: "Hybrid grass" };
const FUTURE = {
  new: "New stadium",
  replacing: "Being replaced",
  renovating: "Renovating",
  exploring: "Plans in talks",
  upgrades: "Upgrades planned",
};
const compactNames = {
  "GEHA Field at Arrowhead Stadium": "Arrowhead Stadium",
  "Empower Field at Mile High": "Empower Field"
};
const nf = new Intl.NumberFormat();
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

// Shared venues report each team's prices separately rather than combining
// differently sized samples. A dated listing snapshot is not a live quote.
export function ticketStats(league, facts, hosts) {
  const data = facts?.ticketPrices;
  if (!data || !facts.sources?.[data.source]) return null;
  const prices = hosts.filter(id => Number.isFinite(data.byTeam?.[id]));
  if (!prices.length) return null;
  const amount = el("span", "sf-ticket-amount", ...prices.map(id => el("span", null,
    prices.length > 1 ? league.teamById.get(id)?.name + ": " : "", usd.format(data.byTeam[id]))));
  const date = new Date(data.asOf + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  const result = el("span", "sf-ticket", amount, el("small", "muted", "Typical game listing incl. fees · " + date + " · remaining home games ", sourceLinks(facts, [data.source])));
  result.title = data.method;
  return result;
}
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
    // The badge already shows above the card, so the note starts with the details.
    card.append(el("div", "sf-future",
      el("b", "sf-future-h", f.future.status === "new" ? "New: " : "Plans: "), f.future.text, " ", sourceLinks(facts, f.future.sources),
      el("div", "sf-future-roof", el("b", null, `${f.future.status === "replacing" ? "New stadium's roof" : "Roof after"}: `), ROOF[f.future.roof],
        f.future.roofNote ? el("span", "muted", ` · ${f.future.roofNote}`) : null)));
  }

  const stat = (k, v) => el("div", "sf-stat", el("dt", null, k), el("dd", null, v));
  const price = ticketStats(league, facts, r.hosts);
  card.append(el("dl", "sf-stats",
    stat("Seats", nf.format(f.capacity)),
    stat("Opened", `${f.opened}${f.opened < 2026 ? ` (${2026 - f.opened} yrs)` : ""}`),
    stat("Roof", ROOF[f.roof]),
    stat("Field", el("span", null, SURFACE[f.surface], f.surfaceDetail !== SURFACE[f.surface] ? el("span", "muted", ` · ${f.surfaceDetail}`) : null)),
    price ? stat("Avg. ticket price", price) : null,
    stat("Downtown", `${miles(f.miles)} to ${f.downtown}`),
    stat("Rated", el("span", null,
      f.rank.usaToday ? `#${f.rank.usaToday} of 30 by USA TODAY` : "Too new for USA TODAY's list",
      unsure("usatRank"),
      el("span", "muted", ` · #${f.rank.fanVote} in a fan vote`)))));
  card.append(el("p", "sf-rep", f.reputation, " ", sourceLinks(facts, f.sources)));

  // Souvenirs: a printed keepsake ticket, and a game day pin.
  const sv = f.souvenirs;
  const word = { yes: "Sold", seen: "Seen in resale listings", unknown: "Couldn't confirm" };
  card.append(el("div", "sf-souv",
    el("p", `sf-souv-${sv.tickets}`, el("b", null, `🎟 Souvenir ticket: ${word[sv.tickets]}. `), sv.ticketNote,
      sv.ticketSources?.length ? " " : null, sv.ticketSources?.length ? sourceLinks(facts, sv.ticketSources) : null),
    el("p", `sf-souv-${sv.pins}`, el("b", null, `📌 Game day pin: ${word[sv.pins]}. `), sv.pinNote,
      sv.pinSources?.length ? " " : null, sv.pinSources?.length ? sourceLinks(facts, sv.pinSources) : null)));
  paintTeam(card, league.teamById.get(r.hosts[0]));
  return card;
}

/** Stadiums with a change coming (not "none", not already open), soonest first; undated last. */
export function changing(facts, rows) {
  const f = (r) => facts?.stadiums[r.name];
  const yr = (r) => f(r).future.year ?? 9999;
  return rows.filter((r) => f(r) && !["none", "new"].includes(f(r).future.status))
    .sort((a, b) => yr(a) - yr(b) || a.name.localeCompare(b.name));
}

// Shared map/tour disclosure. Each caller supplies facts for its own era.
export function stadiumSummary({name,compactName,hosts,description,extras=[]}){
  const title=el("span","sf-toggle-name",name?el("span",compactName?"sf-full-name":null,name):"Stadium facts");
  if (compactName) {
    const short = el("span", "sf-compact-name", compactName);
    short.title = name;
    short.setAttribute("aria-hidden", "true");
    title.append(short);
  }
  if(hosts)title.append(el("span","st-hosts",hosts));
  return el("summary",null,title,...extras,el("span","sf-toggle-sub muted",description),el("span","sf-more"));
}

/**
 * The card behind a one-line summary (seats, opened, roof, field, plans):
 * tap to expand. `title` shows the stadium name in the summary (on the map);
 * the Stadium List already names it.
 */
export function factToggle(league, facts, r, { title = false, open = false, storeKey = null, showTag = title, mapPick = false } = {}) {
  const f = facts?.stadiums[r.name];
  if (!f) return null;
  const d = el("details", `sf-toggle${title ? " titled" : ""}`);
  const tag = futureTag(f);
  const status = tag && showTag ? el("span", `sf-tag sf-${f.future.status}`, tag) : null;
  const roof = status && futureRoofChip(f);
  const pair = mapPick && roof ? el("span", "sf-change-tags", status, roof) : null;
  d.append(stadiumSummary({
    name:title?r.name:null,
    compactName:pair && compactNames[r.name],
    hosts:title?r.hosts.map(id=>league.teamById.get(id).name).join(" & "):null,
    description:`${nf.format(f.capacity)} seats · ${f.opened} · ${ROOF[f.roof]} · ${SURFACE[f.surface]}`,
    extras:pair ? [pair] : [status, roof]
  }));
  // The modern map and tour use this disclosure, not the historical one.
  // Keep the full figure inside the details so it is hidden when collapsed.
  if(title)attachModernVenuePhoto(d,r.name,2026,{opened:f.opened,summary:d.querySelector("summary")});
  else d.addEventListener("toggle",()=>{
    if(d.open&&!d.dataset.photoRequested){
      d.dataset.photoRequested="true";
      attachModernVenuePhoto(d,r.name,2026,{opened:f.opened});
    }
  });
  const key = storeKey && `nfl-schedule:facts-open:${storeKey}`;
  d.open = open || (key && sessionStorage.getItem(key) === "1");
  const fill = () => { if (d.open && !d.querySelector(".sf-card")) d.append(factCard(league, facts, r)); };
  fill();
  d.addEventListener("toggle", () => { fill(); if (key) sessionStorage.setItem(key, d.open ? "1" : "0"); });
  if (title) paintTeam(d, league.teamById.get(r.hosts[0]));
  return d;
}

/** "→ Dome": the new roof, only when a change will actually change the roof (not when it stays the same or isn't announced). */
export function futureRoofChip(f) {
  if (!f || ["none", "new"].includes(f.future.status)) return null;
  if (f.future.roof === f.roof || f.future.roof === "tbd") return null;
  const short = { open: "Open air", retractable: "Retractable", dome: "Dome", canopy: "Open sides", tbd: "Roof TBD" };
  return el("span", `sf-tag sf-roof sf-roof-${f.future.roof}`, `→ ${short[f.future.roof]}`);
}
