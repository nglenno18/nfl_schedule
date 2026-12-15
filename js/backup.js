// Backup link: My Visits and Game Plan packed into a link you can keep
// (text it to yourself, bookmark it). Opening the link on any browser adds
// its lists to the ones already saved there; nothing is removed.
//
// The lists ride in the query, apart from the "#..." part that holds the
// schedule filters. The short form, "?b=", is plain text that only uses
// characters a link never escapes:
//
//   ?b=GB240915230101_TB220925-26GB.TB_27GB.afcn
//      └ visits ──────────────┘ └ Game Plan ─────┘
//
// Visits: a stadium key, then each visit day as YYMMDD; stadiums joined by "_".
// Game Plan: season as YY, the away side, ".", the home side; games joined by
// "_". A side is a team id (GB) or, for a standings game, its division in
// lower case (afcn = AFC North, same finish). Game ids follow from these
// ("2027-REG-GB-AFC-N-same"), so they aren't stored.
// Older links ("?backup=", base64 JSON) still restore.

import { loadVisits, saveVisits } from "./visits.js";
import { loadInterested, saveInterested } from "./interested.js";

const PARAM = "b";
const OLD_PARAM = "backup";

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

/** A link that holds both lists: the short form when it fits, else the old one. */
export function backupLink() {
  const visits = loadVisits();
  const plan = loadInterested().map(({ id, season, home, away }) => ({ id, season, home, away }));
  const base = `${location.origin}${location.pathname}`;
  const short = pack(visits, plan);
  return short != null ? `${base}?${PARAM}=${short}` : `${base}?${OLD_PARAM}=${encodeOld({ v: 1, visits, plan })}`;
}

/**
 * If the page was opened from a backup link, add its lists to this browser's
 * and take the backup out of the address bar. Returns what was added, or null.
 */
export function restoreFromUrl() {
  const params = new URLSearchParams(location.search);
  const raw = params.get(PARAM);
  const old = params.get(OLD_PARAM);
  if (raw == null && old == null) return null;
  params.delete(PARAM);
  params.delete(OLD_PARAM);
  const rest = params.toString();
  history.replaceState(null, "", `${location.pathname}${rest ? `?${rest}` : ""}${location.hash}`);

  let data;
  try { data = raw != null ? unpack(raw) : decodeOld(old); } catch { return { error: true }; }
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
  bar.append(el("p", "int-tools-note", "Both buttons cover Game Plan and My Visits. Text the backup link to yourself or bookmark it, then open it on any device to bring your lists back."));
  return bar;
}
