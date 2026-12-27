// Minimal DOM smoke test for both real renderers, without browser dependencies.
import assert from "node:assert/strict";
import fs from "node:fs";
class Element extends EventTarget {
  constructor(tag) {
    super(); this.tag = tag; this.className = ""; this.children = []; this.attributes = {}; this.dataset = {};
    this.style = { setProperty() {} };
    this.classList = { add: c => { this.className += " " + c; } };
  }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(k, v) { this.attributes[k] = v; }
  getAttribute(k) { return this.attributes[k]; }
  get textContent() { return this.children.map(c => c instanceof Element ? c.textContent : c).join(""); }
  querySelectorAll(selector) {
    const [cls, data] = selector.slice(1).split("[");
    const matches = c => c.className.split(/\s+/).includes(cls) && (!data || c.dataset.week);
    return this.children.filter(c => c instanceof Element).flatMap(c => [...(matches(c) ? [c] : []), ...c.querySelectorAll(selector)]);
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  getBoundingClientRect() { return { left: 0, right: 0 }; }
  click() { this.dispatchEvent(new Event("click")); }
}
globalThis.document = Object.assign(new EventTarget(), { createElement: tag => new Element(tag) });
globalThis.window = new EventTarget();
globalThis.localStorage = { getItem: () => null };
globalThis.requestAnimationFrame = () => {};
const { renderGameDay } = await import("../js/view.js");
const { renderTimeline } = await import("../js/timeline.js");
const league = JSON.parse(fs.readFileSync(new URL("../data/teams.json", import.meta.url)));
league.teamById = new Map(league.teams.map(t => [t.id, t]));
const games = [
  { id: "one", week: 16, home: "CHI", away: "GB", date: "2026-12-25", kickoff: "2026-12-25T12:00:00-06:00", network: "Netflix" },
  { id: "two", week: 16, home: "MIN", away: "DET", date: "2026-12-26", kickoff: "2026-12-26T12:00:00-06:00" },
];
const season = { season: 2026, status: "in_progress", weeks: 18, games };
const root = new Element("div");
renderGameDay(root, league, season, new Date("2026-12-24T00:00:00Z"));
assert.deepEqual(root.querySelectorAll(".gd-network").map(n => n.textContent), ["Netflix", "TBD"]);
assert.match(root.querySelector(".gd-game").getAttribute("aria-label"), /Netflix/);
const timeline = renderTimeline(league, season, games, { canGameDay: true, teamIds: new Set(["CHI", "GB", "MIN", "DET"]), legend: false });
timeline.querySelector(".tl-gameday-switch").click();
assert.equal(timeline.querySelector(".tl-gameday-switch").getAttribute("aria-checked"), "true");
assert.deepEqual(timeline.querySelectorAll(".tl-network").map(n => n.textContent), ["Netflix", "TBD"]);
assert.equal(timeline.querySelectorAll(".kickoff-cell").length, 2);
assert.equal(timeline.querySelector(".holiday").className.includes("tl-game-when"), true);
timeline.querySelector(".tl-gameday-switch").click();
assert.equal(timeline.querySelector(".tl-gameday-switch").getAttribute("aria-checked"), "false");
assert.equal(timeline.querySelectorAll(".kickoff-cell").length, 0, "switch restores the original division-grouped grid");
assert.ok(timeline.querySelectorAll(".tl-team").length > 0);
console.log("✓ broadcast labels in weekly shortcut and chronological timeline; switch restores division grouping");
