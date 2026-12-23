// A shared view: someone else's Game Plan and My Visits, opened from their
// share link. While it is open, Game Plan and My Visits show their lists
// instead of yours, kept in memory only: nothing is written to this browser
// or to the signed-in account, whoever is signed in. Closing it (or adding
// selected games or visits to your lists) brings your own lists back.

let shared = null; // { from, visits, plan, backup }

/** The open shared view, or null when the page shows your own lists. */
export const sharedView = () => shared;

export function openShared(view) { shared = view; }
export function closeShared() { shared = null; }
