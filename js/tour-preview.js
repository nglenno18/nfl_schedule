// Real app navigation used only in the isolated tour iframe. We open the same
// views, dialogs, cards and sections that ordinary users see. No alternate UI.
import { loadGames } from "./data.js";
import { homeKey } from "./stadiums.js";
import { openRotation } from "./rotation.js";
import { openLeaguePlayoffs, standingsSeasons } from "./playoff-league.js";
import { closeTile } from "./timeline.js";
import { isInterested, toggleInterested } from "./interested.js";
import { isFavorite, toggleFavorite } from "./favorites.js";
import { sessionStorage, tourPreview } from "./storage.js";

export const TOUR_COMMANDS = new Set(["home", "rotation", "standings", "picture", "cheer", "stadium", "timeline", "game", "plan", "visits", "stadium-list"]);
const $ = selector => document.querySelector(selector);
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

// A closed dialog may still be in the DOM until its close event is handled.
// Only select the team in the newly opened standings dialog.
export function selectTourTeam(dialog, id) {
  const row = [...dialog.querySelectorAll(".pl-row")].find(n => n.querySelector(".pl-ab")?.textContent === id);
  if (!row || !dialog.open) return false;
  row.click();
  return true;
}

export function mountTourPreview({ league, seasonIndex, currentYear, apply }) {
  if (!tourPreview) return;
  const den = homeKey(league, "DEN");
  const years = seasonIndex.filter(e => e.season >= currentYear).map(e => e.season);
  const range = years.length ? years : [currentYear];
  let active = 0, queued = Promise.resolve(), demoGames;
  const reply = (type, data = {}) => window.parent.postMessage({ type, ...data }, location.origin);
  const show = (target, block = "start") => {
    const section = typeof target === "string" ? $(target) : target;
    section?.scrollIntoView({ block, inline: "nearest", behavior: "auto" });
    return section;
  };
  const close = () => {
    closeTile();
    for (const d of document.querySelectorAll("dialog[open]")) d.close();
  };
  const bearsDenver = () => apply({ years: range, teams: new Set(["CHI"]), at: new Set([den]), vs: new Set(), current: false });
  const gameData = () => demoGames ??= loadGames(seasonIndex.filter(e => e.season >= currentYear));
  const denverGame = all => all.find(g => g.season === 2027 && g.away === "CHI" && g.home === "DEN") ??
    all.find(g => g.away === "CHI" && g.home === "DEN");
  const conditionalGame = all => all.find(g => g.season === 2027 && g.away === "GB" && g.home?.division === "AFC-N") ??
    all.find(g => g.away === "GB" && typeof g.home !== "string");
  async function openPlayoffs(step, token) {
    const entries = await standingsSeasons(seasonIndex);
    if (token !== active) return;
    if (!entries.length) return "Playoff standings aren't available for the current season yet.";
    const dialog = await openLeaguePlayoffs(league, entries, entries.at(-1).season, new Set(["CHI"]));
    if (token !== active || step === "standings") return;
    if (!selectTourTeam(dialog, "CHI")) return "Select a team to explore its Playoff Picture.";
    // The actual Playoff Picture calculates its own odds asynchronously.
    if (step === "cheer") {
      for (let i = 0; i < 80 && token === active; i++) {
        const chart = dialog.querySelector(".pp-root");
        if (chart) { show(chart); return; }
        if (!dialog.open) return;
        await pause(150);
      }
      if (token === active) return "Cheer Chart appears during the active playoff race; the app may still be calculating.";
    }
  }
  async function navigate(step, token) {
    close();
    if (step === "home") {
      await apply({ years: range.slice(0, 7), teams: new Set(["GB"]), at: new Set(), vs: new Set(), current: false });
      if (token === active) window.scrollTo(0, 0);
      return;
    }
    if (step === "rotation") {
      await openRotation(league, currentYear, league.teamById.get("GB")?.division);
      return;
    }
    if (["standings", "picture", "cheer"].includes(step)) return openPlayoffs(step, token);
    if (["stadium", "timeline", "game"].includes(step)) {
      sessionStorage.setItem("nfl-schedule:map-mode", "at");
      sessionStorage.setItem("nfl-schedule:stadiums-open", "1");
      await bearsDenver();
      if (token !== active) return;
      if (step === "stadium") {
        const facts = $(".sf-picked .sf-toggle");
        if (facts) facts.open = true;
        show(".stadiums");
        return;
      }
      const game = denverGame(await gameData());
      if (token !== active) return;
      const cell = game && [...document.querySelectorAll("#schedule .cell[data-game]")].find(n => n.dataset.game === game.id);
      if (cell) {
        cell.scrollIntoView({ block: "center", inline: "center", behavior: "auto" });
        if (step === "game") cell.click();
      } else show("#schedule");
      return;
    }
    if (step === "plan") {
      // Demonstrate the script even if someone skipped the previous step.
      // These are real game records, written only to the frame's memory store.
      const all = await gameData();
      if (token !== active) return;
      const denGame = denverGame(all), slot = conditionalGame(all);
      if (!isFavorite("CHI")) toggleFavorite("CHI");
      for (const g of [denGame, slot].filter(Boolean)) if (!isInterested(g)) toggleInterested(g);
      sessionStorage.setItem("nfl-schedule:interested-open", "1");
      sessionStorage.setItem("nfl-schedule:stadiums-open", "1");
      await bearsDenver();
      if (token !== active) return;
      const plan = $("#trip-slot .sec-plan");
      if (plan) {
        plan.open = true;
        const uncertain = plan.querySelector(".int-card[data-region]");
        // Focus lights up the four potential venues in the same map.
        uncertain?.focus({ preventScroll: true });
        show(plan);
      }
      return;
    }
    if (step === "visits" || step === "stadium-list") {
      sessionStorage.setItem("nfl-schedule:stadiums-open", "1");
      sessionStorage.setItem("nfl-schedule:stadium-list-open", step === "stadium-list" ? "1" : "0");
      sessionStorage.setItem("nfl-schedule:visits-open", step === "visits" ? "1" : "0");
      sessionStorage.setItem("nfl-schedule:stadium-list-show", "changes");
      await bearsDenver();
      if (token !== active) return;
      // Display each real section in its own preview.
      const list = $(".st-listbox"), visits = $(".st-visits");
      if (list) list.open = step === "stadium-list";
      if (visits) visits.open = step === "visits";
      show(step === "visits" ? visits : list);
    }
  }
  window.addEventListener("message", e => {
    if (e.source !== window.parent || e.origin !== location.origin || e.data?.type !== "stadium-tour-step" || !TOUR_COMMANDS.has(e.data.step)) return;
    const { step, request } = e.data;
    const token = ++active;
    queued = queued.catch(() => {}).then(async () => {
      if (token !== active) return;
      try {
        const message = await navigate(step, token);
        if (token === active) reply("stadium-tour-result", { request, message });
      } catch {
        if (token === active) reply("stadium-tour-result", { request, message: "This view couldn't open automatically. You can still explore the actual app below." });
      }
    });
  });
  reply("stadium-tour-ready");
}
