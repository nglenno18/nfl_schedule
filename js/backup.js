// Share link: your Game Plan and My Visits packed into a link you can send to
// someone else. Opening it shows those lists as a shared view (js/shared.js)
// without touching the lists of whoever opens it, signed in or not; they can
// then select games or visits to add to their own lists, or go back.
//
// The lists ride in the query, apart from the "#..." part that holds the
// schedule filters. The short form, "?s=", is plain text that only uses
// characters a link never escapes, with the sender's first name in "by=":
//
//   ?s=GB240915230101_TB220925-26GB.TB_27GB.afcn&by=Nolan
//      └ visits ──────────────┘ └ Game Plan ─────┘
//
// Visits: a stadium key, then each visit day as YYMMDD; stadiums joined by "_".
// Game Plan: season as YY, the away side, ".", the home side; games joined by
// "_". A side is a team id (GB) or, for a standings game, its division in
// lower case (afcn = AFC North, same finish). Game ids follow from these
// ("2027-REG-GB-AFC-N-same"), so they aren't stored.
// Lists that don't fit the short form go as "?share=" (base64 JSON).
// Backup links from before sign-in ("?b=", "?backup=") still open, the same
// way and also allow selective restoration.

import { loadVisits, loadOwnVisits, saveOwnVisits } from "./visits.js";
import { loadInterested, loadOwnInterested, saveOwnInterested } from "./interested.js";
import { firstName } from "./account.js";
import { sharedView, openShared, closeShared } from "./shared.js";

const PARAM = "s";
const LONG_PARAM = "share";
const BY = "by";
const BACKUP_PARAMS = ["b", "backup"]; // before sign-in: short, long

const sideId = (x) => (typeof x === "string" ? x : `${x.division}-${x.finish}`);

function packSide(x) {
  if (typeof x === "string") return /^[A-Z]{2,3}$/.test(x) ? x : null;
  if (x?.finish !== "same" || !/^[A-Z]{3}-[A-Z]$/.test(x.division ?? "")) return null;
  return x.division.replace("-", "").toLowerCase();
}

function unpackSide(t) {
  if (/^[A-Z]{2,3}$/.test(t)) return t;
  if (/^[a-z]{4}$/.test(t)) return { division: `${t.slice(0, 3).toUpperCase()}-${t[3].toUpperCase()}`, finish: "same" };
  return null;
}

/** The short form, or null when something in the lists doesn't fit it. */
function pack(visits, plan) {
  const v = [];
  for (const [key, dates] of Object.entries(visits)) {
    if (!/^[A-Z]{2,3}$/.test(key)) return null;
    const days = dates.map((d) => (/^20\d\d-\d\d-\d\d$/.test(d) ? d.slice(2).replace(/-/g, "") : null));
    if (days.includes(null)) return null;
    if (days.length) v.push(key + days.join(""));
  }
  const p = [];
  for (const e of plan) {
    const away = packSide(e.away), home = packSide(e.home);
    if (!away || !home || !(e.season >= 2000 && e.season <= 2099)) return null;
    if (e.id !== `${e.season}-REG-${sideId(e.away)}-${sideId(e.home)}`) return null;
    p.push(`${String(e.season).slice(2)}${away}.${home}`);
  }
  return `${v.join("_")}-${p.join("_")}`;
}

function unpack(raw) {
  const [v = "", p = ""] = raw.split("-");
  const visits = {};
  for (const part of v.split("_").filter(Boolean)) {
    const m = part.match(/^([A-Z]{2,3})((?:\d{6})+)$/);
    if (!m) throw new Error("bad visits");
    visits[m[1]] = m[2].match(/\d{6}/g).map((d) => `20${d.slice(0, 2)}-${d.slice(2, 4)}-${d.slice(4)}`);
  }
  const plan = [];
  for (const part of p.split("_").filter(Boolean)) {
    const m = part.match(/^(\d\d)([A-Za-z]+)\.([A-Za-z]+)$/);
    const away = m && unpackSide(m[2]), home = m && unpackSide(m[3]);
    if (!away || !home) throw new Error("bad game");
    const season = 2000 + Number(m[1]);
    plan.push({ id: `${season}-REG-${sideId(away)}-${sideId(home)}`, season, home, away });
  }
  return { visits, plan };
}

const encodeOld = (obj) => btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const decodeOld = (s) => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/")))));

