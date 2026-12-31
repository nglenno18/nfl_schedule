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
    this.classList = { add: c => { if (!this.className.split(" ").includes(c)) this.className += " " + c; }, toggle: (c, active) => { this.className = this.className.split(" ").filter(n => n !== c).concat(active ? [c] : []).join(" "); } };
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
  cloneNode(deep) {
    const n = new Element(this.tagName); n.className = this.className; n.attributes = {...this.attributes};
    if (deep) n.append(...this.children.map(c => c instanceof Element ? c.cloneNode(true) : c));
    return n;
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
window.matchMedia = () => ({matches:true});
globalThis.cancelAnimationFrame = () => {};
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

const { initIntroduction, introductionLink, tourPreviewLink, placeCallout, placeThoughtBubble, TOUR_STEPS, HEADER_GUIDE } = await import("../js/intro.js");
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
// Thought bubbles must fit the viewport and leave the selected pin uncovered,
// including small phone maps and edge pins. The bubble contains only the short script.
for (const [viewport, pin, size] of [
  [{width:320,height:282},{x:257,y:175,width:10,height:10},{width:236,height:96}],
  [{width:375,height:420},{x:160,y:155,width:12,height:12},{width:245,height:82}],
  [{width:375,height:420},{x:265,y:280,width:10,height:10},{width:245,height:104}],
  [{width:1280,height:480},{x:810,y:290,width:18,height:18},{width:250,height:80}],
  [{width:1280,height:480},{x:8,y:18,width:12,height:12},{width:250,height:86}],
  [{width:320,height:282},{x:302,y:250,width:9,height:9},{width:236,height:90}]
]) {
  const b = placeThoughtBubble(viewport,pin,size);
  assert.ok(b, "valid visible pin has a floating bubble");
  assert.ok(b.x>=0 && b.y>=0 && b.x+b.width<=viewport.width && b.y+b.height<=viewport.height, "bubble inside viewport");
  assert.ok(b.x+b.width<=pin.x || b.x>=pin.x+pin.width || b.y+b.height<=pin.y || b.y>=pin.y+pin.height, "bubble never covers its pin");
  assert.equal(b.height,size.height, "the entire short pitch fits without scrolling or clipping");
  assert.equal(b.dots.length,2);
  assert.ok(b.dots.every(d => d.x>=0 && d.y>=0 && d.x<=viewport.width && d.y<=viewport.height), "trail stays visible");
}
assert.equal(placeThoughtBubble({width:320,height:510},null,{width:300,height:250}),null);
assert.equal(placeThoughtBubble({width:320,height:260},{x:160,y:125,width:12,height:12},{width:250,height:160}),null,"never cap or clip a bubble to fit an impossible placement");
assert.equal(TOUR_STEPS.length, 8, "paired views share their slide");
assert.deepEqual(TOUR_STEPS.slice(-2).map(s=>s.preview),["stadium","game"]);
const storyPins = [{x:196,y:241,width:22,height:22},{x:298,y:336,width:22,height:22}];
const miami = placeThoughtBubble({width:390,height:608},storyPins[1],{width:184,height:135},storyPins,false,"MIA");
assert.ok(miami.x < 190 && miami.x+miami.width >= 190 && miami.x+miami.width < 230 && miami.y < 283 && miami.y+miami.height > 283,"cover Oklahoma and clear Tennessee");
const mahomes = placeThoughtBubble({width:390,height:606},storyPins[0],{width:248,height:80},storyPins,false,"KC");
assert.ok(mahomes.y > 298,"lower than the old Miami bubble");
const clearPin = {x:420,y:230,width:12,height:12};
const priorPin={x:480,y:242,width:18,height:18};
const clearBubble=placeThoughtBubble({width:1000,height:480},clearPin,{width:248,height:84},[priorPin]);
assert.ok(clearBubble,"a pin-safe alternative exists");
assert.ok(clearBubble.x+clearBubble.width<=priorPin.x || clearBubble.x>=priorPin.x+priorPin.width || clearBubble.y+clearBubble.height<=priorPin.y || clearBubble.y>=priorPin.y+priorPin.height,"Chicago's bubble must not hide the Kansas City pin");
const blocked={x:0,y:0,width:320,height:260};
assert.equal(placeThoughtBubble({width:320,height:260},{x:160,y:125,width:10,height:10},{width:200,height:80},[blocked]),null,"no fallback may cover a protected pin");
assert.deepEqual(TOUR_STEPS[0].text, [
  "Every stadium, every season.",
  "A visualization of the NFL Schedule, with a special focus on stadiums and locations.",
  "Ever thought to yourself, “Wow, I would love to see my team play in Miami”, but you never see that matchup on the schedule?",
  "“I want to see Patrick Mahomes at Arrowhead”, but the Chiefs aren't in your division?",
  "“We should go to Soldier Field before the Bears move to Indiana!”, but you're not sure when your team travels to Chicago?",
  "Well, now you know! With Stadium Season, every stadium is just a click away. Every potential matchup, every season, right at your fingertips. It's never too early to start a Game Plan!"
], "keep the original pitch verbatim except the approved Miami substitution");
assert.equal(TOUR_STEPS.filter(s => s.preview.startsWith("rotation")).length, 1);
assert.equal(TOUR_STEPS.at(-1).title, "Make it yours");
assert.deepEqual(TOUR_STEPS.slice(3,7).map(s=>s.preview),["picture","gameday-sort","teams","stadium"],"the Game Day timeline is its own current-season stop before the road-trip example");
assert.match(TOUR_STEPS.find(s=>s.preview==="gameday-sort").text.join(" "), /turn.*Game Day.*kickoff time.*division.grouped/i);
assert.match(HEADER_GUIDE.find(s=>s.id==="gameday").detail,/upcoming/i);
assert.match(TOUR_STEPS.find(s => s.preview === "rotation").text.join(" "), /division matchups.*Swipe or click the arrows/i);
assert.equal(TOUR_STEPS.filter(s => ["timeline", "game"].includes(s.preview)).length, 1);
assert.match(TOUR_STEPS.find(s => s.preview === "game").text.join(" "), /2027 and 2035.*why they play.*Game Plan/i);
assert.ok(TOUR_STEPS.every(s => s.preview && s.title && s.text.every(t => !/[()]/.test(t))), "Every step has real app preview and no parenthetical copy");
assert.match(tourPreviewLink("manifest-a"), /tour-preview=1&v=/);
assert.notEqual(tourPreviewLink("manifest-a"), tourPreviewLink("manifest-b"));
const mastLogo = document.createElement("svg"); mastLogo.className = "mark";
const originalQuery = document.querySelector;
document.querySelector = selector => selector === ".masthead .mark" ? mastLogo : originalQuery(selector);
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
assert.ok(script().querySelector(".intro-cover-logo"), "cover displays the existing masthead logo");
assert.equal(script().querySelector("h2").textContent, "Welcome to Stadium Season!");
assert.deepEqual(script().children.filter(n => n.tagName !== "svg").map(n => n.textContent), ["Welcome to Stadium Season!", "Every stadium, every season.", "A visualization of the NFL Schedule, with a special focus on stadiums and locations."], "welcome title and tagline occupy their own section");
assert.ok(!script().querySelector(".sf-toggle"), "welcome has no stadium card");
assert.equal(dialog().querySelector(".intro-stop-count").hidden, true, "no stadium counter on the welcome section");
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
assert.equal(frame.contentWindow.messages.at(-1).data.example, undefined, "unfiltered Packers map on welcome cover");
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
// Each original example is a guided popout with its real stadium card.
const narration = script().children.filter(n => n.tagName === "p").map(n => n.textContent);
const examples = [
  ["MIA", "Hard Rock Stadium", 2, 3],
  ["KC", "GEHA Field at Arrowhead Stadium", 3, 4],
  ["CHI", "Soldier Field", 4, 5],
];
for (const [i, [team, name, start, end]] of examples.entries()) {
  click("Next ›");
  await wait();
  const msg = frame.contentWindow.messages.findLast(m => m.data.type === "stadium-tour-step").data;
  assert.equal(msg.step, "welcome");
  assert.equal(msg.example, team);
  assert.equal(dialog().querySelector(".intro-counter").textContent, "1 of 8");
  assert.equal(dialog().querySelector(".intro-stop-count").textContent, `Stadium ${i+1} of 3`);
  assert.equal(dialog().querySelector(".intro-stop-count").hidden, false);
  assert.ok(!script().textContent.includes("Welcome to Stadium Season!"), "heading does not repeat on a stadium stop");
  assert.ok(frame.className.includes("intro-preview-locked"));
  assert.equal(frame.getAttribute("tabindex"), "-1");
  const bubble = dialog().querySelector(".intro-thought");
  assert.ok(bubble && !bubble.hidden, "a separate thought bubble is visible");
  assert.equal(bubble.textContent, TOUR_STEPS[0].text.slice(start,end).join(""), "only the individual example belongs inside the thought bubble");
  assert.match(bubble.querySelector("em")?.textContent ?? "", /^“.*”$/, "only the original quote is emphasized");
  assert.equal(bubble.querySelectorAll("button").length, 0, "navigation must stay in the pinned bottom panel");
  assert.equal(bubble.querySelector(".sf-toggle"), null, "stadium facts must not be inside the thought bubble");
  narration.push(bubble.textContent);
  if (team === "CHI") {
    assert.ok(script().textContent.includes(TOUR_STEPS[0].text[5]), "concluding paragraph remains in the bottom panel");
    assert.equal(script().children[0],script().querySelector(".intro-conclusion"),"closing pitch precedes the stadium card");
    narration.push(TOUR_STEPS[0].text[5]);
  }
  const card = script().querySelector(".sf-toggle");
  assert.ok(card, "real stadium card in pinned bottom panel");
  assert.ok(card.textContent.includes(name));
  assert.match(card.textContent, /seats/);
  card.open = true;
  card.dispatchEvent(new Event("toggle"));
  assert.ok(card.querySelector(".sf-card"), "exact expanded stadium facts card");
  assert.match(card.textContent, /Avg. ticket price/);
  card.open = false;
  card.dispatchEvent(new Event("toggle"));
  message(frame.contentWindow, {type:"stadium-tour-result", request:msg.request, rect:hit, anchorRect:{x:150+i*55,y:190+i*40,width:12,height:12}, matchup:"Packers at " + name + " · upcoming games"});
  assert.equal(script().querySelector(".intro-matchup").textContent, "Packers at " + name + " · upcoming games");
  assert.ok(!dialog().querySelector(".intro-popup").className.includes("intro-thought"));
  assert.ok(bubble.className.includes("intro-anchored"));
  assert.ok(dialog().querySelector(".intro-content").className.includes("docked"), "stadium facts and navigation stay docked beneath the map");
  assert.ok(dialog().querySelector(".intro-popup").querySelectorAll("button").includes(findButton("Back")));
  assert.ok(dialog().querySelector(".intro-popup").querySelectorAll("button").includes(findButton(team === "CHI" ? "Start tour" : "Next ›")));
  assert.equal(dialog().querySelector(".intro-thought-trail").hidden,false);
  assert.equal(dialog().querySelectorAll(".intro-thought-dot").length,2);
  const trail = dialog().querySelector(".intro-thought-trail");
  const firstDot=trail.querySelector(".intro-thought-dot");
  const firstLeft=firstDot.style.left;
  message(frame.contentWindow, {type:"stadium-tour-target", request:msg.request, rect:hit, anchorRect:{x:220+i*55,y:215+i*40,width:12,height:12}});
  assert.notEqual(firstDot.style.left,firstLeft,"thought trail follows a moved real anchor");
  message(frame.contentWindow, {type:"stadium-tour-target", request:msg.request, rect:hit, anchorRect:null});
  assert.equal(trail.hidden,true,"no made-up trail for an unavailable pin");
  if (team === "CHI") {
    // Actual rectangles from both pins; the full quote stays in the map.
    message(frame.contentWindow,{type:"stadium-tour-target",request:msg.request,rect:hit,
      anchorRect:{x:570,y:250,width:12,height:12},protectedRects:[{x:480,y:270,width:18,height:18},{x:570,y:250,width:12,height:12}]});
    assert.equal(bubble.hidden,false);
    assert.ok(bubble.className.includes("intro-anchored"));
    assert.ok(parseFloat(bubble.style.left)+bubble.offsetWidth < 480, "Chicago story stays on the west side of both pins");
    assert.equal(script().querySelector(".intro-thought-fallback"),null);
    assert.ok(!script().textContent.includes(TOUR_STEPS[0].text[4]), "the quote never appears in the pinned card");
    assert.equal(trail.hidden,false);
  }

}
assert.deepEqual(narration, TOUR_STEPS[0].text);
click("Back"); click("Back"); click("Back");
assert.deepEqual(script().children.filter(n => n.tagName !== "svg").map(n => n.textContent), ["Welcome to Stadium Season!", "Every stadium, every season.", "A visualization of the NFL Schedule, with a special focus on stadiums and locations."]);
assert.equal(frame.contentWindow.messages.at(-1).data.example, undefined);
assert.equal(findButton("Back").disabled, true);
assert.equal(dialog().querySelector(".intro-thought-trail").hidden,true,"thought trail disappears on cover");
assert.equal(dialog().querySelector(".intro-thought").hidden,true,"thought bubble disappears on cover");
click("Next ›"); click("Next ›"); click("Next ›");
click("Back");
assert.equal(frame.contentWindow.messages.at(-1).data.example, "KC");
click("Next ›");
assert.equal(frame.contentWindow.messages.at(-1).data.example, "CHI");
click("Start tour");
assert.equal(frame.contentWindow.messages.at(-1).data.step, "signin");
assert.ok(frame.className.includes("intro-preview-locked"), "Google preview locked");
assert.equal(frame.getAttribute("tabindex"), "-1");
assert.deepEqual(HEADER_GUIDE.map(x => x.label), ["Sign in", "Game Day", "Division rotation", "Playoff standings"]);
assert.equal(script().querySelector("h2").textContent, "Your starting lineup");
assert.equal(script().querySelectorAll(".intro-guide-item").length, 4, "all four controls explained on one slide");
const signinReq = frame.contentWindow.messages.at(-1).data.request;
const headerRects = [
  {id:"signin",rect:{x:800,y:20,width:100,height:30}},
  {id:"gameday",rect:{x:30,y:90,width:900,height:40}},
  {id:"rotation",rect:{x:650,y:150,width:130,height:35}},
  {id:"playoffs",rect:{x:790,y:150,width:140,height:35}}
];
message(frame.contentWindow, {type:"stadium-tour-result", request:signinReq, rect:{x:30,y:20,width:900,height:165}, highlights:headerRects});
assert.equal(spot.querySelectorAll(".intro-guide-ring").filter(n => !n.hidden).length, 4, "four distinct control outlines");
message(frame.contentWindow, {type:"stadium-tour-target", request:signinReq, rect:{x:30,y:20,width:900,height:165}, highlights:headerRects.slice(0,3)});
assert.equal(spot.querySelectorAll(".intro-guide-ring").filter(n => !n.hidden).length, 3, "unavailable playoff control is not falsely highlighted");
click("Back");
assert.equal(spot.querySelectorAll(".intro-guide-ring").filter(n => !n.hidden).length, 0, "header outlines cleared on back");
assert.equal(frame.contentWindow.messages.at(-1).data.step, "welcome");
assert.equal(frame.contentWindow.messages.at(-1).data.example, "CHI");

for (let i=1; i<TOUR_STEPS.length; i++) {
  click(i === 1 ? "Start tour" : "Next");
  if (i === 1) { assert.equal(script().querySelector("h2").textContent, TOUR_STEPS[i].title); assert.ok(script().textContent.includes(TOUR_STEPS[i].text[0])); }
  else if (i === 3) {
    const request = frame.contentWindow.messages.at(-1).data.request;
    message(frame.contentWindow, {type:"stadium-tour-result", request, chart:true});
    click("Next");
    assert.equal(frame.contentWindow.messages.at(-1).data.type, "stadium-tour-chart");
    assert.equal(dialog().querySelector(".intro-counter").textContent,"4 of 8");
    message(frame.contentWindow, {type:"stadium-tour-chart-shown", request});
    assert.match(script().textContent,/Who should you root for/);
    click("Next");
    assert.equal(dialog().querySelector(".intro-counter").textContent,"5 of 8");
    click("Back");
    const revisit = frame.contentWindow.messages.at(-1).data.request;
    assert.match(script().textContent,/Your Playoff Picture/);
    message(frame.contentWindow, {type:"stadium-tour-result", request:revisit, chart:true});
    message(frame.contentWindow, {type:"stadium-tour-chart-shown", request:revisit});
    assert.match(script().textContent,/Who should you root for/);
    click("Next");
    assert.equal(dialog().querySelector(".intro-counter").textContent,"5 of 8","manual scroll needs no extra Next");
    click("Back");
    const early = frame.contentWindow.messages.at(-1).data.request;
    click("Next");
    message(frame.contentWindow, {type:"stadium-tour-result", request:early, chart:true});
    assert.equal(frame.contentWindow.messages.at(-1).data.type,"stadium-tour-chart","early Next scrolls once data arrives without recentering");
    click("Back");
    message(frame.contentWindow, {type:"stadium-tour-chart-shown", request:early});
    assert.equal(dialog().querySelector(".intro-counter").textContent,"3 of 8");
    click("Next");
    message(frame.contentWindow, {type:"stadium-tour-result", request:frame.contentWindow.messages.at(-1).data.request, chart:false});
    continue;
  } else if (i === 5 || i === 6) {
    const actions = script().querySelectorAll(".intro-plan-action");
    assert.equal(actions.length,2);
    actions[1].click();
    assert.equal(frame.contentWindow.messages.at(-1).data.step,i === 5 ? "map" : "stadium-list");
    assert.equal(dialog().querySelector(".intro-counter").textContent,`${i+1} of 8`);
    actions[0].click();
  } else if (i === TOUR_STEPS.length-1) {
    assert.equal(script().querySelector("h2").textContent,"Make it yours");
    const actions=script().querySelectorAll(".intro-plan-action");
    assert.equal(actions.length,4,"all four features accessible in one slide");
    assert.deepEqual(actions.map(n=>n.textContent),["Add a matchup","View Game Plan","Share Game Plan","My Visits"]);
    const finalCount=dialog().querySelector(".intro-counter").textContent;
    for (const [index,command] of ["game","plan","share","visits"].entries()) {
      actions[index].click();
      assert.equal(frame.contentWindow.messages.at(-1).data.step,command);
      assert.equal(dialog().querySelector(".intro-counter").textContent,finalCount,"feature selection is not a new slide");
      assert.equal(actions[index].getAttribute("aria-pressed"),"true");
    }
    actions[0].click();
  } else assert.deepEqual(script().children.map(n => n.textContent), [TOUR_STEPS[i].title, ...TOUR_STEPS[i].text]);
  assert.equal(frame.className.includes("intro-preview-locked"), i === 1);
  if (TOUR_STEPS[i].preview) assert.equal(frame.contentWindow.messages.at(-1).data.step, TOUR_STEPS[i].preview);
}
click("Back"); assert.equal(frame.contentWindow.messages.at(-1).data.step, "stadium");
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
const { TOUR_COMMANDS, selectTourTeam, upcomingDenverGames, gamePlanTourText, welcomeExampleView, chooseTourPlayoffTeam, welcomeMatchupSummary, gameDayTourView } = await import("../js/tour-preview.js");
assert.deepEqual([...TOUR_COMMANDS], TOUR_STEPS.flatMap(s => s.actions?.map(a => a.command) ?? [s.preview]));
// The decorative pass must use the new map's actual pin positions instead
// of previous viewport coordinates; a missing pin must never create a fake one.
const { presentWelcomeFootball } = await import("../js/tour-preview.js");
assert.equal(typeof presentWelcomeFootball, "function", "welcome football renderer exists");
const footballMap = document.createElementNS("http://www.w3.org/2000/svg", "svg");
for (const [key, transform] of [["MIA","translate(700 430)"],["KC","translate(420 220)"],["CHI","translate(520 120)"]]) {
  const pin = document.createElementNS("http://www.w3.org/2000/svg", "g");
  pin.setAttribute("class","pin"); pin.setAttribute("data-key",key); pin.setAttribute("transform",transform);
  footballMap.append(pin);
}
const ball = () => footballMap.querySelector(".tour-football");
const motion = () => ball()?.querySelector("animateMotion");
presentWelcomeFootball(footballMap, null, "MIA", false);
assert.equal(ball().getAttribute("transform"),"translate(700 453)","ball starts just below Miami instead of covering its pin");
assert.equal(motion(),null,"first destination rests without a fictional pass origin");
assert.equal(ball().getAttribute("aria-hidden"),"true","decoration is not announced");
assert.equal(ball().getAttribute("pointer-events"),"none","never blocks a pin");
presentWelcomeFootball(footballMap,"MIA","KC",false);
assert.equal(footballMap.querySelectorAll(".tour-football").length,1);
assert.equal(ball().getAttribute("transform"),"translate(420 243)");
assert.match(motion().getAttribute("path"),/^M 280 210 Q .* 0 0$/,"Miami to KC arc starts at the actual previous pin and ends at KC");
presentWelcomeFootball(footballMap,"KC","CHI",false);
assert.equal(ball().getAttribute("transform"),"translate(520 143)");
assert.match(motion().getAttribute("path"),/^M -100 100 Q .* 0 0$/,"KC to Chicago arc");
presentWelcomeFootball(footballMap,"CHI","KC",false);
assert.match(motion().getAttribute("path"),/^M 100 -100 Q .* 0 0$/,"Back reverses the pass");
presentWelcomeFootball(footballMap,"KC","CHI",true);
assert.equal(ball().getAttribute("transform"),"translate(520 143)");
assert.equal(motion(),null,"reduced motion snaps to the destination");
presentWelcomeFootball(footballMap,"MISSING","KC",false);
assert.equal(motion(),null,"missing origin shows a stationary ball");
presentWelcomeFootball(footballMap,"KC","MISSING",false);
assert.equal(ball(),null,"no destination means no ball");
presentWelcomeFootball(footballMap,null,"MIA",false);
presentWelcomeFootball(footballMap,"MIA",null,false);
assert.equal(ball(),null,"cover and later steps clear the ball");

assert.equal(typeof upcomingDenverGames, "function");
const sortView = gameDayTourView(2026);
assert.deepEqual(sortView.years,[2026],"Game Day sorting must open the actual current season, not projected years");
assert.equal(sortView.teams.size,0,"All teams exposes the real multi-team Game Day switch");
assert.equal(sortView.at.size,0);
assert.equal(sortView.vs.size,0);
assert.equal(sortView.current,true);
assert.deepEqual(gameDayTourView(2030).years,[2030],"use the app current year, not a frozen demo season");
const liveOdds = (gb,other) => new Map([["GB",{alive:gb>0,playoffs:gb}],["CHI",{alive:other>0,playoffs:other}],["SEA",{alive:true,playoffs:.76}],["NO",{alive:false,playoffs:0}]]);
assert.equal(chooseTourPlayoffTeam(liveOdds(.37,.48)), "GB", "prefer Packers in a real unsettled race");
assert.equal(chooseTourPlayoffTeam(liveOdds(1,.48)), "CHI", "choose a competitive contender when Packers clinched");
assert.equal(chooseTourPlayoffTeam(liveOdds(0,.48)), "CHI", "skip eliminated Packers");
assert.equal(chooseTourPlayoffTeam(new Map([["GB",{alive:true,playoffs:.9998}],["CHI",{alive:false,playoffs:0}]])), null, "do not fake a race when none exists");
// Resolve real stadium keys from league data for all three opening destinations.
const exampleYears = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];
for (const [id, stadium, key] of [["MIA", "Hard Rock Stadium", "MIA"], ["KC", "GEHA Field at Arrowhead Stadium", "KC"], ["CHI", "Soldier Field", "CHI"]]) {
  const selected = welcomeExampleView(league, exampleYears, id);
  assert.deepEqual([...selected.view.at], [key], stadium);
  assert.equal(selected.stadium, stadium);
  assert.deepEqual([...selected.view.teams], ["GB"], "Green Bay is the base team for all opening stops");
  assert.deepEqual(selected.view.years, exampleYears.slice(0, 7));
  assert.equal(selected.view.vs.size, 0);
}
const sample = [
  {season:2027, seasonStatus:"projected", away:"GB", home:"KC"},
  {season:2029, seasonStatus:"projected", away:"GB", home:{division:"AFC-W",finish:2}},
  {season:2030, seasonStatus:"projected", away:"KC", home:"GB"},
  {season:2031, seasonStatus:"projected", away:"GB", home:"KC", venue:{name:"Neutral field"}},
  {season:2032, seasonStatus:"projected", away:"GB", home:"KC",result:{away:17,home:14}},
  {season:2033, seasonStatus:"projected", away:"GB", home:"KC"}
];
assert.equal(welcomeMatchupSummary(league, sample, welcomeExampleView(league, exampleYears, "KC")), "Packers @ Chiefs · 2027 projected · 2029 possible by standings");
assert.equal(welcomeMatchupSummary(league, [], welcomeExampleView(league, exampleYears, "MIA")), "Packers @ Dolphins · No upcoming matchups through 2032");
assert.equal(welcomeExampleView(league, exampleYears, "LAC"), null, "old LA stop is no longer a demo destination");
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

