// Regression tests for selective sharing and the collapsed division breakdown.
// Run without a browser or dependencies: node scripts/test-shared-import.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Minimal browser API stubs. Tests exercise real rendering and import handlers,
// not a full browser's layout or native dialog behavior.
class Element extends EventTarget {
  constructor(tagName) {
    super();
    this.tagName = tagName;
    this.children = [];
    this.className = "";
    this.attributes = {};
    this.dataset = {};
    this.style = { setProperty() {} };
    this.classList = { add() {}, toggle() {} };
    this.open = this.checked = this.disabled = false;
  }
  append(...nodes) { for (const node of nodes) { if (node instanceof Element) node.parent = this; this.children.push(node); } }
  replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
  setAttribute(name, value) { this.attributes[name] = value; }
  querySelectorAll(selector) {
    const matches = (n) => selector.startsWith(".") ? n.className.split(" ").includes(selector.slice(1)) : n.tagName === selector;
    return this.children.filter((n) => n instanceof Element).flatMap((n) => [...(matches(n) ? [n] : []), ...n.querySelectorAll(selector)]);
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  get textContent() { return this.children.map((n) => n instanceof Element ? n.textContent : n).join(""); }
  set textContent(value) { this.children = [value]; }
  click() { if (!this.disabled) this.dispatchEvent(new Event("click")); }
  showModal() { this.open = true; }
  close() { this.open = false; this.dispatchEvent(new Event("close")); }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((n) => n !== this); }
}
globalThis.document = Object.assign(new EventTarget(), { createElement: (tag) => new Element(tag), body: new Element("body") });
globalThis.window = new EventTarget();
const storage = new Map();
globalThis.localStorage = { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
globalThis.location = { search: "", pathname: "/", hash: "#season=2026", origin: "https://example.test" };
globalThis.history = { replaceState(_, __, url) { location.search = new URL(url, location.origin).search; } };

const { openFromUrl, addSharedToMine, closeSharedView } = await import("../js/backup.js");
const { openShared, sharedView } = await import("../js/shared.js");
const { openSharedImport } = await import("../js/shared-import.js");
const { loadOwnInterested, saveOwnInterested, interestedGames } = await import("../js/interested.js");
const { loadOwnVisits, saveOwnVisits } = await import("../js/visits.js");
const { renderSchedule } = await import("../js/view.js");
const league = JSON.parse(readFileSync(new URL("../data/teams.json", import.meta.url)));
league.teamById = new Map(league.teams.map((t) => [t.id, t]));
league.divisionById = new Map(league.divisions.map((d) => [d.id, d]));
const season = JSON.parse(readFileSync(new URL("../data/seasons/2026.json", import.meta.url)));
const first = { id: "2026-REG-GB-TB", season: 2026, away: "GB", home: "TB" };
const second = { id: "2026-REG-CHI-GB", season: 2026, away: "CHI", home: "GB" };
const already = { id: "2026-REG-GB-DET", season: 2026, away: "GB", home: "DET" };
const localTrips = { TB: ["2023-09-10"], GB: ["2024-09-15"] };
saveOwnInterested([already]);
saveOwnVisits(localTrips);
let writes = [];
document.addEventListener("lists-saved", (event) => writes.push(event.detail.kind));

const link = "?s=GB240915241006_TB220925-26GB.TB_26CHI.GB_26GB.DET&by=Nolan";
function openLink(search = link) {
  location.search = search;
  const view = openFromUrl();
  assert.ok(view && !view.error);
  return view;
}
const view = openLink();
assert.deepEqual(loadOwnInterested(), [already]);
assert.deepEqual(loadOwnVisits(), localTrips);
// None selected: no save, no exit, no account sync event.
assert.deepEqual(addSharedToMine(), { gamesAdded: 0, visitsAdded: 0 });
assert.equal(sharedView(), view);
assert.deepEqual(writes, []);

// Dialog starts at zero and supports cancel/select all/clear.
const details = season.games.map((g) => ({ ...g, season: 2026 }));
let saved = false;
openSharedImport(league, view, details, () => { saved = true; });
let dialog = document.body.querySelector("dialog");
let inputs = dialog.querySelectorAll("input");
assert.equal(inputs.length, 6);
assert.ok(inputs.every((i) => !i.checked));
const findButton = (text) => dialog.querySelectorAll("button").find((b) => b.textContent === text);
assert.equal(findButton("Save selected").disabled, true);
findButton("Select all").click();
assert.ok(inputs.every((i) => i.checked));
findButton("Clear").click();
assert.ok(inputs.every((i) => !i.checked));
findButton("Cancel").click();
assert.equal(saved, false);
assert.equal(sharedView(), view);
assert.deepEqual(writes, []);

// Explicitly select just the second game and second date at Lambeau.
openSharedImport(league, view, details, addSharedToMine);
dialog = document.body.querySelector("dialog");
inputs = dialog.querySelectorAll("input");
const choices = dialog.querySelectorAll(".shared-choice");
choices.find(c => c.textContent.includes("Chicago Bears @ Green Bay Packers")).querySelector("input").checked = true;
choices.find(c => c.textContent.includes("Lambeau Field") && c.textContent.includes(new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" }).format(new Date("2024-10-06T12:00:00Z")))).querySelector("input").checked = true;
dialog.querySelector(".shared-import-list").dispatchEvent(new Event("change"));
assert.equal(findButton("Save selected").disabled, false);
findButton("Save selected").click();
assert.deepEqual(loadOwnInterested(), [already, second]);
assert.deepEqual(loadOwnVisits(), { TB: ["2023-09-10"], GB: ["2024-09-15", "2024-10-06"] });
assert.equal(sharedView(), null);
assert.equal(location.search, "");
assert.deepEqual(writes, ["visits", "plan"]);

// Existing items and non-shared input IDs/dates do not create duplicates or writes.
openLink();
writes = [];
assert.deepEqual(addSharedToMine({ gameIds: new Set([second.id, "not-shared"]), visitDates: new Map([["GB", new Set(["2024-10-06", "2029-01-01"])]]) }), { gamesAdded: 0, visitsAdded: 0 });
assert.deepEqual(writes, []);
assert.deepEqual(loadOwnInterested(), [already, second]);
assert.deepEqual(loadOwnVisits(), { TB: ["2023-09-10"], GB: ["2024-09-15", "2024-10-06"] });

// Visits-only modern share; old backup links preserve selective restore behavior.
openLink("?s=TB220925-&by=Nolan");
assert.deepEqual(addSharedToMine({ visitDates: new Map([["TB", new Set(["2022-09-25"])]]) }), { gamesAdded: 0, visitsAdded: 1 });
assert.deepEqual(loadOwnVisits().TB, ["2022-09-25", "2023-09-10"]);
openLink(link.replace("?s=", "?b="));
assert.ok(sharedView().backup);
assert.deepEqual(addSharedToMine({ gameIds: new Set([first.id]) }), { gamesAdded: 1, visitsAdded: 0 });
assert.deepEqual(loadOwnInterested(), [already, second, first]);

// Long-form share links still open; closing without selection changes nothing.
const long = Buffer.from(JSON.stringify({ v: 1, plan: [first], visits: localTrips })).toString("base64url");
openLink("?share=" + long);
assert.deepEqual(sharedView().plan, [first]);
writes = [];
closeSharedView();
assert.deepEqual(writes, []);

// Picker sorting is independent of sender ordering, and includes projected games.
const future = { ...first, id: "2028-test", season: 2028 };
const later = { ...second, id: "2027-later", season: 2027 };
const earlier = { ...already, id: "2027-earlier", season: 2027 };
const tbd = { ...first, id: "2027-tbd", season: 2027 };
const orderingView = {
  plan: [earlier, first, tbd, future, later],
  visits: { GB: ["2025-09-15", "2023-09-15"], TB: ["2024-09-15"] }
};
const orderingSnapshot = structuredClone(orderingView);
openSharedImport(league, orderingView, [
  { ...earlier, date: "2027-09-01" }, { ...later, date: "2027-12-01" },
  { ...first, date: "2026-12-01" }, future, tbd
], () => {});
dialog = document.body.querySelector("dialog");
const labels = dialog.querySelectorAll(".shared-choice");
assert.deepEqual(labels.slice(0, 5).map(c => c.querySelector("small").textContent.split(" · ").find(s => s.endsWith("season"))),
  ["2028 season", "2027 season", "2027 season", "2027 season", "2026 season"]);
const fmt = d => new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z"));
assert.ok(labels[1].textContent.includes(fmt("2027-12-01")));
assert.ok(labels[2].textContent.includes(fmt("2027-09-01")));
assert.ok(labels[3].textContent.includes("Date TBD"));
assert.deepEqual(labels.slice(5).map(c => c.querySelector("small").textContent.split(" · ")[0]),
  ["2023-09-15", "2024-09-15", "2025-09-15"].map(fmt));
assert.deepEqual(orderingView, orderingSnapshot);
dialog.close();

// The same native, closed details contains both the list and the mini-grid
// for team, division, and multi-season views.
for (const { focus, ids, seasons } of [
  { focus: "GB", ids: ["GB"], seasons: [season] },
  { focus: null, ids: league.divisionById.get("NFC-N").teams, seasons: [season] },
  { focus: "GB", ids: ["GB"], seasons: [season, { ...season, season: 2027 }] },
]) {
  const root = new Element("div"), summary = new Element("div");
  renderSchedule(root, summary, league, { seasons, games: [], teamIds: new Set(ids), focus, filtered: false, mode: "timeline" });
  const sections = [...root.querySelectorAll(".divs-wrap"), ...summary.querySelectorAll(".divs-wrap")];
  assert.equal(sections.length, seasons.length);
  for (const section of sections) {
    assert.equal(section.tagName, "details");
    assert.equal(section.open, false);
    assert.equal(section.children[0].tagName, "summary");
    assert.ok(section.querySelector(".divs-list"));
    assert.ok(section.querySelector(".divs-mini"));
  }
}
// An unavailable playoff date must not silently change an existing Game Plan.
const wildCard = { id:"2026-01-10-GB-CHI", season:2025, away:"GB", home:"CHI" };
const regular = { ...wildCard, type:"REG", id:"2025-REG-GB-CHI" };
saveOwnInterested([wildCard]);
assert.deepEqual(interestedGames(league,[regular]),[]);
assert.deepEqual(loadOwnInterested(),[wildCard]);
const playoff = { ...wildCard, type:"POST", round:"WC" };
assert.deepEqual(interestedGames(league,[regular,playoff]),[playoff]);
console.log("✓ selective shares, cancel, duplicates, legacy links, visits-only links, and collapsed division sections");
