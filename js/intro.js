// The tour's transcript is the author's original text. Every preview is the
// ACTUAL app in an isolated frame, not a separately implemented imitation.
import { copyText } from "./backup.js";
import { loadLeague, loadFacts } from "./data.js";
import { allStadiums, homeKey } from "./stadiums.js";
import { factToggle } from "./facts.js";

const el = (tag, cls, ...children) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  for (const child of children) if (child != null) n.append(child);
  return n;
};
const button = (label, action, cls) => {
  const b = el("button", cls, label);
  b.type = "button";
  b.addEventListener("click", action);
  return b;
};

// One shared registry keeps the real app control IDs, numbered outlines, and
// guide copy in sync. The preview reports only controls that are actually visible.
export const HEADER_GUIDE = [
  { id: "signin", label: "Sign in", selector: "#account .acct-signin" },
  { id: "gameday", label: "Game Day", selector: "#game-day-shortcut > summary", detail: "See this week’s upcoming games and kickoff times." },
  { id: "rotation", label: "Division rotation", selector: "#rotation-open", detail: "Explore how future opponents are determined." },
  { id: "playoffs", label: "Playoff standings", selector: "#playoffs-open", detail: "Follow the playoff race and past brackets." }
];

// A dedicated welcome cover, then one guided stop per destination.
const WELCOME_PANELS = [
  { start: 0, end: 2 },
  { team: "MIA", start: 2, end: 3 },
  { team: "KC", start: 3, end: 4 },
  { team: "CHI", start: 4, end: 5 }
];

// Four optional focus controls on one slide, not additional tour stops.
const PLAN_GUIDE = [
  {command:"game", label:"Add a matchup"},
  {command:"plan", label:"View Game Plan", detail:"Some future opponents depend on where teams finish. Highlight a conditional matchup to see the four possible stadiums on the map."},
  {command:"share", label:"Share Game Plan", detail:"Send your Game Plan to friends. They can explore your games and choose which to save to their own Game Plan."},
  {command:"visits", label:"My Visits", detail:"Keep track of the stadiums you've visited. It's never too early to start your own Game Plan!"}
];

// Approved narration; review-only wording changes live in the design document.
export const TOUR_STEPS = [
  {
    "preview": "welcome",
    "title": "Welcome to Stadium Season!",
    "text": [
      "Every stadium, every season.",
      "A visualization of the NFL Schedule, with a special focus on stadiums and locations.",
      "Ever thought to yourself, “Wow, I would love to see my team play in Miami”, but you never see that matchup on the schedule?",
      "“I want to see Patrick Mahomes at Arrowhead”, but the Chiefs aren't in your division?",
      "“We should go to Soldier Field before the Bears move to Indiana!”, but you're not sure when your team travels to Chicago?",
      "Well, now you know! With Stadium Season, every stadium is just a click away. Every potential matchup, every season, right at your fingertips. It's never too early to start a Game Plan!"
    ]
  },
  {
    "preview": "signin",
    "title": "Your starting lineup",
    "text": [
      "Sign in with Google to keep your Game Plan and My Visits across your devices."
    ]
  },
  {
    "preview": "rotation",
    "title": "How the schedule works",
    "text": [
      "See all division matchups and learn why each type of matchup appears. Swipe or click the arrows to go from year to year and see how the divisions rotate. Rivalries jersey release and debut game information is planned for this section too."
    ]
  },
  {
    "preview": "picture",
    "title": "Your Playoff Picture",
    "text": [
      "Select any team in Playoff Standings to see what it needs to make the playoffs, win its division or earn the number one seed. Scroll down or tap Next to see how other games affect your team in the Cheer Chart."
    ]
  },
  {
    "preview": "gameday-sort",
    "title": "Game Day timeline",
    "text": [
      "Turn on the Game Day toggle to sort each week by day and kickoff time, including completed games. Turn it off to return to the division-grouped timeline."
    ]
  },
  {
    "preview": "teams",
    actions: [
      {command:"teams", label:"Choose a team"},
      {command:"map", label:"Find Denver", detail:"Tap Denver on the map to find future games at Mile High. Switch to Games vs this team to include home games against the Broncos, too."}
    ],
    "title": "Let's plan a trip",
    "text": [
      "Back on the home page, let's select the Bears and find out when they're next traveling to Denver."
    ]
  },
  {
    "preview": "stadium",
    actions: [
      {command:"stadium", label:"Stadium details"},
      {command:"stadium-list", label:"Stadium changes", detail:"Explore the stadiums and filter for upcoming renovations and replacements. Don't miss your chance to visit a stadium before it changes."}
    ],
    "title": "Get to know the stadium",
    "text": [
      "Explore the stadium's capacity, ratings, field material, roof, average ticket price estimates and planned renovations or replacements."
    ]
  },
  {
    "preview": "game",
    actions: PLAN_GUIDE,
    "title": "Make it yours",
    "text": [
      "The Bears are projected to travel to Denver in 2027 and 2035. Tap a matchup in the timeline to see why they play and how the NFL's scheduling rotation works. With a new Denver stadium planned for 2031, let's catch a game at the current Mile High. Favorite the Bears and add the 2027 game to your Game Plan."
    ]
  }
];