// Actual season files: all three standings-based opponents and future recurrences.
const { pairings, rotationHistory, laterPairings, seasonBody, openRotation } = await import("../js/rotation.js");
const seasons = [2026,2027,2028,2029,2030].map(y => JSON.parse(readFileSync(new URL(`../data/seasons/${y}.json`, import.meta.url))));
const p = pairings(league, seasons[0]);
assert.equal(p.conference_rotation.length, 4);
assert.equal(p.interconference_rotation.length, 4);
assert.equal(p.conference_standings.length, 8);
assert.equal(p.interconference_17th.length, 4);
for (const d of league.divisions) {
  assert.equal(p.conference_standings.filter(r => r.x.id === d.id).length, 1);
  assert.equal(p.conference_standings.filter(r => r.y.id === d.id).length, 1);
  assert.equal(p.interconference_17th.filter(r => r.x.id === d.id || r.y.id === d.id).length, 1);
}
const history = rotationHistory(league, seasons);
const later = (kind,a,b) => laterPairings(history,kind,league.divisionById.get(a),league.divisionById.get(b),2026);
assert.deepEqual(later("conference_rotation","NFC-N","NFC-S").map(r=>r.year), [2029]);
assert.deepEqual(later("interconference_rotation","NFC-N","AFC-E").map(r=>r.year), [2030]);
assert.deepEqual(later("conference_standings","NFC-N","NFC-E").map(r=>[r.year,r.host.id]), [[2027,"NFC-N"],[2029,"NFC-E"],[2030,"NFC-E"]]);
assert.deepEqual(later("interconference_17th","NFC-N","AFC-S").map(r=>[r.year,r.host.id]), [[2030,"AFC-S"]]);
const rotation = seasonBody(league,seasons[0],"NFC-N",history);
assert.ok(!rotation.querySelector(".rot-formula"), "no big formula box");
assert.match(rotation.textContent, /Division rivals · 6 games/);
assert.ok(rotation.querySelectorAll(".pr-group").every(group => group.querySelector("p").textContent.length <= 155), "explanations are concise");
assert.match(rotation.textContent, /Same-conference standings/);
assert.match(rotation.querySelector(".rot-standings-description").textContent, /two remaining divisions/);
assert.match(rotation.textContent, /one home and one away/i);
assert.match(rotation.textContent, /2029/);
assert.match(rotation.textContent, /AFC South hosts: 2030/);
console.log("All three standings-based opponents and real future division pairings passed.");

