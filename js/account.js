import { refreshHistoryAccess } from "./history-access.js";
// Google sign-in, so Game Plan, My Visits and favorite teams follow you to every device.
//
// Free: Firebase Authentication (Google sign-in) and Cloud Firestore on the
// no-cost Spark plan, which needs no card. The Firebase code loads from
// Google's CDN only when js/firebase-config.js is filled in, so the site
// stays as light as before for anyone who never signs in.
//
// Each person's lists live in one Firestore document, nflScheduleLists/<their id>
// (its own collection, so it can share a Firebase project with another app):
//   { visits: { "<stadium key>": ["2024-09-15", ...] }, plan: [{ id, season, home, away }], favorites: ["GB", ...], updated }
// the same shapes visits.js, interested.js and favorites.js keep in localStorage.
//
// Sync:
//  - Signing in merges this browser's lists with the saved ones (nothing is
//    lost), then saves the result.
//  - After that the saved copy leads: a change here is saved right away, and
//    a change on another device shows up here within a second or two,
//    removals included.
//  - Signing out keeps the lists in this browser; they just stop syncing.

import { localStorage, tourPreview } from "./storage.js";

import { firebaseConfig } from "./firebase-config.js";
import { sharedView } from "./shared.js";
// Always your own lists (the *Own* loaders), even while a shared view is open.
import { loadOwnVisits as loadVisits, saveOwnVisits as saveVisits } from "./visits.js";
import { loadOwnInterested as loadInterested, saveOwnInterested as saveInterested } from "./interested.js";
import { loadFavorites, saveFavorites } from "./favorites.js";
import { ticketIcon } from "./section.js";

const SDK = "https://www.gstatic.com/firebasejs/13.5.1";

const COLLECTION = "nflScheduleLists";

let fb = null;       // { auth, db, fns }
let user = null;
let unsubscribe = null;
let applyingRemote = false;
let ready = false;   // the saved copy has been read and merged since sign-in
let lastError = "";  // Firestore's error code, shown with the error status
let pushTimer = 0;
let status = "";     // "", "syncing", "synced", "offline", "error"

function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c != null && c !== false) e.append(c);
  return e;
}

const localLists = () => ({
  visits: loadVisits(),
  plan: loadInterested().map(({ id, season, home, away }) => ({ id, season, home, away })),
  favorites: loadFavorites(),
});

// Firestore hands keys back in its own order, so compare sorted.
const canon = (x) => JSON.stringify(x, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
const same = (a, b) => canon(a) === canon(b);

/** Both lists together, nothing dropped: the same rule a backup link uses. */
export function mergeLists(a, b) {
  const visits = {};
  for (const src of [a.visits ?? {}, b.visits ?? {}]) {
    for (const [key, dates] of Object.entries(src)) {
      if (!Array.isArray(dates)) continue;
      visits[key] = [...new Set([...(visits[key] ?? []), ...dates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))])].sort();
      if (!visits[key].length) delete visits[key];
    }
  }
  const plan = [];
  const ids = new Set();
  for (const e of [...(a.plan ?? []), ...(b.plan ?? [])]) {
    if (!e || typeof e.id !== "string" || ids.has(e.id)) continue;
    ids.add(e.id);
    plan.push({ id: e.id, season: Number(e.season) || Number(e.id.slice(0, 4)), home: e.home, away: e.away });
  }
  const favorites = [...new Set([...(a.favorites ?? []), ...(b.favorites ?? [])].filter((id) => typeof id === "string"))];
  return { visits, plan, favorites };
}

/** Write lists into this browser without sending them straight back. */
function applyLocal(lists) {
  if (same(lists, localLists())) return;
  applyingRemote = true;
  try {
    saveVisits(lists.visits ?? {});
    saveInterested(Array.isArray(lists.plan) ? lists.plan : []);
    saveFavorites(Array.isArray(lists.favorites) ? lists.favorites : []);
  } finally {
    applyingRemote = false;
  }
  document.dispatchEvent(new CustomEvent("lists-synced"));
}

