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

const { initIntroduction, introductionLink, TOUR_STEPS } = await import("../js/intro.js");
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
assert.equal(script().children[0].textContent, "STADIUM SEASON!\n(every stadium, every season)");
assert.match(script().textContent, /It's never too early to start a Game Plan!/);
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
assert.equal(frame.src, undefined);
click("Next");
assert.equal(frame.src, "https://example.test/nfl_schedule/?tour-preview=1");
message({}, { type: "stadium-tour-ready" });
message(frame.contentWindow, { type: "stadium-tour-ready" }, "https://wrong.test");
assert.equal(frame.contentWindow.messages.length, 0);
message(frame.contentWindow, { type: "stadium-tour-ready" });
assert.equal(frame.contentWindow.messages.at(-1).data.step, "home");
for (let i=2; i<TOUR_STEPS.length; i++) {
  click("Next");
  assert.deepEqual(script().children.map(n => n.textContent), TOUR_STEPS[i].text);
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
const { TOUR_COMMANDS, selectTourTeam } = await import("../js/tour-preview.js");
assert.deepEqual([...TOUR_COMMANDS], TOUR_STEPS.map(s => s.preview).filter(Boolean));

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