function setThoughtText(node, text) {
  node.replaceChildren(...text.split(/(“[^”]*”)/g).filter(Boolean).map(part =>
    part.startsWith("“") && part.endsWith("”") ? el("em","intro-quote",part) : part));
}

/** Public app path only; do not share the sender's URL state or lists. */
export const introductionLink = () => `${location.origin}${location.pathname}?intro=1`;
// All loaded asset stamps contribute to the iframe's cache key, so even a
// change to a different module or stylesheet obtains the current app document.
export function tourPreviewLink(manifest = (document.querySelector('script[type="importmap"]')?.textContent ?? "") +
  (document.querySelector('link[rel="stylesheet"]')?.getAttribute("href") ?? "")) {
  let version = 2166136261;
  for (const c of manifest) version = Math.imul(version ^ c.charCodeAt(0), 16777619);
  return `${location.origin}${location.pathname}?tour-preview=1&v=${(version >>> 0).toString(16)}`;
}

// Geometry in iframe viewport pixels. Prefer a nearby non-overlapping
// placement; if the viewport cannot fit both, dock the popup outside the frame.
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export function placeCallout(viewport, target, popup) {
  const { width: w, height: h } = viewport;
  const { width: pw, height: ph } = popup;
  const pad = 10, gap = 14;
  if (w < 650 || !target || ![w,h,pw,ph,target.x,target.y,target.width,target.height].every(Number.isFinite)
      || target.width <= 0 || target.height <= 0 || pw + 2*pad > w || ph + 2*pad > h) return { dock: true };
  const { x, y, width: tw, height: th } = target;
  const cx = clamp(x + (tw-pw)/2, pad, w-pw-pad);
  const cy = clamp(y + (th-ph)/2, pad, h-ph-pad);
  const choices = [
    { x: x+tw+gap, y: cy },
    { x: x-pw-gap, y: cy },
    { x: cx, y: y+th+gap },
    { x: cx, y: y-ph-gap }
  ];
  const fit = choices.find(p => p.x >= pad && p.y >= pad && p.x+pw <= w-pad && p.y+ph <= h-pad);
  return fit ? { ...fit, dock: false } : { dock: true };
}
// Place the short narration bubble in full, never on top of its pinned marker
// or the separate, docked stadium information. The map viewport excludes the card.
// Keep enough room between the narration and the westernmost story pin.
const westBubbleEdge = (pin, protectedPins) =>
  Math.min(pin.x, ...protectedPins.map(r => r.x)) - 12;