async function push() {
  if (!fb || !user || !ready) return;
  const { doc, setDoc, serverTimestamp } = fb.fns;
  setStatus("syncing");
  try {
    await setDoc(doc(fb.db, COLLECTION, user.uid), { ...localLists(), updated: serverTimestamp() });
    setStatus(navigator.onLine === false ? "offline" : "synced");
  } catch (err) {
    syncFailed("Sync failed", err);
  }
}

function schedulePush() {
  if (applyingRemote || !user || !ready) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(push, 300);
}

function syncFailed(what, err) {
  console.warn(what, err);
  lastError = err?.code || err?.name || "unknown";
  setStatus("error");
}

const remoteLists = (snap) => {
  const d = snap.exists() ? snap.data() : {};
  return { visits: d.visits ?? {}, plan: Array.isArray(d.plan) ? d.plan : [], favorites: Array.isArray(d.favorites) ? d.favorites : [] };
};

/**
 * Listen to the saved copy. The first answer from the server (not the cache)
 * is merged with this browser's lists; after that the saved copy leads.
 * A listener, unlike a one-off read, simply waits while the phone is offline
 * or the connection is slow to start, instead of failing.
 */
function startSync() {
  const { doc, onSnapshot } = fb.fns;
  const ref = doc(fb.db, COLLECTION, user.uid);
  ready = false;
  lastError = "";
  setStatus(navigator.onLine === false ? "offline" : "syncing");
  unsubscribe = onSnapshot(ref, { includeMetadataChanges: true }, (s) => {
    // Our own write echoes back first with pending writes; skip those.
    if (s.metadata.hasPendingWrites) return;
    if (!ready) {
      if (s.metadata.fromCache) return; // wait for the server's copy before merging
      ready = true;
      const remote = remoteLists(s);
      const merged = mergeLists(localLists(), remote);
      applyLocal(merged);
      if (!s.exists() || !same(merged, remote)) { push(); return; }
    } else {
      applyLocal(remoteLists(s));
    }
    setStatus(s.metadata.fromCache || navigator.onLine === false ? "offline" : "synced");
  }, (err) => syncFailed("Sync stopped", err));
}

function stopSync() {
  unsubscribe?.();
  unsubscribe = null;
  ready = false;
  clearTimeout(pushTimer);
}

function retrySync() {
  if (!fb || !user) return;
  stopSync();
  startSync();
}

// ---- the header button --------------------------------------------------------

let box = null;

const STATUS_TEXT = {
  syncing: "Syncing…",
  synced: "Game Plan, My Visits and favorites are synced",
  offline: "Offline: changes will sync when you're back online",
  error: "Couldn't sync just now. Your lists are still saved here.",
};

/** Why sync failed, in a few plain words, with the error code to report. */
function errorDetail(code) {
  if (code === "permission-denied") return "The database turned this account away (permission-denied).";
  if (code === "unavailable") return "The sync server couldn't be reached (unavailable).";
  return code ? `Error: ${code}.` : "";
}

function setStatus(s) {
  status = s;
  draw();
}

const googleMark = () => {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 48 48");
  s.setAttribute("aria-hidden", "true");
  s.classList.add("g-mark");
  s.innerHTML = '<path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.5 5.8c4.4-4 6.8-10 6.8-17.2z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/>';
  return s;
};

