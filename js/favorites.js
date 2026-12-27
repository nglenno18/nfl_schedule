// Favorite teams: starred from a game card, a team's page, or Edit in the
// Your Teams picker, and shown on top of the picker so they're one tap away.
// Kept in this browser (localStorage) and synced by account.js when signed in.
// A shared view never changes them: they're yours, not part of a Game Plan.
//
// Stored as ["GB", "KC", ...] (team ids).

import { localStorage } from "./storage.js";

const KEY = "nfl-schedule:favorites";

export function loadFavorites() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? [...new Set(v.filter((id) => typeof id === "string"))] : [];
  } catch {
    return [];
  }
}

export function saveFavorites(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* private mode */ }
  document.dispatchEvent(new CustomEvent("lists-saved", { detail: { kind: "favorites" } })); // account.js syncs it when signed in
}

export const isFavorite = (id) => loadFavorites().includes(id);

/** Star or unstar a team. Returns true when it is now a favorite. */
export function toggleFavorite(id) {
  const list = loadFavorites();
  const on = !list.includes(id);
  saveFavorites(on ? [...list, id] : list.filter((x) => x !== id));
  document.dispatchEvent(new CustomEvent("favorites-change"));
  return on;
}

/** Bring every star button on the page in line with the saved favorites. */
export function paintFavButtons(root = document) {
  const favs = new Set(loadFavorites());
  for (const b of root.querySelectorAll("[data-fav]")) {
    const on = favs.has(b.dataset.fav);
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
    const s = b.querySelector(".fav-ic");
    if (s) s.textContent = on ? "★" : "☆";
  }
}

/**
 * A quiet star button for one team: "☆ Packers" on a game card, or
 * "☆ Favorite" on a team's page (label). Tapping it stars or unstars the team.
 */
export function favButton(team, label = team.name) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "fav-btn";
  b.dataset.fav = team.id;
  b.title = `Favorite ${team.location} ${team.name}`;
  b.append(Object.assign(document.createElement("span"), { className: "fav-ic", textContent: "☆" }), " ", label);
  b.querySelector(".fav-ic").setAttribute("aria-hidden", "true");
  b.setAttribute("aria-label", `Favorite: ${team.location} ${team.name}`);
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleFavorite(team.id);
  });
  paintFavButtons({ querySelectorAll: () => [b] });
  return b;
}

// Keep every star on the page in step, wherever the change came from.
document.addEventListener("favorites-change", () => paintFavButtons());
document.addEventListener("lists-synced", () => paintFavButtons());
