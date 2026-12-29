// Navigation and target reporting inside the real, memory-only app preview.
import { loadGames, loadFacts, loadSeason, gamesInView } from "./data.js";
import { homeKey, filterByStadium, stadiumMatch } from "./stadiums.js";
import { openRotation } from "./rotation.js";
import { openLeaguePlayoffs, standingsSeasons, activePlayoffOdds } from "./playoff-league.js";
import { closeTile } from "./timeline.js";
import { isInterested, toggleInterested } from "./interested.js";
import { isFavorite, toggleFavorite } from "./favorites.js";
import { sessionStorage, tourPreview } from "./storage.js";
import { HEADER_GUIDE } from "./intro.js";

export const TOUR_BASE_TEAM = "GB";
export const TOUR_COMMANDS = new Set(["welcome", "signin", "rotation", "picture", "gameday-sort", "teams", "map", "stadium", "stadium-list", "game", "plan", "share", "visits"]);
const $ = selector => document.querySelector(selector);
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
export function upcomingDenverGames(league, all) {
  return filterByStadium(league, all.filter(g => g.away === "CHI" && g.home === "DEN"), new Set([homeKey(league, "DEN")]));
}
// Only the three authored examples may drive the welcome map from a message.
export function welcomeExampleView(league, range, example) {
  if (example != null && !["MIA", "KC", "CHI"].includes(example)) return null;
  const team = example && league.teamById.get(example);
  if (example != null && !team) return null;
  const key = team ? homeKey(league, example) : null;
  return { key, team: example ?? null, stadium: team?.stadium.name ?? null,
    view: { years: range.slice(0,7), teams: new Set([TOUR_BASE_TEAM]), at: new Set(key ? [key] : []), vs: new Set(), current: false }
  };
}
// The real switch exists only for multi-team views of the current
// announced season. Empty teams is the application's All teams selection.
export function gameDayTourView(currentYear) {
  return { years:[currentYear], current:true, teams:new Set(), at:new Set(), vs:new Set() };
}
// This little football lives inside the real map SVG. Reading the marker's
// translation (including decluttering) makes the pass responsive without
// guessed geography or stale coordinates from the previous viewport.
const mapSvg = (tag, attrs) => {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
};
export function presentWelcomeFootball(map, fromKey, toKey, reduceMotion) {
  if (!map) return null;
  for (const old of map.querySelectorAll(".tour-football")) old.remove();
  const position = key => {
    if (!key) return null;
    const pin = [...map.querySelectorAll(".pin")].find(n => n.getAttribute("data-key") === key);
    const coords = pin?.getAttribute("transform")?.match(/^translate\(\s*([^\s,]+)[,\s]+([^\s,]+)\s*\)$/);
    if (!coords) return null;
    const [x,y] = coords.slice(1).map(Number);
    // Rest just below the pin, away from its circle and label above it.
    return Number.isFinite(x) && Number.isFinite(y) ? {x,y:y+23} : null;
  };
  const end = position(toKey);
  if (!end) return null;
  const ball = mapSvg("g", {class:"tour-football",transform:`translate(${end.x} ${end.y})`,
    "aria-hidden":"true","pointer-events":"none"});
  const moving = mapSvg("g", {});
  const shape = mapSvg("g", {transform:"rotate(-22)"});
  shape.append(
    mapSvg("path",{d:"M-20 0 Q0 -22 20 0 Q0 22 -20 0Z",fill:"#8b451f",stroke:"#fff4dc","stroke-width":"2.5"}),
    mapSvg("path",{d:"M-12 -7 L-12 7 M12 -7 L12 7 M-7 0 H7 M-4 -3 V3 M0 -3 V3 M4 -3 V3",
      fill:"none",stroke:"#fff4dc","stroke-width":"2","stroke-linecap":"round"})
  );
  moving.append(shape);
  ball.append(moving);
  const start = position(fromKey);
  let flight;
  if (!reduceMotion && start && fromKey !== toKey) {
    const dx = start.x-end.x, dy = start.y-end.y;
    const lift = Math.min(90,Math.max(25,Math.hypot(dx,dy)*.24));
    flight = mapSvg("animateMotion", {path:`M ${dx} ${dy} Q ${dx/2} ${dy/2-lift} 0 0`,
      dur:"780ms",begin:"indefinite",fill:"remove"});
    moving.append(flight);
  }
  map.append(ball);
  // SMIL is supported in modern browsers; if unavailable the ball simply
  // rests at its destination. No timer, repeated animation or input lock.
  try { flight?.beginElement?.(); } catch { flight?.remove(); }
  return ball;
}
// Match the real app's stadium filtering, including conditional standings
// opponents, but present the opening example as compact season information.
export function welcomeMatchupSummary(league, games, selected) {
  if (!selected?.key || !selected.team) return "";
  const {view,key,team} = selected;
  const matches = filterByStadium(league, gamesInView(league,
    games.filter(g => view.years.includes(g.season)), view.teams), view.at);
  const label = `${league.teamById.get(TOUR_BASE_TEAM).name} @ ${league.teamById.get(team).name}`;
  if (!matches.length) return `${label} · No upcoming matchups through ${view.years.at(-1)}`;
  const confirmed = new Set(), projected = new Set(), possible = new Set();
  for (const g of matches) {
    if (stadiumMatch(league,g).key !== key || typeof g.home !== "string" || typeof g.away !== "string") possible.add(g.season);
    else if (g.seasonStatus === "projected") projected.add(g.season);
    else confirmed.add(g.season);
  }
  const years = set => [...set].sort((a,b)=>a-b).join(", ");
  return [label, confirmed.size && `${years(confirmed)} scheduled`,
    projected.size && `${years(projected)} projected`, possible.size && `${years(possible)} possible by standings`].filter(Boolean).join(" · ");
}
// Matchup years and the planned stadium replacement come from the real app.
export function gamePlanTourText(years, game, future) {
  if (!game || !years.length) return "No future Bears games at Denver appear in the selected seasons. Tap another matchup in the timeline to see why they play, favorite a team and add a game to your Game Plan.";
  const yearsText = new Intl.ListFormat("en-US", { style: "long", type: "conjunction" }).format(years.map(String));
  let text = `The Bears are projected to travel to Denver in ${yearsText}. Tap a matchup in the timeline to see why they play and how the NFL's scheduling rotation works. `;
  if (future?.status === "replacing" && future.year && game.season < future.year) text += `With a new Denver stadium planned for ${future.year}, let's catch a game at the current Mile High. `;
  return text + `Favorite the Bears and add the ${game.season} game to your Game Plan.`;
}
// The app treats >=99.95% as "In"; prefer Green Bay only if the model
// still gives it both a path in and a path out. Otherwise select the
// actual contender closest to 50% so the Cheer Chart has useful swings.
export function chooseTourPlayoffTeam(odds, preferred = TOUR_BASE_TEAM) {
  const contenders = [...(odds ?? [])].filter(([,o]) => o?.alive &&
    Number.isFinite(o.playoffs) && o.playoffs > 0 && o.playoffs < .9995);
  if (contenders.some(([id]) => id === preferred)) return preferred;
  contenders.sort(([a,x],[b,y]) => Math.abs(x.playoffs-.5)-Math.abs(y.playoffs-.5) || a.localeCompare(b));
  return contenders[0]?.[0] ?? null;
}
const teamRow = (dialog, id) => dialog && [...dialog.querySelectorAll(".pl-row")].find(n => n.querySelector(".pl-ab")?.textContent === id);