function draw() {
  if (!box) return;
  box.hidden = false;
  if (!user) {
    const b = el("button", "acct-signin", googleMark(), "Sign in");
    b.type = "button";
    b.title = "Sign in with Google to keep Game Plan and My Visits on every device";
    b.addEventListener("click", tourPreview ? () => alertNote("Google sign-in is available in the main app. Tour changes are not saved.") : signIn);
    box.replaceChildren(b);
    return;
  }
  const name = user.displayName || user.email || "Signed in";
  const face = user.photoURL
    ? Object.assign(el("img", "acct-photo"), { src: user.photoURL, alt: "", referrerPolicy: "no-referrer" })
    : el("span", "acct-photo acct-initial", name.trim()[0]?.toUpperCase() ?? "?");
  const dot = el("span", `acct-dot ${status}`);
  const toggle = el("button", "acct-open", face, dot);
  toggle.type = "button";
  toggle.setAttribute("aria-haspopup", "true");
  toggle.setAttribute("aria-label", `Account: ${name}`);
  const out = el("button", "acct-signout", "Sign out");
  out.type = "button";
  out.addEventListener("click", signOut);
  let retry = null;
  if (status === "error") {
    retry = el("button", "acct-signout acct-retry", "Try again");
    retry.type = "button";
    retry.addEventListener("click", (e) => { e.stopPropagation(); retrySync(); });
  }
  const menu = el("div", "acct-menu",
    el("p", "acct-name", name),
    user.email && user.email !== name ? el("p", "acct-email muted", user.email) : null,
    el("p", `acct-status ${status}`, STATUS_TEXT[status] ?? ""),
    status === "error" && lastError ? el("p", "acct-error muted", errorDetail(lastError)) : null,
    el("div", "acct-actions", retry, out));
  const wasOpen = box.querySelector(".acct-menu:not([hidden])") != null;
  menu.hidden = !wasOpen;
  toggle.setAttribute("aria-expanded", String(wasOpen));
  toggle.addEventListener("click", (e) => {
    e.stopPropagation();
    menu.hidden = !menu.hidden;
    toggle.setAttribute("aria-expanded", String(!menu.hidden));
  });
  box.replaceChildren(toggle, menu);
}

async function signIn() {
  const { GoogleAuthProvider, signInWithPopup, signInWithRedirect } = fb.fns;
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  try {
    await signInWithPopup(fb.auth, provider);
  } catch (err) {
    if (err?.code === "auth/popup-blocked") return signInWithRedirect(fb.auth, provider);
    if (err?.code === "auth/popup-closed-by-user" || err?.code === "auth/cancelled-popup-request") return;
    console.warn("Sign-in failed", err);
    alertNote("Couldn't sign in with Google just now. Please try again.");
  }
}

async function signOut() {
  stopSync();
  await fb.fns.signOut(fb.auth);
  alertNote("Signed out. Your lists stay in this browser but no longer sync.");
}

function alertNote(text) {
  const note = document.querySelector("#restored");
  if (!note) return;
  note.textContent = text;
  note.hidden = false;
  clearTimeout(alertNote.t);
  alertNote.t = setTimeout(() => { note.hidden = true; }, 6000);
}

// ---- asking a signed-out visitor to sign in -----------------------------------

const TIP_SEEN = "nfl-schedule:signin-tip-seen";

/** Sign-in is on offer: the Firebase code loaded, nobody is signed in, and the lists on show are your own. */
const offerSignIn = () => !!fb && !user && !sharedView();

function signInButton(label, cls) {
  const b = el("button", cls, googleMark(), label);
  b.type = "button";
  b.addEventListener("click", signIn);
  return b;
}

/**
 * The note at the top of Game Plan and My Visits while signed out: the lists
 * live in this browser only. Null when signed in (or sign-in isn't available).
 */
export function signInNote() {
  if (!offerSignIn()) return null;
  // "Saved on this browser only" opens a short explanation of what that means.
  const why = el("p", "signin-why",
    "Your Game Plan and visits are kept in this browser's own storage. They won't show up in another browser, on another device, or in a private window, and clearing this browser's data erases them. Signing in with Google saves them to your account, so they're on every device where you sign in.");
  why.id = `signin-why-${++signInNote.n}`;
  why.hidden = true;
  const toggle = el("button", "signin-why-toggle", "Saved on this browser only", el("span", "signin-why-i", "ⓘ"));
  toggle.type = "button";
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", why.id);
  toggle.addEventListener("click", () => {
    why.hidden = !why.hidden;
    toggle.setAttribute("aria-expanded", String(!why.hidden));
  });
  return el("div", "signin-note",
    el("p", null, toggle, " Sign in to keep your Game Plan and visits on every device."),
    why,
    signInButton("Sign in with Google", "signin-note-btn"));
}

