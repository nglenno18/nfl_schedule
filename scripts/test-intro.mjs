// Read-only guided tour smoke test. Runs without browser dependencies:
// node scripts/test-intro.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

class Element extends EventTarget {
  constructor(tagName) {
    super();
    this.tagName = tagName;
    this.children = [];
    this.attributes = {};
    this.dataset = {};
    this.style = { setProperty() {} };
    this.className = "";
    this.classList = { toggle: (c, active) => { this.className = this.className.split(" ").filter(n => n !== c).concat(active ? [c] : []).join(" "); } };
    if (tagName === "iframe") this.contentWindow = { messages: [], postMessage(data, origin) { this.messages.push({ data, origin }); } };
    this.open = this.checked = this.disabled = false;
  }
  append(...nodes) {
    for (const n of nodes) {
      if (n instanceof Element) {
        n.remove();
        n.parent = this;
      }
      this.children.push(n);
    }
  }
  replaceChildren(...nodes) {
    for (const n of this.children) if (n instanceof Element) n.parent = null;
    this.children = [];
    this.append(...nodes);
  }
  remove() {
    if (this.parent) this.parent.children = this.parent.children.filter(n => n !== this);
    this.parent = null;
  }
  setAttribute(k, v) { this.attributes[k] = String(v); if (k === "class") this.className = String(v); }
  getAttribute(k) { return this.attributes[k]; }
  get textContent() { return this.children.map(n => n instanceof Element ? n.textContent : n).join(""); }
  set textContent(v) { this.replaceChildren(String(v)); }
  getBoundingClientRect() { return {left:0,top:0,width:1000,height:700}; }
  get offsetWidth() { return 320; }
  get offsetHeight() { return 180; }
  get parentElement() { return this.parent; }
  get isConnected() { return this === document.body || !!this.parent?.isConnected; }
  querySelectorAll(selector) {
    const matches = n => (selector === "dialog[open]" || selector === ".intro-dialog[open]") ? n.tagName === "dialog" && n.open
      : selector.startsWith(".") ? n.className.split(" ").includes(selector.slice(1)) : n.tagName === selector;
    return this.children.filter(n => n instanceof Element).flatMap(n => [...(matches(n) ? [n] : []), ...n.querySelectorAll(selector)]);
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  click() { if (!this.disabled) this.dispatchEvent(new Event("click")); }
  focus() { document.activeElement = this; }
  select() { this.selected = true; }
  setSelectionRange(a, b) { this.selection = [a, b]; }
  showModal() { this.open = true; }
  close() { this.open = false; this.dispatchEvent(new Event("close")); }
}
globalThis.document = Object.assign(new EventTarget(), {
  body: new Element("body"), createElement: tag => new Element(tag), createElementNS: (_, tag) => new Element(tag),
  querySelector: selector => document.body.querySelector(selector),
});
globalThis.window = new EventTarget();
globalThis.location = new URL("https://example.test/nfl_schedule/?s=private&by=Nolan#season=current&teams=GB");
globalThis.history = { state: null, replaceState(_, __, value) { globalThis.location = new URL(value, location.origin); } };
let clipboard = "", blockClipboard = false;
Object.defineProperty(globalThis, "navigator", { value: { clipboard: { async writeText(value) {
  if (blockClipboard) throw new Error("permission denied");
  clipboard = value;
} } }, configurable: true });
document.execCommand = () => false;
globalThis.Option = class extends Element {
  constructor(text, value) { super("option"); this.textContent = text; this.value = value; }
};
globalThis.fetch = async url => ({ ok: true, json: async () => JSON.parse(readFileSync(url, "utf8")) });
// Any persistence by the practice experience is a regression.
const storage = new Map([["nfl-schedule:interested", "original"], ["nfl-schedule:view", "#season=current&teams=GB"]]);
const original = [...storage];
const store = { getItem: k => storage.get(k) ?? null, setItem: (k, v) => { storage.set(k, v); throw Error("Unexpected practice storage write: " + k); } };
globalThis.localStorage = globalThis.sessionStorage = store;

const { initIntroduction, introductionLink, tourPreviewLink, placeCallout, TOUR_STEPS } = await import("../js/intro.js");
assert.equal(typeof placeCallout, "function", "position helper exists");
const bounds = {width: 1000, height: 700}, popup = {width: 320, height: 180};
const hit = {x: 100, y: 160, width: 200, height: 120};
const placed = placeCallout(bounds, hit, popup);
assert.equal(placed.dock, false);
assert.ok(placed.x >= hit.x + hit.width || placed.y >= hit.y + hit.height || placed.x+popup.width <= hit.x || placed.y+popup.height <= hit.y, "popup does not cover target");
assert.ok(placed.x >= 0 && placed.x+popup.width <= bounds.width && placed.y >= 0 && placed.y+popup.height <= bounds.height);
assert.equal(placeCallout({width: 360,height: 550}, {x: 0,y: 20,width: 360,height: 480}, {width: 340,height: 190}).dock, true);
assert.equal(placeCallout(bounds, null, popup).dock, true);
assert.equal(placeCallout(bounds, {x: NaN,y: 0,width: 20,height: 20}, popup).dock, true);
assert.equal(TOUR_STEPS.length, 14, "two redundant steps are consolidated");
assert.deepEqual(TOUR_STEPS[0].text, [
  "Every stadium, every season.",
  "A visualization of the NFL Schedule, with a special focus on stadiums and locations.",
  "Ever thought to yourself, “Wow, I would love to see my team play in LA”, but you never see that matchup on the schedule?",
  "“I want to see Patrick Mahomes at Arrowhead”, but the Chiefs aren't in your division?",
  "“We should go to Soldier Field before the Bears move to Indiana!”, but you're not sure when your team travels to Chicago?",
  "Well, now you know! With Stadium Season, every stadium is just a click away. Every potential matchup, every season, right at your fingertips. It's never too early to start a Game Plan!"
], "restore the author's original pitch and examples verbatim");
assert.equal(TOUR_STEPS.filter(s => s.preview.startsWith("rotation")).length, 1);
assert.match(TOUR_STEPS.find(s => s.preview === "rotation").text.join(" "), /division matchups.*Swipe or click the arrows/i);
assert.equal(TOUR_STEPS.filter(s => ["timeline", "game"].includes(s.preview)).length, 1);
assert.match(TOUR_STEPS.find(s => s.preview === "game").text.join(" "), /2027 and 2035.*why they play.*Game Plan/i);
assert.ok(TOUR_STEPS.every(s => s.preview && s.title && s.text.every(t => !/[()]/.test(t))), "Every step has real app preview and no parenthetical copy");
assert.match(tourPreviewLink("manifest-a"), /tour-preview=1&v=/);
assert.notEqual(tourPreviewLink("manifest-a"), tourPreviewLink("manifest-b"));
const trigger = document.createElement("button");
trigger.disabled = true;
document.body.append(trigger);
const openLinked = initIntroduction(trigger);
assert.equal(trigger.disabled, false);
const wait = async () => { for (let i=0; i<5; i++) await new Promise(resolve => setImmediate(resolve)); };
const dialog = () => document.querySelector("dialog[open]");
const findButton = label => dialog().querySelectorAll("button").find(b => b.textContent === label);
const click = label => { const b = findButton(label); assert.ok(b, "Missing button: " + label); b.click(); };
const script = () => dialog().querySelector(".intro-script");
const message = (source, data, origin = location.origin) =>
  window.dispatchEvent(Object.assign(new Event("message"), { source, data, origin }));
openLinked();
assert.equal(dialog(), null);
trigger.click();
trigger.click();
assert.equal(document.body.querySelectorAll("dialog[open]").length, 1);
assert.equal(script().children[0].textContent, "Welcome to Stadium Season!");
assert.match(script().textContent, /It's never too early to start a Game Plan!/);
assert.deepEqual(script().children.map(n => n.textContent), [TOUR_STEPS[0].title, ...TOUR_STEPS[0].text]);
click("Copy link"); await wait();
assert.equal(clipboard, "https://example.test/nfl_schedule/?intro=1");
assert.equal(introductionLink(), clipboard);
assert.match(dialog().textContent, /Introduction link copied/);
blockClipboard = true;
click("Copy link"); await wait();
assert.match(dialog().textContent, /Clipboard access was blocked/);
assert.equal(dialog().querySelector(".intro-copy-field").value, clipboard);
click("Select link");
assert.deepEqual(dialog().querySelector(".intro-copy-field").selection, [0, clipboard.length]);
const frame = dialog().querySelector("iframe");
assert.match(frame.src, /^https:\/\/example.test\/nfl_schedule\/\?tour-preview=1&v=/);
message({}, { type: "stadium-tour-ready" });
message(frame.contentWindow, { type: "stadium-tour-ready" }, "https://wrong.test");
assert.equal(frame.contentWindow.messages.length, 0);
message(frame.contentWindow, { type: "stadium-tour-ready" });
assert.equal(frame.contentWindow.messages.at(-1).data.step, "welcome");
const req = frame.contentWindow.messages.at(-1).data.request;
const spot = dialog().querySelector(".intro-spotlight");
assert.ok(spot, "spotlight overlay exists");
message(frame.contentWindow, {type: "stadium-tour-result", request: req-1, rect: hit});
assert.equal(spot.hidden, true, "old result ignored");
message(frame.contentWindow, {type: "stadium-tour-result", request: req, rect: hit});
assert.equal(spot.hidden, false, "active target is highlighted");
assert.equal(frame.contentWindow.messages.at(-1).data.type, "stadium-tour-recenter", "real target is recentered after the parent lays out the frame");
assert.equal(frame.contentWindow.messages.at(-1).data.request, req);
message(frame.contentWindow, {type: "stadium-tour-target", request: req, rect: null}, "https://wrong.test");
assert.equal(spot.hidden, false, "foreign origin ignored");
message(frame.contentWindow, {type: "stadium-tour-target", request: req, rect: null});
assert.equal(spot.hidden, true, "missing or offscreen target clears spotlight");
// The three original phrases are functional buttons without rewriting the pitch.
const welcomeButtons = script().querySelectorAll("button");
assert.deepEqual(welcomeButtons.map(b => b.textContent), ["play in LA", "Patrick Mahomes at Arrowhead", "Soldier Field"]);
for (const [i, team] of ["LAC", "KC", "CHI"].entries()) {
  welcomeButtons[i].click();
  const msg = frame.contentWindow.messages.at(-1).data;
  assert.equal(msg.type, "stadium-tour-step");
  assert.equal(msg.step, "welcome");
  assert.equal(msg.example, team);
  assert.equal(dialog().querySelector(".intro-counter").textContent, "1 of 14");
  assert.deepEqual(welcomeButtons.map(b => b.getAttribute("aria-pressed")), welcomeButtons.map((_, j) => String(i === j)));
  message(frame.contentWindow, {type:"stadium-tour-result", request:msg.request, rect:hit, message:"Selected stadium on the map. Tour changes are not saved."});
  assert.deepEqual(script().children.map(n => n.textContent), [TOUR_STEPS[0].title, ...TOUR_STEPS[0].text]);
}
// Tapping the selected example again clears the demo stadium.
welcomeButtons[2].click();
assert.equal(frame.contentWindow.messages.at(-1).data.example, undefined);
assert.ok(welcomeButtons.every(b => b.getAttribute("aria-pressed") === "false"));
click("Start tour");
assert.equal(frame.contentWindow.messages.at(-1).data.step, "signin");
assert.equal(frame.contentWindow.messages.at(-1).data.example, undefined);
click("Back");
assert.equal(frame.contentWindow.messages.at(-1).data.step, "welcome");
assert.equal(frame.contentWindow.messages.at(-1).data.example, undefined);
assert.ok(script().querySelectorAll("button").every(b => b.getAttribute("aria-pressed") === "false"));

for (let i=1; i<TOUR_STEPS.length; i++) {
  click(i === 1 ? "Start tour" : "Next");
  assert.deepEqual(script().children.map(n => n.textContent), [TOUR_STEPS[i].title, ...TOUR_STEPS[i].text]);
  if (TOUR_STEPS[i].preview) assert.equal(frame.contentWindow.messages.at(-1).data.step, TOUR_STEPS[i].preview);
}
click("Back"); assert.equal(frame.contentWindow.messages.at(-1).data.step, "stadium-list");
click("Next"); click("Start exploring");
assert.equal(dialog(), null);
assert.equal(frame.isConnected, false);
globalThis.location = new URL(clipboard + "&s=private#season=current");
openLinked(); assert.ok(dialog());
click("Exit tour"); assert.equal(location.search, "?s=private");
assert.equal(location.hash, "#season=current");
assert.deepEqual([...storage], original);
// A framed preview must not read/write any real user state.
globalThis.location = new URL("https://example.test/nfl_schedule/?tour-preview=1");
window.parent = {};
const isolated = await import("../js/storage.js?isolation=1");
assert.equal(isolated.tourPreview, true);
assert.equal(isolated.localStorage.getItem("nfl-schedule:interested"), null);
isolated.localStorage.setItem("nfl-schedule:interested", "demo");
assert.equal(isolated.localStorage.getItem("nfl-schedule:interested"), "demo");
assert.equal(isolated.sessionStorage.getItem("nfl-schedule:interested"), null);
isolated.localStorage.clear();
assert.deepEqual([...storage], original);
window.parent = window;
assert.equal((await import("../js/storage.js?normal=1")).tourPreview, false);
// Every stadium with NFL home teams has a sourced price.
const facts = JSON.parse(readFileSync(new URL("../data/stadium-facts.json", import.meta.url)));
const { loadLeague } = await import("../js/data.js");
const league = await loadLeague();
assert.equal(Object.keys(facts.ticketPrices.byTeam).length, 32);
for (const id of league.teamById.keys()) assert.ok(facts.ticketPrices.byTeam[id] > 0, id);
assert.ok(facts.sources[facts.ticketPrices.source]);
const { ticketStats } = await import("../js/facts.js");
const price = ticketStats(league, facts, ["LAC", "LAR"]);
assert.match(price.textContent, /\$383/);
assert.match(price.textContent, /\$471/);
assert.match(price.textContent, /Nov 26, 2026/);
console.log("Tour transcript, sharing, navigation, isolation, and stadium ticket prices passed.");
// Check that the real preview module and its imports resolve.
const { TOUR_COMMANDS, selectTourTeam, upcomingDenverGames, gamePlanTourText, welcomeExampleView } = await import("../js/tour-preview.js");
assert.deepEqual([...TOUR_COMMANDS], TOUR_STEPS.map(s => s.preview).filter(Boolean));
assert.equal(typeof upcomingDenverGames, "function");
// Resolve real stadium keys from league data, including the shared LA venue.
const exampleYears = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];
for (const [id, stadium, key] of [["LAC", "SoFi Stadium", "LAC"], ["KC", "GEHA Field at Arrowhead Stadium", "KC"], ["CHI", "Soldier Field", "CHI"]]) {
  const selected = welcomeExampleView(league, exampleYears, id);
  assert.deepEqual([...selected.view.at], [key], stadium);
  assert.equal(selected.stadium, stadium);
  assert.deepEqual([...selected.view.teams], ["GB"], "keep the existing welcome team");
  assert.deepEqual(selected.view.years, exampleYears.slice(0, 7));
  assert.equal(selected.view.vs.size, 0);
}
assert.equal(welcomeExampleView(league, exampleYears, "DEN"), null, "unlisted message cannot select an arbitrary example");
assert.equal(welcomeExampleView(league, exampleYears).view.at.size, 0, "plain welcome keeps the map unfiltered");

const planText = gamePlanTourText([2027, 2035], {season: 2027}, {status: "replacing", year: 2031});
assert.equal(planText, TOUR_STEPS.find(s => s.preview === "game").text[0], "live combined callout retains the whole promised story");
assert.match(gamePlanTourText([2035], {season: 2035}, {status: "replacing", year: 2031}), /2035.*why they play.*add the 2035 game/);
assert.doesNotMatch(gamePlanTourText([2035], {season: 2035}, {status: "replacing", year: 2031}), /current Mile High/);
assert.match(gamePlanTourText([], null, null), /No future Bears games.*add a game to your Game Plan/);
assert.deepEqual(upcomingDenverGames(league, [
  {id:"future", away:"CHI",home:"DEN",season:2035},
  {id:"played", away:"CHI",home:"DEN",result:{home:14,away:21}},
  {id:"neutral", away:"CHI",home:"DEN",venue:{neutral:true}},
  {id:"home", away:"DEN",home:"CHI"}
]).map(g=>g.id), ["future"], "Only future Denver stadium games inform example");

// Reproduce the browser race: a closed standings dialog can still be present
// when a new one is opened. Only the newly opened dialog may receive the click.
const choices = [];
const makeStandings = (name, opened) => {
  const dlg = document.createElement("dialog");
  dlg.className = "pl-dialog";
  dlg.open = opened;
  for (const id of ["GB", "CHI"]) {
    const row = document.createElement("button"); row.className = "pl-row";
    const ab = document.createElement("span"); ab.className = "pl-ab"; ab.textContent = id;
    row.append(ab); row.addEventListener("click", () => choices.push([name, id]));
    dlg.append(row);
  }
  document.body.append(dlg);
  return dlg;
};
const oldStandings = makeStandings("old", false);
const newStandings = makeStandings("new", true);
assert.equal(selectTourTeam(oldStandings, "CHI"), false);
assert.equal(selectTourTeam(newStandings, "CHI"), true);
assert.deepEqual(choices, [["new", "CHI"]]);
console.log("Playoff tour selects the team only in the current standings dialog.");