export function selectTourTeam(dialog, id) {
  const row = teamRow(dialog, id);
  if (!row || !dialog.open) return false;
  row.click();
  return true;
}

// Clamp a target to both the app viewport and clipping scroll containers.
// Never highlight an invisible control behind an open native dialog.
function visibleRect(node) {
  if (Array.isArray(node)) {
    const rects = node.map(visibleRect).filter(Boolean);
    if (!rects.length) return null;
    const x = Math.min(...rects.map(r => r.x)), y = Math.min(...rects.map(r => r.y));
    return {x,y,width: Math.max(...rects.map(r => r.x+r.width))-x,height: Math.max(...rects.map(r => r.y+r.height))-y};
  }
  if (!node?.isConnected || !node.getClientRects().length) return null;
  const dialog = [...document.querySelectorAll("dialog[open]")].at(-1);
  if (dialog && !dialog.contains(node)) return null;
  let { left, top, right, bottom } = node.getBoundingClientRect();
  for (let p = node.parentElement; p && p !== document.body; p = p.parentElement) {
    const style = getComputedStyle(p), b = p.getBoundingClientRect();
    if (/auto|scroll|hidden|clip/.test(style.overflowX)) { left = Math.max(left, b.left); right = Math.min(right, b.right); }
    if (/auto|scroll|hidden|clip/.test(style.overflowY)) { top = Math.max(top, b.top); bottom = Math.min(bottom, b.bottom); }
  }
  left = Math.max(0, left); top = Math.max(0, top);
  const sticky = $(".filter-stick");
  if (!dialog && sticky && !sticky.contains(node)) {
    const b = sticky.getBoundingClientRect();
    if (b.top <= 1 && b.bottom > top && b.left < right && b.right > left) top = Math.max(top, b.bottom);
  }
  right = Math.min(window.innerWidth, right); bottom = Math.min(window.innerHeight, bottom);
  if (right - left < 3 || bottom - top < 3) return null;
  return { x: Math.round(left), y: Math.round(top), width: Math.round(right-left), height: Math.round(bottom-top) };
}

