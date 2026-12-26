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
    this.classList = { add: c => { this.className += " " + c; } };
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
    const matches = n => selector === "dialog[open]" ? n.tagName === "dialog" && n.open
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

const { loadLeague, loadSeasonIndex } = await import("../js/data.js");
const { initIntroduction, introductionLink } = await import("../js/intro.js");
const league = await loadLeague();
const seasonIndex = await loadSeasonIndex();
const currentYear = seasonIndex.find(e => e.status === "in_progress" || e.status === "announced")?.season ?? seasonIndex.findLast(e => e.status === "final").season;
const trigger = document.createElement("button");
trigger.disabled = true;
document.body.append(trigger);
let explored = [];
const openLinked = initIntroduction(trigger, { league, seasonIndex, currentYear, explore: (...args) => explored.push(args) });
assert.equal(trigger.disabled, false);
const wait = async () => { for (let i=0; i<5; i++) await new Promise(resolve => setImmediate(resolve)); };
const dialog = () => document.querySelector("dialog[open]");
const findButton = label => dialog().querySelectorAll("button").find(b => b.textContent === label);
const click = label => { const b = findButton(label); assert.ok(b, "Missing button: " + label); b.click(); };
const next = async () => { click("Next"); await wait(); };
const text = () => dialog().textContent;
openLinked();
assert.equal(dialog(), null, "normal visits do not automatically open the introduction");
trigger.click();
assert.match(text(), /Every stadium, every season/);
// The copied URL omits both private shared query parameters and filters.
click("Copy link"); await wait();
assert.equal(clipboard, "https://example.test/nfl_schedule/?intro=1");
assert.equal(introductionLink(), clipboard);
assert.match(text(), /Introduction link copied/);
blockClipboard = true;
click("✓ Copied"); await wait();
assert.match(text(), /Clipboard access was blocked/);
assert.equal(dialog().querySelector(".intro-copy-field").value, clipboard);
assert.equal(dialog().querySelector(".intro-copy-manual").hidden, false);
click("Select link");
assert.deepEqual(dialog().querySelector(".intro-copy-field").selection, [0, clipboard.length]);
blockClipboard = false;
await next();
assert.ok(dialog().querySelector(".pr-list"), "rotation loaded");
const year = dialog().querySelector(".intro-stepper").querySelector("strong").textContent;
click("›"); await wait();
assert.notEqual(dialog().querySelector(".intro-stepper").querySelector("strong").textContent, year);
await next();
assert.ok(dialog().querySelector(".intro-standings-row"), "standings loaded");
dialog().querySelector(".intro-standings-row").click();
click("Win division");
await wait();
if (dialog().querySelector(".intro-cheer-row")) {
  const pick = dialog().querySelector(".intro-cheer-row").querySelector("button");
  pick.click();
  await wait();
  assert.ok(findButton("Clear practice pick"));
  click("Clear practice pick");
}
await next();
assert.ok(dialog().querySelector(".intro-map"));
assert.ok(dialog().querySelectorAll(".intro-game").length > 0, "Denver matches loaded");
click("Games vs this team"); await wait();
assert.ok(dialog().querySelectorAll(".intro-game").length > 0);
click("Games at this stadium"); await wait();
dialog().querySelector(".intro-game").click();
await wait();
assert.ok(dialog().querySelector(".sf-card"), "stadium facts loaded");
await next();
click("＋ Add to practice Game Plan");
click("☆ Bears");
assert.ok(findButton("✓ In practice Game Plan"));
await next();
const choice = dialog().querySelector("input");
choice.checked = true; choice.dispatchEvent(new Event("change"));
click("Preview save selected");
assert.match(text(), /1 game selected/);
await next();
click("＋ Record a practice visit");
click("Stadium changes"); await wait();
assert.ok(dialog().querySelector(".intro-stadium-list"));
await next();
click("Start exploring");
assert.equal(dialog(), null);
assert.deepEqual([...storage], original);
assert.deepEqual(explored, []);
trigger.click();
assert.match(text(), /1 of 9/);
await next();
click("Open Division Rotation in the app");
assert.equal(dialog(), null);
assert.equal(explored[0][0], "rotation");
assert.deepEqual([...storage], original);
// Following the clean introduction URL opens step one; dismissing consumes
// only the introduction marker, retaining unrelated query/hash state.
globalThis.location = new URL(clipboard + "&s=some-share#season=current&teams=GB");
openLinked();
assert.match(text(), /1 of 9/);
click("Exit tour");
assert.equal(dialog(), null);
assert.equal(location.search, "?s=some-share");
assert.equal(location.hash, "#season=current&teams=GB");
openLinked();
assert.equal(dialog(), null);
console.log("✓ Introduction steps, practice interactions, explicit navigation, clean share URL, clipboard fallback and direct opening");
