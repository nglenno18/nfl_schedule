// My visits: the days you went to each stadium. A personal log kept in this
// browser (localStorage), separate from the stadium filter.
//
// Stored as { "<stadium key>": ["2024-09-15", ...] }, dates sorted.

const KEY = "nfl-schedule:visits";

export function loadVisits() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

export function saveVisits(v) {
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ }
  document.dispatchEvent(new CustomEvent("lists-saved")); // account.js syncs it when signed in
}

export function addVisit(key, date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  const v = loadVisits();
  v[key] = [...new Set([...(v[key] ?? []), date])].sort();
  saveVisits(v);
}

export function removeVisit(key, date) {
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
