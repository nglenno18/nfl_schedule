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
  { id: "gameday", label: "Game Day", selector: "#game-day-shortcut > summary", detail: "See upcoming games and kickoff times." },
  { id: "rotation", label: "Division rotation", selector: "#rotation-open", detail: "Explore how future opponents are determined." },
  { id: "playoffs", label: "Playoff standings", selector: "#playoffs-open", detail: "Follow the playoff race and past brackets." }
];

// A dedicated welcome cover, then one guided stop per destination.
const WELCOME_PANELS = [
  { start: 0, end: 1 },
  { team: "MIA", start: 1, end: 3 },
  { team: "KC", start: 3, end: 4 },
  { team: "CHI", start: 4, end: 6 }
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
    "title": "Make it yours",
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
      "Select any team in Playoff Standings to see what it needs to make the playoffs, win its division or earn the number one seed. Return to All teams and swipe between seasons to see past playoff brackets."
    ]
  },
  {
    "preview": "cheer",
    "title": "Who should you root for?",
    "text": [
      "The Cheer Chart shows which other matchups will impact your team's playoff chances. Pick a winner and see what changes!"
    ]
  },
  {
    "preview": "teams",
    "title": "Let's plan a trip",
    "text": [
      "Back on the home page, let's select the Bears and find out when they're next traveling to Denver."
    ]
  },
  {
    "preview": "map",
    "title": "Pick a destination",
    "text": [
      "Tap Denver on the map to find future games at Mile High. Switch to Games vs this team to include home games against the Broncos, too."
    ]
  },
  {
    "preview": "stadium",
    "title": "Get to know the stadium",
    "text": [
      "Explore the stadium's capacity, ratings, field material, roof, average ticket price estimates and planned renovations or replacements."
    ]
  },
  {
    "preview": "game",
    "title": "Find a matchup and make a Game Plan",
    "text": [
      "The Bears are projected to travel to Denver in 2027 and 2035. Tap a matchup in the timeline to see why they play and how the NFL's scheduling rotation works. With a new Denver stadium planned for 2031, let's catch a game at the current Mile High. Favorite the Bears and add the 2027 game to your Game Plan."
    ]
  },
  {
    "preview": "plan",
    "title": "Even the undecided matchups",
    "text": [
      "Some future opponents depend on where teams finish in their divisions. Highlight one of these games and see all four potential destinations on the map."
    ]
  },
  {
    "preview": "share",
    "title": "Bring your friends",
    "text": [
      "Send your Game Plan to friends. They can explore your games and choose which ones to save to their own Game Plan."
    ]
  },
  {
    "preview": "stadium-list",
    "title": "See what's changing",
    "text": [
      "Explore the stadiums and filter for upcoming renovations and replacements. Don't miss your chance to visit a stadium before it changes."
    ]
  },
  {
    "preview": "visits",
    "title": "Every stadium, every season",
    "text": [
      "Keep track of the stadiums you've visited. I've already found games I didn't clock and stadiums I didn't know were changing. Time to start your own Game Plan!"
    ]
  }
];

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
// A thought bubble can sit above/below the pin even on a narrow phone.
// Fit the complete card when possible, otherwise cap its scrollable body
// to the available space. The fixed navigation and selected marker stay clear.
export function placeThoughtBubble(viewport, pin, popup) {
  const {width:w,height:h} = viewport;
  const pad=10, gap=26, minHeight=112;
  if (!pin || ![w,h,pin.x,pin.y,pin.width,pin.height,popup.width,popup.height].every(Number.isFinite)
      || pin.width <= 0 || pin.height <= 0 || popup.width <= 0 || popup.height <= 0
      || pin.x < 0 || pin.y < 0 || pin.x+pin.width > w || pin.y+pin.height > h) return null;
  const width = Math.min(popup.width,w-2*pad);
  if (width < 180 || h < minHeight+2*pad) return null;
  const {x,y,width:pw,height:ph} = pin;
  const cx=x+pw/2, cy=y+ph/2;
  const cap=Math.min(360,Math.max(minHeight,Math.floor(h*.56)));
  const desired=Math.min(popup.height,cap), sideRoom=Math.min(h-2*pad,cap), sideHeight=Math.min(desired,sideRoom);
  const horizontalX=clamp(cx-width/2,pad,w-width-pad);
  const aboveRoom=Math.min(y-gap-pad,cap), belowRoom=Math.min(h-y-ph-gap-pad,cap);
  const aboveHeight=Math.min(desired,aboveRoom), belowHeight=Math.min(desired,belowRoom);
  const choices=[];
  if (x+pw+gap+width<=w-pad) choices.push({side:"right",x:x+pw+gap,y:clamp(cy-sideHeight/2,pad,h-sideHeight-pad),height:sideHeight,maxHeight:sideRoom});
  if (x-gap-width>=pad) choices.push({side:"left",x:x-gap-width,y:clamp(cy-sideHeight/2,pad,h-sideHeight-pad),height:sideHeight,maxHeight:sideRoom});
  if (aboveHeight>=Math.min(desired,minHeight)) choices.push({side:"above",x:horizontalX,y:y-gap-aboveHeight,height:aboveHeight,maxHeight:aboveRoom});
  if (belowHeight>=Math.min(desired,minHeight)) choices.push({side:"below",x:horizontalX,y:y+ph+gap,height:belowHeight,maxHeight:belowRoom});
  const b=choices.find(c=>c.height>=desired) ?? choices.sort((a,b)=>b.height-a.height)[0];
  if (!b) return null;
  const edgeX=clamp(cx,b.x+17,b.x+width-17), edgeY=clamp(cy,b.y+17,b.y+b.height-17);
  const ends={
    right:[{x:x+pw,y:cy},{x:b.x,y:edgeY}],
    left:[{x,y:cy},{x:b.x+width,y:edgeY}],
    above:[{x:cx,y},{x:edgeX,y:b.y+b.height}],
    below:[{x:cx,y:y+ph},{x:edgeX,y:b.y}]
  };
  const [a,z]=ends[b.side];
  return {...b,width,dots:[.25,.66].map(t=>({x:a.x+(z.x-a.x)*t,y:a.y+(z.y-a.y)*t}))};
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
  let welcomePanel = 0, anchorRect = null, guideHighlights = [];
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
  const preview = el("div", "intro-preview-frame", frame, spotlight, thoughtTrail);
  const content = el("div", "intro-content", preview);
  const close = button("×", () => dlg.close(), "intro-close");
  close.setAttribute("aria-label", "Close introduction");
  const back = button("Back", () => {
    if (step === 0) show(0, welcomePanel - 1);
    else show(step - 1, step === 1 ? WELCOME_PANELS.length - 1 : 0);
  }, "intro-secondary");
  const next = button("Next", () => {
    if (step === 0 && welcomePanel < WELCOME_PANELS.length - 1) show(0, welcomePanel + 1);
    else if (step === TOUR_STEPS.length - 1) dlg.close();
    else show(step + 1);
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
    // The three opening stories float on the map at every normal viewport
    // size; never shrink the iframe into a bottom sheet merely to fit text.
    thoughtTrail.hidden = true;
    if (thought) {
      docked = false;
      content.classList.toggle("docked", false);
      const pin = rectInView(anchorRect, w, h, 2);
      popup.classList.toggle("intro-anchored", !!pin);
      const extra = Math.max(0, (script.scrollHeight || 0) - (script.clientHeight || 0));
      const placement = placeThoughtBubble({width:w,height:h}, pin, {width:popup.offsetWidth,height:popup.offsetHeight+extra});
      if (placement) {
        popup.style.left = placement.x+"px";
        popup.style.top = placement.y+"px";
        popup.style.maxHeight = Math.floor(placement.maxHeight)+"px";
        popup.classList.toggle("intro-anchored", true);
        thoughtTrail.hidden = false;
        placement.dots.forEach((dot,i) => {
          const size=i===0 ? 7 : 12;
          setRect(thoughtDots[i],dot.x-size/2,dot.y-size/2,size,size);
        });
      } else {
        popup.classList.toggle("intro-anchored", false);
        // While map data is loading or a pin is unavailable, keep the bubble
        // readable without drawing a misleading trail to a made-up point.
        popup.style.maxHeight = Math.max(100,Math.floor(h*.60))+"px";
        popup.style.left = Math.max(10,(w-popup.offsetWidth)/2)+"px";
        popup.style.top = Math.max(10,h-popup.offsetHeight-10)+"px";
      }
      return;
    }
    popup.classList.toggle("intro-anchored", false);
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
  const onResize = () => { docked = false; layout(); if (ready) recenter(); };
  window.addEventListener("resize", onResize);
  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(layout) : null;
  observer?.observe(preview);
  observer?.observe(popup);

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
  function sendStep() {
    const command = TOUR_STEPS[step].preview;
    if (!command || !ready) return;
    frameStatus.textContent = "Opening the actual app…";
    const example = command === "welcome" ? WELCOME_PANELS[welcomePanel].team : undefined;
    frame.contentWindow.postMessage({ type: "stadium-tour-step", step: command, request, ...(example ? {example} : {}) }, location.origin);
  }
  function receive(e) {
    if (e.origin !== location.origin || e.source !== frame.contentWindow) return;
    if (e.data?.type === "stadium-tour-ready") { ready = true; sendStep(); }
    if (e.data?.request !== request) return;
    if (e.data.type === "stadium-tour-result") {
      frameStatus.textContent = e.data.message || "Tour changes are not saved.";
      if (step !== 0 && TOUR_STEPS[step].preview !== "signin" && typeof e.data.text === "string" && e.data.text.length < 1000) {
        script.replaceChildren(el("h2", null, TOUR_STEPS[step].title), el("p", null, e.data.text));
      }
    }
    if (e.data.type === "stadium-tour-result" || e.data.type === "stadium-tour-target") {
      targetRect = e.data.rect ?? null;
      guideHighlights = Array.isArray(e.data.highlights) ? e.data.highlights : [];
      anchorRect = e.data.anchorRect ?? null;
      // The initial loading dock may become a floating callout once the
      // frame supplies a real target. Later scroll events keep docking stable.
      if (e.data.type === "stadium-tour-result") docked = false;
      layout();
      if (e.data.type === "stadium-tour-result") recenter();
    }
  }
  window.addEventListener("message", receive);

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
    popup.classList.toggle("intro-thought", step === 0 && !welcomeCover);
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
        const slot = el("div", "intro-stadium-card", el("p", "muted", "Loading stadium facts…"));
        script.replaceChildren(...paragraphs, slot);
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
    } else {
      script.replaceChildren(el("h2", null, item.title), ...item.text.map(text => el("p", null, text)));
    }
    script.scrollTop = 0;
    targetRect = anchorRect = null;
    guideHighlights = [];
    docked = step !== 0 || welcomeCover;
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