export function placeThoughtBubble(viewport, pin, popup, protectedPins = [], preferWest = false, team = null) {
  const {width:w,height:h} = viewport;
  const {width,height} = popup;
  const pad=8, gap=20;
  if (!pin || ![w,h,pin.x,pin.y,pin.width,pin.height,width,height].every(Number.isFinite)
      || pin.width <= 0 || pin.height <= 0 || width <= 0 || height <= 0
      || pin.x < 0 || pin.y < 0 || pin.x+pin.width > w || pin.y+pin.height > h
      || width+2*pad>w || height+2*pad>h) return null;
  const {x,y,width:pw,height:ph} = pin;
  const cx=x+pw/2, cy=y+ph/2;
  const horizontalX=clamp(cx-width/2,pad,w-width-pad);
  const verticalY=clamp(cy-height/2,pad,h-height-pad);
  const avoid = [pin, ...protectedPins].filter(r => r && [r.x,r.y,r.width,r.height].every(Number.isFinite));
  const fits = c => c.x>=pad && c.y>=pad && c.x+width<=w-pad && c.y+height<=h-pad &&
    avoid.every(r => c.x+width<=r.x || c.x>=r.x+r.width || c.y+height<=r.y || c.y>=r.y+r.height);
  const choices=[
    {side:"right",x:x+pw+gap,y:verticalY},
    {side:"left",x:x-gap-width,y:verticalY},
    {side:"above",x:horizontalX,y:y-gap-height},
    {side:"below",x:horizontalX,y:y+ph+gap}
  ];
  // Try the normal nearby sides first; on narrow maps slide the bubble along
  // the side until it clears *every* actual story pin, not just its destination.
  const xs = [pad,w-width-pad,...avoid.flatMap(r=>[r.x-width-4,r.x+r.width+4])].map(v=>clamp(v,pad,w-width-pad));
  const ys = [pad,h-height-pad,...avoid.flatMap(r=>[r.y-height-4,r.y+r.height+4])].map(v=>clamp(v,pad,h-height-pad));
  const alternatives = choices.flatMap(c => c.side==="above" || c.side==="below"
    ? xs.map(v=>({...c,x:v})) : ys.map(v=>({...c,y:v})))
    .sort((a,b)=>Math.hypot(a.x-horizontalX,a.y-verticalY)-Math.hypot(b.x-horizontalX,b.y-verticalY));
  const west = {side:"left",x:westBubbleEdge(pin,avoid)-width,y:verticalY};
  // Kansas City is the westernmost story pin. End the Miami thought just
  // west of it, over Oklahoma, with the trail pointing southeast to Miami.
  if (protectedPins.length >= 2) {
    const kc = protectedPins.reduce((a,b) => a.x < b.x ? a : b);
    const miami = protectedPins.reduce((a,b) => a.x > b.x ? a : b);
    const south = miami.y + miami.height/2;
    if (team === "MIA") {
      const north = kc.y + kc.height/2;
      choices.unshift({side:"left", x:kc.x-width, y:clamp(north+(south-north)*.32-height/2,pad,h-height-pad)});
    } else if (team === "KC") {
      choices.unshift({side:"below", x:horizontalX, y:Math.min(south+62,h-height-pad)});
    }
  }
  const b=(preferWest && fits(west) ? west : null) ?? choices.find(fits) ?? alternatives.find(fits);
  if (!b) return null;
  const edgeX=clamp(cx,b.x+Math.min(17,width/2),b.x+width-Math.min(17,width/2));
  const edgeY=clamp(cy,b.y+Math.min(17,height/2),b.y+height-Math.min(17,height/2));
  const ends={
    right:[{x:x+pw,y:cy},{x:b.x,y:edgeY}],
    left:[{x,y:cy},{x:b.x+width,y:edgeY}],
    above:[{x:cx,y},{x:edgeX,y:b.y+height}],
    below:[{x:cx,y:y+ph},{x:edgeX,y:b.y}]
  };
  const [a,z]=ends[b.side];
  return {...b,width,height,dots:[.22,.65].map(t=>({x:a.x+(z.x-a.x)*t,y:a.y+(z.y-a.y)*t}))};
}
function rectInView(rect, w, h, pad = 4) {
  if (!rect || ![rect.x,rect.y,rect.width,rect.height].every(Number.isFinite)) return null;
  const x = clamp(rect.x-pad,0,w), y = clamp(rect.y-pad,0,h);
  const r = clamp(rect.x+rect.width+pad,0,w), b = clamp(rect.y+rect.height+pad,0,h);
  return rect.width > 0 && rect.height > 0 && r>x && b>y ? {x,y,width:r-x,height:b-y} : null;
}
function setRect(node, x, y, w, h) {
  Object.assign(node.style, {left: x+"px",top: y+"px",width: Math.max(0,w)+"px",height: Math.max(0,h)+"px"});
}

