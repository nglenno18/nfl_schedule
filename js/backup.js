// Backup link: My Visits and Game Plan packed into a link you can keep
// (text it to yourself, bookmark it). Opening the link on any browser adds
// its lists to the ones already saved there; nothing is removed.
//
// The lists ride in a "?backup=" query (base64url JSON), so they stay apart
// from the "#..." part that holds the schedule filters.

import { loadVisits, saveVisits } from "./visits.js";
import { loadInterested, saveInterested } from "./interested.js";

const PARAM = "backup";

const encode = (obj) => btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const decode = (s) => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/")))));

/** A link that holds both lists. */
export function backupLink() {
  const data = { v: 1, visits: loadVisits(), plan: loadInterested().map(({ id, season, home, away }) => ({ id, season, home, away })) };
  return `${location.origin}${location.pathname}?${PARAM}=${encode(data)}`;
}

/**
 * If the page was opened from a backup link, add its lists to this browser's
 * and take the backup out of the address bar. Returns what was added, or null.
 */
export function restoreFromUrl() {
  const params = new URLSearchParams(location.search);
  const raw = params.get(PARAM);
  if (raw == null) return null;
  params.delete(PARAM);
  const rest = params.toString();
  history.replaceState(null, "", `${location.pathname}${rest ? `?${rest}` : ""}${location.hash}`);

  let data;
  try { data = decode(raw); } catch { return { error: true }; }
  if (!data || typeof data !== "object") return { error: true };

  let visitsAdded = 0;
  const visits = loadVisits();
  for (const [key, dates] of Object.entries(data.visits ?? {})) {
    if (!Array.isArray(dates)) continue;
    const have = new Set(visits[key] ?? []);
    for (const d of dates) if (/^\d{4}-\d{2}-\d{2}$/.test(d) && !have.has(d)) { have.add(d); visitsAdded++; }
    if (have.size) visits[key] = [...have].sort();
  }
  saveVisits(visits);

  let gamesAdded = 0;
  const plan = loadInterested();
  const ids = new Set(plan.map((e) => e.id));
  for (const e of Array.isArray(data.plan) ? data.plan : []) {
    if (!e || typeof e.id !== "string" || ids.has(e.id)) continue;
    plan.push({ id: e.id, season: Number(e.season) || Number(e.id.slice(0, 4)), home: e.home, away: e.away });
    ids.add(e.id);
    gamesAdded++;
  }
  saveInterested(plan);
  return { visitsAdded, gamesAdded };
}

/** Put text on the clipboard, with a fallback for browsers without the async API. */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = Object.assign(document.createElement("textarea"), { value: text });
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;opacity:0;top:0;left:0";
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { /* not allowed */ }
    ta.remove();
    return ok;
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
    `My Visits (${visits.length})`, ...(visits.length ? visits : ["None yet"]),
    "",
    `Game Plan (${plan.length})`, ...(plan.length ? plan : ["None yet"]),
  ].join("\n");
}

function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c != null && c !== false) e.append(c);
  return e;
}

/** A button that copies, then says so for a moment. */
function copyButton(label, cls, getText) {
  const b = el("button", `int-tool ${cls}`, label);
  b.type = "button";
  b.addEventListener("click", async () => {
    const ok = await copyText(getText());
    b.textContent = ok ? "✓ Copied" : "Couldn't copy";
    b.classList.toggle("done", ok);
    setTimeout(() => { b.textContent = label; b.classList.remove("done"); }, 2000);
  });
  return b;
}

/** The copy buttons, the same in My Visits and Game Plan: both cover both lists. */
export function listTools() {
  const bar = el("div", "int-tools");
  bar.append(copyButton("📋 Copy list", "copy-list", allListsText));
  bar.append(copyButton("🔗 Copy backup link", "copy-backup", backupLink));
  bar.append(el("p", "int-tools-note", "Both buttons cover My Visits and Game Plan. Text the backup link to yourself or bookmark it, then open it on any device to bring your lists back."));
  return bar;
}
