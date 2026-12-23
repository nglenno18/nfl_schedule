// Clipboard regressions: mocked browser APIs, no dependencies.
// node scripts/test-clipboard.mjs
import assert from "node:assert/strict";

class Element extends EventTarget {
  constructor(tag) {
    super();
    this.tag = tag;
    this.children = [];
    this.className = "";
    this.classList = {
      add: name => { this.className += " " + name; },
      remove: name => { this.className = this.className.split(" ").filter(c => c !== name).join(" "); }
    };
    this.style = {};
    this.attrs = {};
    this.hidden = false;
    this.open = false;
  }
  append(...children) { this.children.push(...children); }
  setAttribute(name, value) { this.attrs[name] = value; }
  focus() { document.activeElement = this; }
  select() { this.selected = true; }
  setSelectionRange(start, end) { this.range = [start, end]; }
  click() { this.dispatchEvent(new Event("click")); }
  get textContent() { return this.children.map(c => c instanceof Element ? c.textContent : c).join(""); }
  set textContent(value) { this.children = [value]; }
  find(cls) {
    if (this.className.split(" ").includes(cls)) return this;
    for (const child of this.children) {
      if (child instanceof Element) {
        const found = child.find(cls);
        if (found) return found;
      }
    }
  }
  findText(text) {
    if (this.tag === "button" && this.textContent === text) return this;
    for (const child of this.children) {
      if (child instanceof Element) {
        const found = child.findText(text);
        if (found) return found;
      }
    }
  }
  remove() {}
}

let copied = null, legacyAllowed = true, legacyCalls = 0;
const doc = Object.assign(new EventTarget(), {
  createElement: tag => new Element(tag),
  body: new Element("body"),
  execCommand(command) {
    legacyCalls++;
    assert.equal(command, "copy");
    if (!legacyAllowed) return false;
    const field = this.activeElement;
    assert.equal(field.tag, "textarea");
    assert.equal(field.selected, true);
    assert.deepEqual(field.range, [0, field.value.length]);
    copied = field.value;
    return true;
  }
});
globalThis.document = doc;
globalThis.window = new EventTarget();
globalThis.location = { origin: "https://example.test", pathname: "/nfl_schedule/", search: "", hash: "" };
globalThis.localStorage = { getItem: () => null, setItem() { throw new Error("Copy must not save data"); } };
const browser = {};
Object.defineProperty(globalThis, "navigator", { configurable: true, value: browser });
const { copyText, allListsText, listText, shareLink, listTools } = await import("../js/backup.js");

browser.clipboard = { writeText: async text => { copied = text; } };
assert.equal(await copyText("modern API"), true);
assert.equal(copied, "modern API");
assert.equal(legacyCalls, 0);

delete browser.clipboard;
let promise = copyText("fallback without async API");
assert.equal(copied, "fallback without async API", "fallback must run during the original tap");
assert.equal(await promise, true);

browser.clipboard = { writeText: async () => { throw new Error("NotAllowedError"); } };
assert.equal(await copyText("fallback after denial"), true);
assert.equal(copied, "fallback after denial");

listText.plan = () => ["2026 · Packers @ Bears"];
listText.visits = () => ["Sep 15, 2024 · Lambeau Field"];
const bar = listTools();
const field = bar.find("copy-field"), status = bar.find("copy-status"), preview = bar.find("copy-preview");
assert.equal(preview.hidden, true);
const settle = () => new Promise(resolve => setImmediate(resolve));
browser.clipboard = { writeText: async text => { copied = text; } };
bar.find("copy-list").click(); await settle();
assert.equal(copied, allListsText());
assert.equal(field.value, allListsText());
assert.equal(status.textContent, "Copied to clipboard.");
assert.equal(preview.hidden, false);
assert.equal(preview.open, false);

bar.find("copy-share").click(); await settle();
assert.equal(copied, shareLink());
assert.equal(field.value, shareLink());

browser.clipboard = { writeText: async () => { throw new Error("NotAllowedError"); } };
legacyAllowed = false;
bar.find("copy-list").click(); await settle();
assert.equal(preview.open, true, "blocked clipboard exposes the actual selectable text");
assert.equal(field.value, allListsText());
assert.match(status.textContent, /Clipboard access was blocked/);
bar.findText("Select text").click();
assert.equal(document.activeElement, field);
assert.deepEqual(field.range, [0, field.value.length]);

legacyAllowed = true;
bar.findText("Copy again").click(); await settle();
assert.equal(copied, allListsText());
assert.equal(status.textContent, "Copied to clipboard.");
assert.equal(preview.open, false);

// Failure on share link also reveals the exact link without changing saved data.
legacyAllowed = false;
bar.find("copy-share").click(); await settle();
assert.equal(field.value, shareLink());
assert.equal(preview.open, true);
assert.match(status.textContent, /Clipboard access was blocked/);
console.log("✓ clipboard API, immediate fallback, denial, copy-list/link, manual selection, and retry");