export function mountTourPreview({ league, seasonIndex, currentYear, apply }) {
  if (!tourPreview) return;
  document.documentElement.classList.add("tour-page-locked");
  const den = homeKey(league, "DEN");
  const years = seasonIndex.filter(e => e.season >= currentYear).map(e => e.season);
  const range = years.length ? years : [currentYear];
  let active = 0, queued = Promise.resolve(), demoGames, tracking = null, lastRect = "", raf = 0;
  let lastWelcomeKey = null;
  const reply = (type, data = {}) => window.parent.postMessage({ type, ...data }, location.origin);
  const close = () => { closeTile(); for (const d of document.querySelectorAll("dialog[open]")) d.close(); };
  const bears = (at = new Set()) => apply({ years: range, teams: new Set(["CHI"]), at, vs: new Set(), current: false });
  const bearsDenver = () => bears(new Set([den]));
  const gameData = () => demoGames ??= loadGames(seasonIndex.filter(e => e.season >= currentYear));
  const denverGames = all => upcomingDenverGames(league, all);
  const denverGame = all => denverGames(all).find(g => g.season === 2027) ?? denverGames(all)[0];
  const conditionalGame = all => all.find(g => g.season === 2027 && g.away === TOUR_BASE_TEAM && g.matchup === "interconference_17th" && typeof g.home !== "string") ??
    all.find(g => g.away === TOUR_BASE_TEAM && typeof g.home !== "string");
  const target = (resolve, extra = {}) => ({ resolve, ...extra });
  const center = (result) => {
    const node = result?.scrollTo?.() ?? result?.resolve?.();
    const first = Array.isArray(node) ? node.find(Boolean) : node;
    first?.scrollIntoView({ block: result?.scrollBlock ?? "center", inline: "nearest", behavior: "auto" });
  };
  const by = (selector, extra) => target(() => $(selector), extra);
  const findCell = game => game && [...document.querySelectorAll("#schedule .cell[data-game]")].find(n => n.dataset.game === game.id);
  const denPin = () => [...document.querySelectorAll(".st-map .pin")].find(n => n.getAttribute("data-key") === den);
  const activeDialog = selector => $(selector + "[open]");
  const welcomePins = () => {
    const keys = new Set(["MIA","KC","CHI"].map(team=>homeKey(league,team)));
    return [...document.querySelectorAll(".st-map .pin")].filter(n=>keys.has(n.getAttribute("data-key"))).map(n=>n.querySelector(".dot"));
  };

  function scheduleRect() {
    if (!tracking || raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (!tracking || tracking.token !== active) return;
      const rect = visibleRect(tracking.resolve?.());
      const anchorRect = visibleRect(tracking.anchor?.());
      const highlights = tracking.highlights?.().map(({id,node}) => ({id, rect:visibleRect(node)}));
      const protectedRects = tracking.protectedPins?.().map(visibleRect).filter(Boolean) ?? [];
      const stamp = JSON.stringify([rect, anchorRect, highlights, protectedRects]);
      if (stamp !== lastRect) {
        lastRect = stamp;
        reply("stadium-tour-target", { request: tracking.request, rect, anchorRect, highlights, protectedRects });
      }
    });
  }
  const mutations = new MutationObserver(scheduleRect);
  mutations.observe(document.body, { subtree: true, childList: true, attributes: true });
  document.addEventListener("scroll", e => {
    if (tracking?.chart && e.target.scrollTop > 0 && e.target.contains?.(tracking.chart())) showChart(e.target);
    scheduleRect();
  }, { capture: true, passive: true });
  window.addEventListener("resize", scheduleRect);
  const resize = new ResizeObserver(scheduleRect);
  resize.observe(document.documentElement);

  let playoffDemo;
  async function openPlayoffs(token) {
    // Reuse the selection on both slides and on back navigation. The
    // production league odds and Playoff Picture share the season cache.
    playoffDemo ??= (async () => {
      const entries = await standingsSeasons(seasonIndex);
      const latest = entries.at(-1);
      if (!latest) return { entries };
      const season = await loadSeason(latest);
      const odds = await activePlayoffOdds(league, season);
      return { entries, latest, odds, contender: chooseTourPlayoffTeam(odds) };
    })().catch(error => { playoffDemo = null; throw error; });
    const {entries, latest, odds, contender} = await playoffDemo;
    if (token !== active) return {};
    if (!latest) return { text: "Playoff standings and the Cheer Chart are not available for this season yet." };
    const team = contender ?? TOUR_BASE_TEAM;
    const dialog = await openLeaguePlayoffs(league, entries, latest.season, new Set([team]),
      { initialTeam: odds ? team : null });
    if (token !== active) return {};
    if (!odds) {
      return target(() => dialog.open ? dialog.querySelector(".pl-grid") : $("#playoffs-open"), {
        text: "Swipe between seasons to explore past playoff brackets and final seeds. The Playoff Picture and Cheer Chart are available during an active playoff race.",
        message: "Showing real standings from the most recent available season."
      });
    }
    const name = league.teamById.get(team)?.name ?? team;
    const message = contender ? `Showing the ${name} — still in the playoff hunt in the current model. Tour changes are not saved.`
      : `No unsettled playoff probability in the current model. Showing the ${name}' actual playoff picture.`;
    // Keep the same dialog and team, including any what-if picks.
    const chart = () => dialog.open ? dialog.querySelector(".pp-root") : null;
    for (let i = 0; i < 80 && token === active && dialog.open && !chart(); i++) {
      if (!dialog.querySelector(".sec-playoffs")) break;
      await pause(150);
    }
    return target(() => dialog.open ? [dialog.querySelector(".sec-playoffs summary"), dialog.querySelector(".pp-top")] : $("#playoffs-open"), {
      message, scrollTo: () => dialog.querySelector(".sec-playoffs summary"),
      chart: chart() ? chart : null,
      text: chart() ? undefined : "Explore the standings. The Cheer Chart is unavailable for this team right now."
    });
  }

  function showChart(scrollPane = null) {
    const current = tracking;
    const card = current?.chart?.();
    if (!card?.getClientRects().length) {
      if (!scrollPane) reply("stadium-tour-chart-shown", {request: current.request, unavailable:true});
      return;
    }
    const heading = card.querySelector("h3");
    // A fast swipe can carry the heading past the top in a single frame.
    if (scrollPane && heading.getBoundingClientRect().top >= scrollPane.getBoundingClientRect().bottom) return;
    current.resolve = current.chart;
    current.scrollTo = () => current.resolve()?.querySelector("h3");
    current.scrollBlock = "start";
    current.chart = null;
    if (!scrollPane) heading.scrollIntoView({block:"start", behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
    reply("stadium-tour-chart-shown", {request:current.request});
    scheduleRect();
  }

  async function navigate(step, token, example) {
    close();
    document.documentElement.classList.toggle("tour-welcome", step === "welcome" || step === "signin");
    if (["welcome", "signin"].includes(step)) {
      if (step === "welcome") {
        sessionStorage.setItem("nfl-schedule:stadiums-open", "1");
        sessionStorage.setItem("nfl-schedule:map-mode", "at");
        const selected = welcomeExampleView(league, range, example);
        if (!selected) return {};
        await apply(selected.view);
        if (token !== active) return {};
        const pin = selected.key && [...document.querySelectorAll(".st-map .pin")].find(n => n.getAttribute("data-key") === selected.key);
        pin?.classList.add("tour-example-pin");
        const message = pin ? `Showing ${selected.stadium} on the map. Tour changes are not saved.` :
          "Tour changes are not saved.";
        let matchup;
        if (selected.key) {
          const games = await loadGames(seasonIndex.filter(e => selected.view.years.includes(e.season)));
          if (token !== active) return {};
          matchup = welcomeMatchupSummary(league, games, selected);
        }
        return by(".st-map", {message, matchup, welcomeKey: selected.key, protectedPins: welcomePins, anchor: () => $(".st-map .tour-example-pin .dot")});
      }
      if (step === "signin") {
        // Return to the base-team header and keep the preview at the top,
        // rather than centering one control and pushing the others offscreen.
        const gameDay = $("#game-day-shortcut");
        if (gameDay) gameDay.open = false;
        await apply(welcomeExampleView(league, range).view);
        if (token !== active) return {};
        const controls = () => HEADER_GUIDE.map(({id,selector}) => ({id,node:$(selector)}));
        return target(() => controls().map(({node}) => node), {
          scrollTo: () => $(".masthead"), highlights: controls
        });
      }
    }
    if (step === "rotation") {
      await openRotation(league, currentYear, league.teamById.get(TOUR_BASE_TEAM)?.division, { focusStandings:true });
      return target(() => activeDialog(".rot-dialog")?.querySelector(".rot-standings-description") ?? $("#rotation-open"));
    }
    if (step === "picture") return openPlayoffs(token);
    if (step === "gameday-sort") {
      // Start with the actual division-grouped grid and let the user operate
      // the real timeline switch. Both the filter and sort state are isolated.
      sessionStorage.setItem("nfl-schedule:stadiums-open", "0");
      await apply(gameDayTourView(currentYear));
      if (token !== active) return {};
      const toggle = $(".tl-gameday-switch");
      if (!toggle) {
        return target(() => $(".season-head"), {
          scrollBlock: "start",
          text: "When the current season's schedule is announced, select multiple teams or All teams to use Game Day sorting. Switch between kickoff order and the division-grouped timeline.",
          message: "The Game Day toggle is unavailable in the loaded season."
        });
      }
      if (toggle.getAttribute("aria-checked") === "true") toggle.click();
      return target(() => $(".tl-gameday-switch"), {
        scrollTo: () => $(".season-head.has-gameday") ?? $(".tl-gameday-switch"), scrollBlock: "start"
      });
    }
    if (step === "teams" || step === "map") {
      sessionStorage.setItem("nfl-schedule:stadiums-open", "1");
      sessionStorage.setItem("nfl-schedule:map-mode", "at");
      await bears();
      return step === "teams" ? by("#picker-open") : target(() => [$(".st-mode"), denPin()], { scrollTo: () => denPin() ?? $(".st-mode") });
    }
    if (["stadium", "game"].includes(step)) {
      sessionStorage.setItem("nfl-schedule:map-mode", "at");
      sessionStorage.setItem("nfl-schedule:stadiums-open", "1");
      await bearsDenver();
      if (token !== active) return {};
      if (step === "stadium") {
        const facts = $(".sf-picked .sf-toggle");
        if (facts) facts.open = true;
        return target(() => $(".sf-picked .sf-toggle"), { scrollTo: () => $(".sf-picked .sf-toggle summary") });
      }
      const all = await gameData(), game = denverGame(all);
      if (token !== active) return {};
      const cell = findCell(game);
      const futureYears = [...new Set(denverGames(all).map(g => g.season))].sort();
      if (cell) {
        cell.scrollIntoView({ block: "center", inline: "center", behavior: "auto" });
        cell.click();
      }
      const facts = await loadFacts().catch(() => null);
      const future = facts?.stadiums?.["Empower Field at Mile High"]?.future;
      if (token !== active) return {};
      const text = gamePlanTourText(futureYears, game, future);
      return target(() => $(".tile") ? [$(".tile .fav-row"), $(".tile .star")] : findCell(game) ?? $("#schedule"), { text, scrollTo: () => $(".tile") ?? findCell(game) ?? $("#schedule") });
    }
    if (step === "plan" || step === "share") {
      const all = await gameData();
      if (token !== active) return {};
      const denGame = denverGame(all), slot = conditionalGame(all);
      if (!isFavorite("CHI")) toggleFavorite("CHI");
      for (const g of [denGame, slot].filter(Boolean)) if (!isInterested(g)) toggleInterested(g);
      sessionStorage.setItem("nfl-schedule:interested-open", "1");
      sessionStorage.setItem("nfl-schedule:stadiums-open", "1");
      await bearsDenver();
      if (token !== active) return {};
      const plan = $("#trip-slot .sec-plan");
      if (plan) plan.open = true;
      if (step === "share") return by("#trip-slot .copy-share");
      return target(() => $("#trip-slot .int-card[data-region]") ?? $("#trip-slot .sec-plan"));
    }
    if (step === "visits" || step === "stadium-list") {
      sessionStorage.setItem("nfl-schedule:stadiums-open", "1");
      sessionStorage.setItem("nfl-schedule:stadium-list-open", step === "stadium-list" ? "1" : "0");
      sessionStorage.setItem("nfl-schedule:visits-open", step === "visits" ? "1" : "0");
      sessionStorage.setItem("nfl-schedule:stadium-list-show", "changes");
      await bearsDenver();
      if (token !== active) return {};
      const list = $(".st-listbox"), visits = $(".st-visits");
      if (list) list.open = step === "stadium-list";
      if (visits) visits.open = step === "visits";
      return step === "visits" ? by(".st-visit-open") : target(() => $(".st-list-show") ?? $(".st-listbox summary"));
    }
    return {};
  }

  window.addEventListener("message", e => {
    if (e.source !== window.parent || e.origin !== location.origin) return;
    if (e.data?.type === "stadium-tour-chart") {
      if (tracking?.chart && tracking.request === e.data.request && tracking.token === active) showChart();
      return;
    }
    if (e.data?.type === "stadium-tour-recenter") {
      if (tracking && tracking.request === e.data.request && tracking.token === active) {
        const current = tracking;
        requestAnimationFrame(() => {
          if (current !== tracking || current.token !== active) return;
          center(current);
          scheduleRect();
        });
      }
      return;
    }
    if (e.data?.type !== "stadium-tour-step" || !TOUR_COMMANDS.has(e.data.step)) return;
    const { step, request, example } = e.data;
    if (example != null && (step !== "welcome" || !welcomeExampleView(league, range, example))) return;
    const token = ++active;
    tracking = null;
    if (step !== "welcome" || !example) {
      presentWelcomeFootball($(".st-map svg"), null, null, true);
      lastWelcomeKey = null;
    }
    queued = queued.catch(() => {}).then(async () => {
      if (token !== active) return;
      try {
        const result = await navigate(step, token, example);
        if (token !== active) return;
        center(result);
        if (step === "welcome" && example) {
          const ball = presentWelcomeFootball($(".st-map svg"), lastWelcomeKey, result?.welcomeKey,
            window.matchMedia("(prefers-reduced-motion: reduce)").matches);
          lastWelcomeKey = ball ? result.welcomeKey : null;
        }
        tracking = { request, token, chart: result?.chart, resolve: result?.resolve, scrollTo: result?.scrollTo, scrollBlock: result?.scrollBlock, anchor: result?.anchor, highlights: result?.highlights, protectedPins: result?.protectedPins };
        const rect = visibleRect(result?.resolve?.());
        const anchorRect = visibleRect(result?.anchor?.());
        const highlights = result?.highlights?.().map(({id,node}) => ({id, rect:visibleRect(node)}));
        const protectedRects = result?.protectedPins?.().map(visibleRect).filter(Boolean) ?? [];
        lastRect = JSON.stringify([rect, anchorRect, highlights, protectedRects]);
        reply("stadium-tour-result", { request, chart: Boolean(result?.chart), rect, anchorRect, highlights, protectedRects, message: result?.message, text: result?.text, matchup: result?.matchup });
        scheduleRect();
      } catch {
        if (token === active) reply("stadium-tour-result", { request, rect: null, message: "This view couldn't open automatically. You can still explore the actual app." });
      }
    });
  });
  reply("stadium-tour-ready");
}