// The real dialog loads the whole available history and preserves annual navigation.
const entries = JSON.parse(readFileSync(new URL("../data/seasons/index.json", import.meta.url))).seasons;
const allSeasons = entries.map(e => JSON.parse(readFileSync(new URL(`../data/seasons/${e.file}`, import.meta.url))));
// Use the real 2026 season file and the same cached league simulation as the
// actual standings UI. Assert the selected team is a modeled contender.
const { activePlayoffOdds } = await import("../js/playoff-league.js");
const activeSeason = allSeasons.find(s => s.status === "in_progress");
if (activeSeason) {
  const pending = activePlayoffOdds(league,activeSeason);
  if (pending) {
    assert.equal(activePlayoffOdds(league,activeSeason),pending,"reuse real simulation across playoff slides");
    const odds=await pending, chosen=chooseTourPlayoffTeam(odds);
    const gb=odds.get("GB");
    if (gb.alive && gb.playoffs>0 && gb.playoffs<.9995) assert.equal(chosen,"GB");
    if (chosen) assert.ok(odds.get(chosen).alive && odds.get(chosen).playoffs>0 && odds.get(chosen).playoffs<.9995);
    console.log("Live playoff demo selection:",chosen ?? "no active contender", "Packers", gb.playoffs, "chosen",chosen ? odds.get(chosen).playoffs : null);
  }
}
assert.equal(activePlayoffOdds(league,allSeasons.find(s=>s.status==="final")),null,"no fabricated odds for completed seasons");
for (const [destination, year] of [["MIA",2030],["KC",2027],["CHI",2027]]) {
  const { view } = welcomeExampleView(league, exampleYears, destination);
  const matching = allSeasons.find(s => s.season === year).games.some(g => view.teams.has(g.away) && view.at.has(g.home));
  assert.ok(matching, `Packers demo displays a real projected ${year} trip to ${destination}`);
}
for (const season of allSeasons) {
  const pairs = pairings(league, season);
  assert.equal(pairs.conference_standings.length, 8, String(season.season));
  assert.equal(pairs.interconference_17th.length, 4, String(season.season));
  for (const d of league.divisions) {
    assert.equal(pairs.conference_standings.filter(r => r.x.id === d.id).length, 1);
    assert.equal(pairs.conference_standings.filter(r => r.y.id === d.id).length, 1);
  }
}
await openRotation(league, 2026, "NFC-N", {focusStandings:true});
assert.match(document.querySelector(".rot-standings-description").textContent, /Same division rank in 2025/);
await wait();
const rot = document.querySelector(".rot-dialog");
assert.equal(rot.querySelector(".rot-year").textContent, "2026");
assert.match(rot.querySelector(".rot-body").textContent, new RegExp("through " + entries.at(-1).season));
assert.match(rot.querySelector(".rot-body").textContent, /2029.*2032/);
assert.ok(rot.querySelectorAll(".pr-next").some(row =>
  row.textContent.includes("NFC North hosts: 2027, 2032, 2033") &&
  row.textContent.includes("NFC East hosts: 2029, 2030, 2035, 2036")), "same-place rematches are grouped by host without dropping years");
rot.querySelectorAll(".rot-step")[1].click();
await wait();
assert.equal(rot.querySelector(".rot-year").textContent, "2027");
assert.match(rot.querySelector(".rot-status").textContent, /Projected/);
rot.querySelectorAll(".rot-step")[0].click();
await wait();
assert.equal(rot.querySelector(".rot-year").textContent, "2026");
rot.close();
assert.deepEqual([...storage], original);
console.log("Actual Division Rotation dialog, full available schedule horizon, year navigation, and storage isolation passed.");