signInNote.n = 0;

let toast = null;

function hideToast() {
  toast?.remove();
  toast = null;
}

/** Once per browser, right after the first game or visit saved while signed out. */
function maybeToast(e) {
  if (e.detail?.kind === "favorites") return; // a favorite is one tap to redo: no nudge for it
  if (!offerSignIn()) return;
  try { if (localStorage.getItem(TIP_SEEN)) return; } catch { return; }
  const lists = localLists();
  if (!lists.plan.length && !Object.keys(lists.visits).length) return; // only removals so far
  try { localStorage.setItem(TIP_SEEN, "1"); } catch { /* private mode */ }
  hideToast();
  const head = e.detail?.kind === "visits" ? "⚑ Visit saved" : [ticketIcon(), " Saved to your Game Plan"];
  const close = el("button", "signin-toast-x", "×");
  close.type = "button";
  close.setAttribute("aria-label", "Dismiss");
  close.addEventListener("click", hideToast);
  const btn = signInButton("Sign in", "signin-toast-btn");
  btn.addEventListener("click", hideToast);
  toast = el("div", "signin-toast",
    el("p", null, el("b", null, ...[head].flat()), "Saved on this browser only. Sign in to keep it on every device."),
    btn, close);
  toast.setAttribute("role", "status");
  document.body.append(toast);
  setTimeout(hideToast, 12000);
}

/** The signed-in person's first name, for a share link, or "" when signed out. */
export function firstName() {
  return (user?.displayName ?? "").trim().split(/\s+/)[0] ?? "";
}

/** Start sign-in if the site has a Firebase project. Safe to call once at startup. */
export async function initAccount(container) {
  if (tourPreview) { box = container; draw(); return; }
  if (!firebaseConfig || !container) return;
  box = container;
  document.addEventListener("click", (e) => {
    const menu = box.querySelector(".acct-menu");
    if (menu && !menu.hidden && !box.contains(e.target)) { menu.hidden = true; draw(); }
  });
  document.addEventListener("lists-saved", schedulePush);
  document.addEventListener("lists-saved", maybeToast);
  addEventListener("online", () => {
    if (!user) return;
    if (status === "error") retrySync();
    else if (status === "offline" && ready) push();
  });
  try {
    const [app, auth, store] = await Promise.all([
      import(`${SDK}/firebase-app.js`),
      import(`${SDK}/firebase-auth.js`),
      import(`${SDK}/firebase-firestore.js`),
    ]);
    const fbApp = app.initializeApp(firebaseConfig);
    const authInst = auth.getAuth(fbApp);
    // Keeps working offline and queues writes until the connection is back.
    const db = store.initializeFirestore(fbApp, { localCache: store.persistentLocalCache() });
    fb = { auth: authInst, db, fns: { ...auth, ...store } };
  } catch (err) {
    console.warn("Sign-in is unavailable", err);
    return; // blocked by an extension or offline on first load: no button, lists stay local
  }
  fb.fns.onAuthStateChanged(fb.auth, (u) => {
    const was = user?.uid;
    user = u;
    refreshHistoryAccess(u, fb.fns.getIdTokenResult).finally(() => {
      if (user === u) document.dispatchEvent(new Event("history-auth-ready"));
    });
    if (u && u.uid !== was) { stopSync(); startSync(); }
    if (!u) { stopSync(); status = ""; }
    if (u) hideToast();
    draw();
    // Game Plan and My Visits show or drop their sign-in note.
    document.dispatchEvent(new CustomEvent("account-change"));
  });
  draw();
}