/** A link to the lists on show, for sending to someone: the short form when it fits. */
export function shareLink() {
  const visits = loadVisits();
  const plan = loadInterested().map(({ id, season, home, away }) => ({ id, season, home, away }));
  const params = new URLSearchParams();
  const short = pack(visits, plan);
  if (short != null) params.set(PARAM, short); else params.set(LONG_PARAM, encodeOld({ v: 1, visits, plan }));
  // Re-sharing a shared view keeps its sender's name; your own lists carry yours.
  const by = sharedView() ? sharedView().from : firstName();
  if (by) params.set(BY, by);
  // URLSearchParams writes "_" and "." as they are, so the short form stays readable.
  return `${location.origin}${location.pathname}?${params}`;
}

const LINK_PARAMS = [PARAM, LONG_PARAM, BY, ...BACKUP_PARAMS];

/** Lists in a link, cleaned to the stored shapes. */
function clean(data) {
  if (!data || typeof data !== "object") throw new Error("bad link");
  const visits = {};
  for (const [key, dates] of Object.entries(data.visits ?? {})) {
    if (!Array.isArray(dates)) continue;
    const days = [...new Set(dates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort();
    if (days.length) visits[key] = days;
  }
  const plan = [];
  const ids = new Set();
  for (const e of Array.isArray(data.plan) ? data.plan : []) {
    if (!e || typeof e.id !== "string" || ids.has(e.id)) continue;
    ids.add(e.id);
    plan.push({ id: e.id, season: Number(e.season) || Number(e.id.slice(0, 4)), home: e.home, away: e.away });
  }
  return { visits, plan };
}

/**
 * If the page was opened from a share (or old backup) link, open it as a
 * shared view. The link stays in the address bar, so a refresh keeps it,
 * until the view is closed. Returns the view, { error: true } for a link
 * that can't be read, or null.
 */
export function openFromUrl() {
  const params = new URLSearchParams(location.search);
  const [short, long, oldShort, oldLong] = [PARAM, LONG_PARAM, ...BACKUP_PARAMS].map((k) => params.get(k));
  if ([short, long, oldShort, oldLong].every((x) => x == null)) return null;
  try {
    const data = clean(short != null ? unpack(short) : oldShort != null ? unpack(oldShort) : decodeOld(long ?? oldLong));
    const view = { ...data, from: (params.get(BY) ?? "").trim().slice(0, 40), backup: short == null && long == null };
    openShared(view);
    return view;
  } catch {
    clearLinkFromUrl();
    return { error: true };
  }
}

function clearLinkFromUrl() {
  const params = new URLSearchParams(location.search);
  for (const k of LINK_PARAMS) params.delete(k);
  const rest = params.toString();
  history.replaceState(null, "", `${location.pathname}${rest ? `?${rest}` : ""}${location.hash}`);
}

/** Close the shared view and go back to your own lists. */
export function closeSharedView() {
  closeShared();
  clearLinkFromUrl();
}

/**
 * Add only explicitly selected games and dated visits from the shared view.
 * Never replace the recipient's existing lists; ignore items already saved.
 */
export function addSharedToMine({ gameIds = new Set(), visitDates = new Map() } = {}) {
  const view = sharedView();
  if (!view || (!gameIds.size && !visitDates.size)) return { visitsAdded: 0, gamesAdded: 0 };
  let visitsAdded = 0;
  const visits = loadOwnVisits();
  for (const [key, dates] of Object.entries(view.visits)) {
    const selected = visitDates.get(key);
    if (!selected?.size) continue;
    const have = new Set(Object.hasOwn(visits, key) ? visits[key] : []);
    let changed = false;
    for (const date of dates) {
      if (!selected.has(date) || have.has(date)) continue;
      have.add(date);
      visitsAdded++;
      changed = true;
    }
    if (changed) Object.defineProperty(visits, key, { value: [...have].sort(), enumerable: true, configurable: true, writable: true });
  }
  if (visitsAdded) saveOwnVisits(visits);

  let gamesAdded = 0;
  const plan = loadOwnInterested();
  const ids = new Set(plan.map((e) => e.id));
  for (const e of view.plan) {
    if (!gameIds.has(e.id) || ids.has(e.id)) continue;
    plan.push(e);
    ids.add(e.id);
    gamesAdded++;
  }
  if (gamesAdded) saveOwnInterested(plan);
  closeSharedView();
  return { visitsAdded, gamesAdded };
}

/** Focus and select a real, rendered text field before the legacy copy command. */
function selectCopyField(field) {
  try {
    field.focus({ preventScroll: true });
  } catch {
    field.focus();
  }
  field.select();
  field.setSelectionRange(0, field.value.length);
}

function legacyCopy(field) {
  try {
    selectCopyField(field);
    return document.execCommand("copy") === true;
  } catch {
    return false;
  }
}

/** Put text on the clipboard. When the modern API is absent, the fallback runs
 * synchronously inside the original tap instead of losing user activation. */
export async function copyText(text, field = null) {
  try {
    if (typeof navigator.clipboard?.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* denied by browser: still try the legacy route */ }

  // A rendered field is more reliable on mobile than an unfocused hidden textarea.
  // For toolbar buttons, the caller's field is visible already.
  if (field) return field.value === text && legacyCopy(field);
  const previous = document.activeElement;
  const ta = Object.assign(document.createElement("textarea"), { value: text });
  ta.setAttribute("readonly", "");
  ta.style.cssText = "position:fixed;opacity:0;top:0;left:0;width:1px;height:1px;font-size:16px";
  document.body.append(ta);
  try {
    return legacyCopy(ta);
  } finally {
    ta.remove();
    try { previous?.focus({ preventScroll: true }); } catch { /* focus was lost */ }
  }
}

/**
 * Plain-text lines for each list, filled in by whoever draws it (My Visits in
 * stadiums.js, Game Plan in interested.js), so "Copy list" can hold both.
 */
export const listText = { visits: () => [], plan: () => [] };

/** Both lists as text, each under its own heading. */
export function allListsText() {
  const visits = listText.visits();
  const plan = listText.plan();
  return [
    `Game Plan (${plan.length})`, ...(plan.length ? plan : ["None yet"]),
    "",
    `My Visits (${visits.length})`, ...(visits.length ? visits : ["None yet"]),
  ].join("\n");
}

function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c != null && c !== false) e.append(c);
  return e;
}

/** The copy buttons, the same in My Visits and Game Plan: both cover both lists.
 * Both expose the exact text even if a browser blocks the clipboard. */
export function listTools() {
  const bar = el("div", "int-tools");
  const status = el("p", "copy-status");
  status.setAttribute("role", "status");
  const field = el("textarea", "copy-field");
  field.readOnly = true;
  field.spellcheck = false;
  const retry = el("button", "int-tool", "Copy again");
  retry.type = "button";
  const select = el("button", "int-tool", "Select text");
  select.type = "button";
  const summary = el("summary", "copy-preview-heading", "Show copied text");
  const preview = el("details", "copy-preview", summary, field, el("div", "copy-preview-actions", retry, select));
  preview.hidden = true;
  status.hidden = true;
  let request = 0;
  let active = null;
  let label = "";
  let resetTimer;

  function resetButton() {
    clearTimeout(resetTimer);
    if (!active) return;
    active.textContent = label;
    active.classList.remove("done");
  }

  function result(ok, mine) {
    if (mine !== request) return;
    status.textContent = ok ? "Copied to clipboard." : "Clipboard access was blocked. Select the text below and use your device's Copy command.";
    summary.textContent = ok ? "Show copied text" : "Copy manually";
    if (ok) {
      if (document.activeElement === field) {
        try { active?.focus({ preventScroll: true }); } catch { /* keep current focus */ }
      }
      preview.open = false;
      active?.classList.add("done");
      if (active) active.textContent = "✓ Copied";
      resetTimer = setTimeout(resetButton, 2000);
    } else {
      preview.open = true;
      if (active) active.textContent = label;
    }
  }

  const button = (caption, cls, getText, name, rows) => {
    const b = el("button", `int-tool ${cls}`, caption);
    b.type = "button";
    b.addEventListener("click", async () => {
      resetButton();
      const mine = ++request;
      active = b;
      label = caption;
      status.hidden = false;
      status.textContent = "Copying…";
      try {
        field.value = getText();
        field.rows = rows;
        field.setAttribute("aria-label", name);
        preview.hidden = false;
        // Keep the field rendered while copying so the fallback can focus it.
        preview.open = true;
        summary.textContent = "Show text";
        result(await copyText(field.value, field), mine);
      } catch {
        if (mine !== request) return;
        preview.hidden = true;
        status.textContent = "Couldn't prepare the text to copy. Please refresh and try again.";
      }
    });
    return b;
  };

  retry.addEventListener("click", async () => {
    resetButton();
    const mine = ++request;
    // Use this fresh tap's activation directly on the visible, selected text.
    if (legacyCopy(field)) { result(true, mine); return; }
    result(await copyText(field.value, field), mine);
  });
  select.addEventListener("click", () => selectCopyField(field));

  bar.append(button("📋 Copy list", "copy-list", allListsText, "Game Plan and visits", 6));
  bar.append(button("🔗 Copy share link", "copy-share", shareLink, "Share link", 3));
  bar.append(status, preview);
  bar.append(el("p", "int-tools-note", sharedView()
    ? "Both buttons cover the Game Plan and visits you're looking at. The share link passes them on as they are."
    : "Both buttons cover Game Plan and My Visits. Send the share link to friends: it shows them your Game Plan and visits without changing their own lists."));
  return bar;
}
