// My visits: the days you went to each stadium. A personal log kept in this
// browser (localStorage), separate from the stadium filter.
//
// Stored as { "<stadium key>": ["2024-09-15", ...] }, dates sorted.

import { localStorage } from "./storage.js";

import { sharedView } from "./shared.js";

const KEY = "nfl-schedule:visits";

/** The visits on show: a shared view's while one is open (js/shared.js), else yours. */
export function loadVisits() {
  const s = sharedView();
  return s ? structuredClone(s.visits) : loadOwnVisits();
}

export function saveVisits(v) {
  const s = sharedView();
  if (s) { s.visits = v; return; } // a shared view is never saved
  saveOwnVisits(v);
}

/** Your own visits, kept in this browser, whatever is on show. */
export function loadOwnVisits() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

export function saveOwnVisits(v) {
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ }
  document.dispatchEvent(new CustomEvent("lists-saved", { detail: { kind: "visits" } })); // account.js syncs it when signed in
}

/** A shared view's lists can't be changed: say so (js/app.js shows it) and change nothing. */
function locked() {
  if (!sharedView()) return false;
  document.dispatchEvent(new CustomEvent("shared-locked"));
  return true;
}

export function addVisit(key, date) {
  if (locked()) return;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  const v = loadVisits();
  v[key] = [...new Set([...(v[key] ?? []), date])].sort();
  saveVisits(v);
}

export function removeVisit(key, date) {
  if (locked()) return;
  const v = loadVisits();
  v[key] = (v[key] ?? []).filter((d) => d !== date);
  if (!v[key].length) delete v[key];
  saveVisits(v);
}

/** The NFL season a date falls in: January and February belong to the season before. */
export const seasonOfDate = (date) => Number(date.slice(0, 4)) - (Number(date.slice(5, 7)) <= 2 ? 1 : 0);

/** Seasons that hold the logged visit dates, so their games can be looked up. */
export function visitSeasons(visits) {
  return [...new Set(Object.values(visits).flat().map(seasonOfDate))];
}
