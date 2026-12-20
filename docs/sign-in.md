# Google sign-in (free)

Signing in with Google keeps **Game Plan**, **My Visits** and your **favorite teams** in sync on every
device: star a game on your phone and it shows up on your laptop. Without
sign-in the site works exactly as before, with the lists kept in one browser.

It runs on Firebase's no-cost **Spark** plan: Google sign-in through Firebase
Authentication, and the lists in Cloud Firestore. Spark needs no credit card,
and one person's lists are a few kilobytes, far under its free limits
(1 GiB stored, 50,000 reads and 20,000 writes a day). Nothing else is added:
no server of our own, and GitHub Pages stays the host.

## One-time setup (about 10 minutes)

1. Go to <https://console.firebase.google.com>, sign in with your Google
   account, and **Create a project** (any name, e.g. `nfl-schedule`). Google
   Analytics can be turned off. New projects start on the free Spark plan;
   don't upgrade.
2. **Build → Authentication → Get started → Sign-in method → Google →
   Enable.** Pick a support email and save.
3. **Authentication → Settings → Authorized domains → Add domain:**
   `nglenno18.github.io` (`localhost` is there already for local testing).
4. **Build → Firestore Database → Create database.** Pick a location near you,
   start in **production mode**. Then open the **Rules** tab, replace
   everything with the rules below, and **Publish**.
5. **Project settings** (gear icon) **→ Your apps → Web (`</>`)**. Register
   an app (no Hosting needed). Copy the `firebaseConfig` values it shows into
   `js/firebase-config.js`, then run `node scripts/stamp-assets.js`.

The config values (including `apiKey`) are meant to be public; they only name
the project. What keeps each person's lists private is this rule.

## Using a Firebase project you already have

This works in an existing project (for example one another app already uses):

- In step 1, skip creating a project and open the existing one. Google sign-in
  (step 2) may already be on.
- In step 4, **don't replace the existing rules**: that would lock the other
  app out. Paste only the `match /nflScheduleLists/{uid} { ... }` block inside
  the existing `match /databases/{database}/documents { ... }` block.
- The lists live in their own collection, `nflScheduleLists`, so they never
  touch the other app's data. The same Google account gets the same user id in
  both apps.
- The Google sign-in window names the project's domain
  (`<project>.firebaseapp.com`), and the free limits are shared by both apps.

## Firestore rules

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Each signed-in person can read and write only their own lists.
    match /nflScheduleLists/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

## How sync works

- One document per person: `nflScheduleLists/<uid>` holding `visits`, `plan` and
  `updated`, the same shapes kept in localStorage (see `js/visits.js` and
  `js/interested.js`).
- **Signing in** merges this browser's lists with the saved ones, so nothing
  is lost, then saves the result.
- **After that** each change is saved right away, and changes from other
  devices (removals too) show up within a second or two. Changes made offline
  are queued and sent when the connection is back.
- **Signing out** keeps the lists in this browser; they just stop syncing.
- The Firebase code loads from Google's CDN only when `js/firebase-config.js`
  is filled in, and only after the schedule has drawn, so the page doesn't
  get slower. If it can't load (offline, blocked by an extension), the sign-in
  button just doesn't appear.