function clearIntroductionFlag() {
  const params = new URLSearchParams(location.search);
  if (params.get("intro") !== "1") return;
  params.delete("intro");
  const query = params.toString();
  history.replaceState(history.state, "", location.pathname + (query ? "?" + query : "") + location.hash);
}

export function initIntroduction(trigger) {
  if (!trigger) return;
  trigger.disabled = false;
  const launch = () => openIntroduction(trigger);
  trigger.addEventListener("click", launch);
  return () => { if (new URLSearchParams(location.search).get("intro") === "1") launch(); };
}

export function openIntroduction(trigger) {
  if (document.querySelector(".intro-dialog[open]")) return;
  const dlg = el("dialog", "intro-dialog");
  dlg.setAttribute("aria-label", "Take the Tour");
  let step = 0, request = 0, ready = false, started = false, targetRect = null, docked = false;
  let welcomePanel = 0, anchorRect = null, guideHighlights = [], protectedRects = [];
  let activeAction = 0;
  let chartState = "none";
  const count = el("span", "intro-counter");
  const title = el("strong", "intro-title", "Take the Tour");
  const progress = el("progress", "intro-progress");
  progress.setAttribute("aria-label", "Tour progress");
  const script = el("div", "intro-script");
  script.tabIndex = 0;
  const frame = el("iframe", "intro-frame");
  frame.title = "Interactive Stadium Season preview";
  frame.setAttribute("sandbox", "allow-same-origin allow-scripts allow-forms");
  frame.setAttribute("loading", "eager");
  frame.setAttribute("allow", "clipboard-write");
  const frameStatus = el("p", "intro-frame-status");
  frameStatus.setAttribute("role", "status");
  const masks = Array.from({ length: 4 }, () => el("div", "intro-mask"));
  const ring = el("div", "intro-ring");
  const guideRings = HEADER_GUIDE.map((entry, i) => {
    const node = el("div", "intro-guide-ring", el("span", "intro-guide-number", String(i + 1)));
    node.hidden = true;
    return node;
  });
  const spotlight = el("div", "intro-spotlight", ...masks, ring, ...guideRings);
  spotlight.setAttribute("aria-hidden", "true");
  spotlight.hidden = true;
  const thoughtDots = [el("span", "intro-thought-dot"), el("span", "intro-thought-dot")];
  const thoughtTrail = el("div", "intro-thought-trail", ...thoughtDots);
  thoughtTrail.setAttribute("aria-hidden", "true");
  thoughtTrail.hidden = true;
  const thoughtBubble = el("div", "intro-thought");
  thoughtBubble.setAttribute("role", "note");
  thoughtBubble.setAttribute("aria-label", "Stadium story");
  thoughtBubble.setAttribute("aria-live", "polite");
  thoughtBubble.hidden = true;
  const preview = el("div", "intro-preview-frame", frame, spotlight, thoughtTrail, thoughtBubble);
  const content = el("div", "intro-content", preview);
  const close = button("×", () => dlg.close(), "intro-close");
  close.setAttribute("aria-label", "Close introduction");
  const back = button("Back", () => {
    if (step === 0) show(0, welcomePanel - 1);
    else show(step - 1, step === 1 ? WELCOME_PANELS.length - 1 : 0);
  }, "intro-secondary");
  const next = button("Next", () => {
    if (step === 0 && welcomePanel < WELCOME_PANELS.length - 1) show(0, welcomePanel + 1);
    else if (chartState === "loading") chartState = "queued";
    else if (chartState === "available") requestChart();
    else if (chartState !== "queued" && chartState !== "scrolling") {
      if (step === TOUR_STEPS.length - 1) dlg.close();
      else show(step + 1);
    }
  }, "intro-primary");

  const copiedStatus = el("p", "intro-copy-status");
  copiedStatus.setAttribute("role", "status");
  const copyField = el("textarea", "intro-copy-field");
  copyField.readOnly = true;
  copyField.spellcheck = false;
  copyField.rows = 2;
  copyField.setAttribute("aria-label", "Introduction link");
  const selectLink = button("Select link", () => {
    copyField.focus(); copyField.select(); copyField.setSelectionRange(0, copyField.value.length);
  }, "intro-secondary");
  const manual = el("div", "intro-copy-manual", copyField, selectLink);
  manual.hidden = true;
  const feedback = el("div", "intro-copy-feedback", copiedStatus, manual);
  feedback.hidden = true;
  const copy = button("Copy link", async () => {
    copy.disabled = true;
    copyField.value = introductionLink();
    feedback.hidden = false;
    manual.hidden = false;
    copiedStatus.textContent = "Copying introduction link…";
    const ok = await copyText(copyField.value, copyField);
    if (!dlg.open) return;
    copiedStatus.textContent = ok ? "Introduction link copied." : "Clipboard access was blocked. Select the link below to copy it manually.";
    manual.hidden = ok;
    copy.disabled = false;
    if (ok) copy.focus({ preventScroll: true });
  }, "intro-copy");
  copy.setAttribute("aria-label", "Copy introduction link");
  const stopCount = el("span", "intro-stop-count");
  const popup = el("div", "intro-popup", stopCount, script, frameStatus,
    el("div", "intro-footer", button("Exit tour", () => dlg.close(), "intro-skip"), el("div", "intro-nav", back, next)));
  popup.setAttribute("role", "region");
  popup.setAttribute("aria-label", "Tour instructions");
  content.append(popup);
  dlg.append(el("header", "intro-header", el("div", "intro-header-title", title, count),
    el("div", "intro-header-actions", copy, close)), progress, feedback, content);
  // Spotlight is decorative; the preview is intentionally read-only during
  // the opening and sign-in, but other steps keep their guided controls.
  function layout() {
    content.classList.toggle("docked", docked);
    const { width: w, height: h } = preview.getBoundingClientRect();
    const rect = rectInView(targetRect, w, h);
    spotlight.hidden = !rect;
    const headerGuide = TOUR_STEPS[step].preview === "signin";
    // On the interactive timeline stop, highlight the switch without dimming
    // the game grid the user is about to rearrange.
    spotlight.classList.toggle("intro-gameday-spotlight", TOUR_STEPS[step].preview === "gameday-sort");
    const thought = step === 0 && welcomePanel > 0;
    ring.hidden = headerGuide || thought;
    for (const [i, entry] of HEADER_GUIDE.entries()) {
      const control = headerGuide && rectInView(guideHighlights.find(hit => hit?.id === entry.id)?.rect, w, h, 1);
      guideRings[i].hidden = !control;
      if (control) setRect(guideRings[i], control.x, control.y, control.width, control.height);
    }
    if (rect) {
      const {x,y,width:tw,height:th} = rect;
      setRect(ring,x,y,tw,th);
      setRect(masks[0],0,0,w,y);
      setRect(masks[1],0,y,x,th);
      setRect(masks[2],x+tw,y,w-x-tw,th);
      setRect(masks[3],0,y+th,w,h-y-th);
    }
    thoughtTrail.hidden = true;
    thoughtBubble.hidden = !thought;
    thoughtBubble.classList.toggle("intro-anchored", false);
    if (thought) {
      // The stadium card and all controls are a separate, fixed bottom panel.
      // Only the one-sentence story floats above the map.
      docked = true;
      content.classList.toggle("docked", true);
      popup.style.left = popup.style.top = popup.style.maxHeight = "";
      const { width: mapWidth, height: mapHeight } = preview.getBoundingClientRect();
      const pin = rectInView(anchorRect, mapWidth, mapHeight, 1);
      const protectedPins = protectedRects.map(r=>rectInView(r,mapWidth,mapHeight,8)).filter(Boolean);
      const team = WELCOME_PANELS[welcomePanel].team;
      const preferWest = team === "CHI";
      const viewport = {width:mapWidth,height:mapHeight};
      // Wrap the whole Chicago thought to the space strictly west of both
      // Kansas City and Chicago, instead of moving it into the stadium card.
      // Recompute against the actual map on every viewport/pin change.
      const westWidth = pin && Math.floor(westBubbleEdge(pin,protectedPins)-8);
      const miamiWidth = Math.floor(Math.min(...protectedPins.map(r=>r.x))-8);
      const preferredWidth = team === "MIA" && protectedPins.length >= 2 && miamiWidth > 0
        ? miamiWidth+"px" : preferWest && westWidth > 0 ? westWidth+"px" : "";
      thoughtBubble.style.maxWidth = preferredWidth;
      let placement = placeThoughtBubble(viewport,pin,
        {width:thoughtBubble.offsetWidth,height:thoughtBubble.offsetHeight},protectedPins,preferWest,team);
      if (!placement && pin) {
        // Narrow phones can need more wrapping on the other two stops as
        // well. Try a smaller floating bubble, never a quote inside the card.
        for (const width of [Math.floor(mapWidth*.54),Math.floor(mapWidth*.44)]) {
          thoughtBubble.style.maxWidth = Math.min(westWidth > 0 && preferWest ? westWidth : width,width)+"px";
          placement = placeThoughtBubble(viewport,pin,
            {width:thoughtBubble.offsetWidth,height:thoughtBubble.offsetHeight},protectedPins,preferWest,team);
          if (placement) break;
        }
      }
      if (placement) {
        thoughtBubble.style.left = placement.x+"px";
        thoughtBubble.style.top = placement.y+"px";
        thoughtBubble.classList.toggle("intro-anchored", true);
        thoughtTrail.hidden = false;
        placement.dots.forEach((dot,i) => {
          const size=i===0 ? 6 : 10;
          setRect(thoughtDots[i],dot.x-size/2,dot.y-size/2,size,size);
        });
      } else {
        // While the iframe is loading/recentering, keep narration separate
        // from the card and on the west side for Chicago. No invented anchor.
        thoughtBubble.style.maxWidth = preferWest ? Math.max(0,Math.floor(mapWidth*.44))+"px" : "";
        thoughtBubble.style.left = (preferWest ? 8 : Math.max(8,(mapWidth-thoughtBubble.offsetWidth)/2))+"px";
        thoughtBubble.style.top = (pin && pin.y < mapHeight/2
          ? Math.max(8,mapHeight-thoughtBubble.offsetHeight-8) : 8)+"px";
      }
      return;
    }
    popup.style.maxHeight = "";
    // Keep a docking decision for this step: shrinking the frame must not
    // repeatedly switch between docked and floating layouts.
    const placement = placeCallout({width:w,height:h}, rectInView(anchorRect, w, h) ?? rect, {width:popup.offsetWidth,height:popup.offsetHeight});
    const newlyDocked = !docked && placement.dock;
    if (placement.dock) docked = true;
    content.classList.toggle("docked", docked);
    if (!docked) {
      popup.style.left = placement.x+"px";
      popup.style.top = placement.y+"px";
    } else {
      popup.style.left = "";
      popup.style.top = "";
    }
    // Expanding real stadium details can shrink a previously floating view.
    if (newlyDocked && ready && targetRect) recenter();
  }
  const recenter = () => frame.contentWindow?.postMessage({ type: "stadium-tour-recenter", request }, location.origin);
  const onResize = () => {
    docked = false;
    layout(); if (ready) recenter();
  };
  window.addEventListener("resize", onResize);
  let previewSize = "";
  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(() => {
    layout();
    const {width,height} = preview.getBoundingClientRect();
    const size = `${width}×${height}`;
    if (size !== previewSize && step === 0 && welcomePanel > 0 && ready && targetRect) recenter();
    previewSize = size;
  }) : null;
  observer?.observe(preview);
  observer?.observe(popup);
  observer?.observe(thoughtBubble);

  // Reuse the same stadium facts component as the app, with its native
  // expandable details and no storage key. Late responses cannot affect a new stop.
  async function renderWelcomeCard(slot, team, token) {
    try {
      const [league, facts] = await Promise.all([loadLeague(), loadFacts()]);
      if (!dlg.open || token !== request) return;
      const row = allStadiums(league).get(homeKey(league, team));
      const card = row && factToggle(league, facts, row, { title: true });
      slot.replaceChildren(card ?? el("p", "muted", "Stadium facts are not available."));
    } catch {
      if (dlg.open && token === request) slot.textContent = "Stadium facts could not load.";
    }
  }
  function requestChart() {
    chartState = "scrolling";
    frame.contentWindow.postMessage({type:"stadium-tour-chart", request}, location.origin);
  }
  function sendStep() {
    const command = TOUR_STEPS[step].actions?.[activeAction].command ?? TOUR_STEPS[step].preview;
    if (!command || !ready) return;
    frameStatus.textContent = "Opening the actual app…";
    const example = command === "welcome" ? WELCOME_PANELS[welcomePanel].team : undefined;
    frame.contentWindow.postMessage({ type: "stadium-tour-step", step: command, request, ...(example ? {example} : {}) }, location.origin);
  }
  function receive(e) {
    if (e.origin !== location.origin || e.source !== frame.contentWindow) return;
    if (e.data?.type === "stadium-tour-ready") { ready = true; sendStep(); }
    if (e.data?.request !== request) return;
    if (e.data.type === "stadium-tour-chart-shown" && chartState !== "none") {
      chartState = "none";
      if (e.data.unavailable) { show(step + 1); return; }
      script.replaceChildren(el("h2", null, "Who should you root for?"),
        el("p", null, "The Cheer Chart shows which other matchups will impact your team's playoff chances. Pick a winner and see what changes!"));
      script.scrollTop = 0;
      layout();
      return;
    }
    if (e.data.type === "stadium-tour-result") {
      if (TOUR_STEPS[step].preview === "picture") {
        const queued = chartState === "queued";
        chartState = e.data.chart ? "available" : "none";
        if (queued && !e.data.chart) { show(step + 1); return; }
        if (queued) requestChart();
      }
      frameStatus.textContent = e.data.message || "Tour changes are not saved.";
      if (step === 0 && welcomePanel > 0) {
        const result = script.querySelector(".intro-matchup");
        if (result) result.textContent = typeof e.data.matchup === "string" && e.data.matchup.length < 500
          ? e.data.matchup : "Upcoming matchups could not load.";
      }
      if (step !== 0 && TOUR_STEPS[step].preview !== "signin" && typeof e.data.text === "string" && e.data.text.length < 1000) {
        if (TOUR_STEPS[step].actions) {
          const detail = script.querySelector(".intro-plan-detail");
          if (detail) detail.textContent = e.data.text;
        } else script.replaceChildren(el("h2", null, TOUR_STEPS[step].title), el("p", null, e.data.text));
      }
    }
    if (e.data.type === "stadium-tour-result" || e.data.type === "stadium-tour-target") {
      targetRect = e.data.rect ?? null;
      guideHighlights = Array.isArray(e.data.highlights) ? e.data.highlights : [];
      anchorRect = e.data.anchorRect ?? null;
      protectedRects = Array.isArray(e.data.protectedRects) ? e.data.protectedRects : [];
      // The initial loading dock may become a floating callout once the
      // frame supplies a real target. Later scroll events keep docking stable.
      if (e.data.type === "stadium-tour-result" && !(step === 0 && welcomePanel > 0) && TOUR_STEPS[step].preview !== "picture") docked = false;
      layout();
      if (e.data.type === "stadium-tour-result" && chartState !== "scrolling") recenter();
    }
  }
  window.addEventListener("message", receive);

  function chooseAction(index) {
    activeAction = index;
    const guide = TOUR_STEPS[step].actions[index];
    for (const [i,b] of [...script.querySelectorAll(".intro-plan-action")].entries()) b.setAttribute("aria-pressed",String(i===index));
    const detail = script.querySelector(".intro-plan-detail");
    if (detail) detail.textContent = guide.detail ?? TOUR_STEPS[step].text[0];
    request++;
    targetRect = anchorRect = null;
    guideHighlights = [];
    docked = true;
    layout();
    sendStep();
  }

  function show(index, panel = 0) {
    step = Math.max(0, Math.min(index, TOUR_STEPS.length - 1));
    request++;
    const item = TOUR_STEPS[step];
    count.textContent = `${step + 1} of ${TOUR_STEPS.length}`;
    progress.max = TOUR_STEPS.length; progress.value = step + 1;
    welcomePanel = Math.max(0, Math.min(panel, WELCOME_PANELS.length - 1));
    back.disabled = step === 0 && welcomePanel === 0;
    next.textContent = step === TOUR_STEPS.length - 1 ? "Start exploring"
      : step === 0 ? welcomePanel === WELCOME_PANELS.length - 1 ? "Start tour" : "Next ›" : "Next";
    const welcomeCover = step === 0 && welcomePanel === 0;
    stopCount.hidden = step !== 0 || welcomeCover;
    stopCount.textContent = stopCount.hidden ? "" : `Stadium ${welcomePanel} of ${WELCOME_PANELS.length - 1}`;
    const locked = step === 0 || item.preview === "signin";
    frame.classList.toggle("intro-preview-locked", locked);
    frame.setAttribute("tabindex", locked ? "-1" : "0");
    popup.classList.toggle("intro-welcome", step === 0);
    popup.classList.toggle("intro-cover", welcomeCover);
    const stadiumStop = step === 0 && !welcomeCover;
    popup.classList.toggle("intro-example-panel", stadiumStop);
    thoughtBubble.hidden = !stadiumStop;
    thoughtBubble.textContent = "";
    thoughtBubble.style.maxWidth = "";
    activeAction = 0;
    chartState = item.preview === "picture" ? "loading" : "none";
    popup.classList.toggle("intro-header-guide", item.preview === "signin");
    if (step === 0) {
      const { team, start, end } = WELCOME_PANELS[welcomePanel];
      const paragraphs = item.text.slice(start,end).map(text => el("p", null, text));
      if (welcomeCover) {
        const logo = document.querySelector(".masthead .mark")?.cloneNode(true);
        if (logo) { logo.setAttribute("class", "intro-cover-logo"); logo.setAttribute("aria-hidden", "true"); }
        const heading = el("h2", null, el("span", "intro-cover-welcome", "Welcome to "), el("span", "intro-cover-name", "Stadium Season!"));
        script.replaceChildren(...(logo ? [logo] : []), heading, ...paragraphs);
      } else {
        const slot = el("div", "intro-stadium-card sf-picked", el("p", "muted", "Loading stadium facts…"));
        setThoughtText(thoughtBubble,item.text.slice(start,end).join(" "));
        const matchup = el("p", "intro-matchup", "Loading upcoming matchups…");
        const conclusion = team === "CHI" ? el("p", "intro-conclusion", item.text[5]) : null;
        script.replaceChildren(...(conclusion ? [conclusion] : []), slot, matchup);
        renderWelcomeCard(slot, team, request);
      }
    } else if (item.preview === "signin") {
      const items = HEADER_GUIDE.map((entry, i) => {
        const number = el("span", "intro-guide-key", String(i + 1));
        number.setAttribute("aria-hidden", "true");
        return el("li", "intro-guide-item", number,
          el("div", null, el("strong", null, entry.label), el("span", "intro-guide-detail", entry.detail ?? item.text[0])));
      });
      script.replaceChildren(el("h2", null, item.title), el("ol", "intro-guide-list", ...items));
    } else if (item.actions) {
      const actions = item.actions.map((entry,i)=>{
        const b = button(entry.label,()=>chooseAction(i),"intro-plan-action");
        b.setAttribute("aria-pressed",String(i===0));
        return b;
      });
      script.replaceChildren(el("h2",null,item.title),el("div","intro-plan-actions",...actions),
        el("p","intro-plan-detail",item.text[0]));
    } else {
      script.replaceChildren(el("h2", null, item.title), ...item.text.map(text => el("p", null, text)));
    }
    script.scrollTop = 0;
    targetRect = anchorRect = null;
    guideHighlights = [];
    protectedRects = [];
    docked = true;
    popup.style.maxHeight = "";
    layout();
    if (item.preview) {
      frameStatus.textContent = "Loading the actual app…";
      if (!started) { started = true; frame.src = tourPreviewLink(); }
      else sendStep();
    }
    script.focus({ preventScroll: true });
  }
  dlg.addEventListener("close", () => {
    window.removeEventListener("message", receive);
    window.removeEventListener("resize", onResize);
    observer?.disconnect();
    frame.remove();
    dlg.remove();
    clearIntroductionFlag();
    if (!document.querySelector("dialog[open]")) trigger?.focus({ preventScroll: true });
  });
  document.body.append(dlg);
  dlg.showModal();
  show(0);
}
