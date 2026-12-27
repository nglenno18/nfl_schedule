// The tour's transcript is the author's original text. Every preview is the
// ACTUAL app in an isolated frame, not a separately implemented imitation.
import { copyText } from "./backup.js";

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

// Keep the wording, punctuation and paragraph breaks from Nolan's messages;
// the preview is the current app, while the text is the original example.
export const TOUR_STEPS = [
  { text: [
    "STADIUM SEASON!\n(every stadium, every season)",
    "A visualization of the NFL Schedule, with a special focus on stadiums and locations.",
    "Ever thought to yourself, “Wow, I would love to see my team play in LA”, but you never see that matchup on the schedule?",
    "“I want to see Patrick Mahomes at Arrowhead”, but the Chiefs aren't in your division?",
    "“We should go to Soldier Field before the Bears move to Indiana!”, but you're not sure when your team travels to Chicago?",
    "Well, now you know! With Stadium Season, every stadium is just a click away. Every potential matchup, every season, right at your fingertips. It's never too early to start a Game Plan!"
  ] },
  { preview: "home", text: [
    "At the top of the page, we have Google account sign in, a Division Rotation, and Playoff Standings."
  ] },
  { preview: "rotation", text: [
    "Divisional Rotation page is just informational. Shows all division matchups and provides an explanation for each type. Swipe or click the arrows to go from year to year and see how the divisions rotate.",
    "(I will be adding Rivalries Jersey information here also, including a countdown for New Jersey releases and their scheduled debut games, since those are being rolled out for 2 divisions each year)"
  ] },
  { preview: "standings", text: [
    "Halfway through the year, the “Playoff Standings” button will appear. This page shows the current standings, including an “In The Hunt” category."
  ] },
  { preview: "picture", text: [
    "Swiping between years will show the entire playoff bracket for past years. Selecting any team will present their Playoff Picture:"
  ] },
  { preview: "cheer", text: [
    "And the playoff picture includes what I will be calling a “Cheer Chart”. A list of matchups that will impact this teams playoff chances (who you should root for):"
  ] },
  { preview: "stadium", text: [
    "Back on the Home Page, we have the Bears as “My Team”, and we want to see when is the next time the Bears play at Mile High stadium in Denver (switching to “Games vs this Team” will also show home games against Broncos).",
    "The stadium card appears, and you can see any scheduled stadium updates, stadium ratings, capacity, field material, roof type, etc ,etc."
  ] },
  { preview: "timeline", text: [
    "Scroll down to view the results, and we see that the Bears are only scheduled to go to Denver in 2027 and in 2035! (This is because the NFL changes the hosting rotation after 2028, I'm adding explanation dropdowns for these results)."
  ] },
  { preview: "game", text: [
    "We saw Mile High is moving to a new location in 2031 from the Stadium Card, so I want to go to this game. I'll set the Bears as a favorite team, and I'll add this game to my Game Plan :"
  ] },
  { preview: "plan", text: [
    "The Game Plan lives under the Map. I've highlighted a divisional matchup that will be determined by ranks at the end of this season, so the four potential locations are highlighted on the map.",
    "Users can copy their Game Plan and send to each other. If I receive a Game Plan link from another user, I can choose to save those games in my Game Plan."
  ] },
  { preview: "visits", text: [
    "There's also a My Visits section below Game Plan, and a Stadium List section before the visits."
  ] },
  { preview: "stadium-list", text: [
    "Stadium List can be sorted/filtered by upcoming renovations."
  ] },
  { text: [
    "That's all 🙏",
    "I've already found multiple games I didn't clock (added them to my Game Plan, of course)",
    "And stadiums I didn't know were moving/changing"
  ] }
];

/** Public app path only; do not share the sender's URL state or lists. */
export const introductionLink = () => `${location.origin}${location.pathname}?intro=1`;
export const tourPreviewLink = () => `${location.origin}${location.pathname}?tour-preview=1`;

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
  let step = 0, request = 0, ready = false, started = false;
  const count = el("span", "intro-counter");
  const title = el("strong", "intro-title", "Take the Tour");
  const progress = el("progress", "intro-progress");
  progress.setAttribute("aria-label", "Tour progress");
  const script = el("div", "intro-script");
  script.tabIndex = 0;
  const frame = el("iframe", "intro-frame");
  frame.title = "Interactive Stadium Season preview";
  frame.setAttribute("sandbox", "allow-same-origin allow-scripts allow-forms");
  frame.setAttribute("loading", "lazy");
  const frameStatus = el("p", "intro-frame-status");
  frameStatus.setAttribute("role", "status");
  const preview = el("div", "intro-preview-frame", frameStatus, frame);
  const content = el("div", "intro-content", script, preview);
  const close = button("×", () => dlg.close(), "intro-close");
  close.setAttribute("aria-label", "Close introduction");
  const back = button("Back", () => show(step - 1), "intro-secondary");
  const next = button("Next", () => step === TOUR_STEPS.length - 1 ? dlg.close() : show(step + 1), "intro-primary");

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
  dlg.append(el("header", "intro-header", el("div", "intro-header-title", title, count),
    el("div", "intro-header-actions", copy, close)), progress, feedback, content,
    el("footer", "intro-footer", button("Exit tour", () => dlg.close(), "intro-skip"), el("div", "intro-nav", back, next)));

  function sendStep() {
    const command = TOUR_STEPS[step].preview;
    if (!command || !ready) return;
    frameStatus.textContent = "Opening the actual app…";
    frame.contentWindow.postMessage({ type: "stadium-tour-step", step: command, request }, location.origin);
  }
  function receive(e) {
    if (e.origin !== location.origin || e.source !== frame.contentWindow) return;
    if (e.data?.type === "stadium-tour-ready") { ready = true; sendStep(); }
    if (e.data?.type === "stadium-tour-result" && e.data.request === request) {
      frameStatus.textContent = e.data.message || "Actual app preview · tour changes are not saved";
    }
  }
  window.addEventListener("message", receive);

  function show(index) {
    step = Math.max(0, Math.min(index, TOUR_STEPS.length - 1));
    request++;
    const item = TOUR_STEPS[step];
    count.textContent = `${step + 1} of ${TOUR_STEPS.length}`;
    progress.max = TOUR_STEPS.length; progress.value = step + 1;
    back.disabled = step === 0;
    next.textContent = step === TOUR_STEPS.length - 1 ? "Start exploring" : "Next";
    script.replaceChildren(...item.text.map(text => el("p", null, text)));
    script.scrollTop = 0;
    preview.hidden = !item.preview;
    content.classList.toggle("has-preview", !!item.preview);
    if (item.preview) {
      frameStatus.textContent = "Loading the actual app…";
      if (!started) { started = true; frame.src = tourPreviewLink(); }
      else sendStep();
    }
    script.focus({ preventScroll: true });
  }
  dlg.addEventListener("close", () => {
    window.removeEventListener("message", receive);
    frame.remove();
    dlg.remove();
    clearIntroductionFlag();
    if (!document.querySelector("dialog[open]")) trigger?.focus({ preventScroll: true });
  });
  document.body.append(dlg);
  dlg.showModal();
  show(0);
}
