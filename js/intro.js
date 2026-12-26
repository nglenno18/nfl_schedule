// A replayable, read-only introduction. The practice controls deliberately
// never call the app's list writers, change filters, or touch browser storage.
import { loadSeason, loadGames, loadMap, loadFacts, gamesInView, sideLabel } from "./data.js";
import { allStadiums, homeKey, filterByStadium, filterByOpponent } from "./stadiums.js";
import { factToggle, futureTag, changing } from "./facts.js";
import { seasonBody } from "./rotation.js";
import { analyze, gameSwing, prepare, today } from "./playoffs.js";
import { copyText } from "./backup.js";

const el = (tag, cls, ...children) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  for (const child of children) if (child != null) n.append(child);
  return n;
};
const button = (label, action, cls = "intro-choice") => {
  const b = el("button", cls, label);
  b.type = "button";
  b.addEventListener("click", action);
  return b;
};
const pressed = (b, on) => { b.setAttribute("aria-pressed", String(on)); return b; };
const heading = (label) => el("h3", null, label);
const note = (label) => el("p", "intro-note", label);
const ordered = (games) => [...games].sort((a, b) => a.season - b.season || (a.date ?? "").localeCompare(b.date ?? ""));

/** Only the public app path and tour flag; never the sender's filters or lists. */
export const introductionLink = () => `${location.origin}${location.pathname}?intro=1`;

function clearIntroductionFlag() {
  const params = new URLSearchParams(location.search);
  if (params.get("intro") !== "1") return;
  params.delete("intro");
  const query = params.toString();
  history.replaceState(history.state, "", location.pathname + (query ? "?" + query : "") + location.hash);
}

export function initIntroduction(trigger, { league, seasonIndex, currentYear, explore }) {
  if (!trigger) return;
  trigger.disabled = false;
  const launch = () => openIntroduction({ trigger, league, seasonIndex, currentYear, explore });
  trigger.addEventListener("click", launch);
  // Run once after the initial app render; normal visits do not auto-open.
  return () => { if (new URLSearchParams(location.search).get("intro") === "1") launch(); };
}

export function openIntroduction({ trigger, league, seasonIndex, currentYear, explore }) {
  if (document.querySelector(".intro-dialog[open]")) return;
  const entries = seasonIndex.filter(e => e.season >= currentYear);
  const stadiums = allStadiums(league);
  const den = homeKey(league, "DEN");
  const demo = { team: "CHI", mode: "at", stadium: den, chosenGame: null, favorite: false,
    plan: new Map(), visits: new Set(), shared: new Set(), rotation: Math.max(0, seasonIndex.findIndex(e => e.season === currentYear)),
    conf: "NFC", playoffTeam: null, playoffGoal: "playoffs", outcome: null, changes: false };
  let page = 0, generation = 0, gamesPromise, mapPromise, factsPromise;
  const games = () => gamesPromise ??= loadGames(entries);
  const map = () => mapPromise ??= loadMap();
  const facts = () => factsPromise ??= loadFacts();
  const name = id => league.teamById.get(id)?.name ?? id;
  const pair = g => sideLabel(league, g.away) + " @ " + sideLabel(league, g.home);
  const current = () => seasonIndex.find(e => e.season === currentYear);
  const matches = async () => {
    const ids = new Set([demo.team]);
    const all = gamesInView(league, await games(), ids);
    const row = stadiums.get(demo.stadium);
    return ordered(demo.mode === "at"
      ? filterByStadium(league, all, new Set([demo.stadium]))
      : filterByOpponent(league, all, ids, new Set(row.hosts)));
  };
  const dlg = el("dialog", "intro-dialog");
  const title = el("h2", "intro-title");
  title.id = "intro-title";
  dlg.setAttribute("aria-labelledby", title.id);
  const close = button("×", () => dlg.close(), "intro-close");
  close.setAttribute("aria-label", "Close introduction");
  const counter = el("span", "intro-counter");
  const progress = el("progress", "intro-progress");
  progress.setAttribute("aria-label", "Introduction progress");
  const body = el("div", "intro-body");
  const back = button("Back", () => show(page - 1), "intro-secondary");
  const next = button("Next", () => page === steps.length - 1 ? dlg.close() : show(page + 1), "intro-primary");
  const skip = button("Exit tour", () => dlg.close(), "intro-skip");
  const actionBar = el("div", "intro-footer", skip, el("div", "intro-nav", back, next));

  const copiedStatus = el("p", "intro-copy-status");
  copiedStatus.setAttribute("role", "status");
  const copyField = el("textarea", "intro-copy-field");
  copyField.readOnly = true;
  copyField.spellcheck = false;
  copyField.rows = 2;
  copyField.setAttribute("aria-label", "Introduction link");
  const selectLink = button("Select link", () => {
    copyField.focus();
    copyField.select();
    copyField.setSelectionRange(0, copyField.value.length);
  }, "intro-choice");
  const manualCopy = el("div", "intro-copy-manual", copyField, selectLink);
  manualCopy.hidden = true;
  const copyFeedback = el("div", "intro-copy-feedback", copiedStatus, manualCopy);
  copyFeedback.hidden = true;
  const copy = button("Copy link", async () => {
    copy.disabled = true;
    copyField.value = introductionLink();
    copyFeedback.hidden = false;
    manualCopy.hidden = false; // legacy clipboard requires a rendered, selectable field
    copiedStatus.textContent = "Copying introduction link…";
    const ok = await copyText(copyField.value, copyField);
    if (!dlg.open) return;
    copiedStatus.textContent = ok ? "Introduction link copied." : "Clipboard access was blocked. Select the link below to copy it manually.";
    manualCopy.hidden = ok;
    copy.textContent = ok ? "✓ Copied" : "Copy link";
    copy.disabled = false;
    if (ok) copy.focus({ preventScroll: true });
  }, "intro-copy");
  copy.setAttribute("aria-label", "Copy introduction link");
  copy.title = "Copy a link that opens this introduction directly";
  dlg.append(el("header", "intro-header", el("div", null, el("span", "intro-kicker", "STADIUM SEASON"), counter),
    el("div", "intro-header-actions", copy, close)), progress, copyFeedback,
    el("div", "intro-scroll", title, body), actionBar);

  const live = (label, target) => button(label, () => {
    dlg.close();
    explore?.(target, { team: demo.team, stadium: demo.stadium, mode: demo.mode });
  }, "intro-live");
  function mountAsync(parent, promise, build) {
    const id = generation;
    parent.replaceChildren(note("Loading from Stadium Season…"));
    promise.then(data => {
      if (id === generation && dlg.open && parent.isConnected) parent.replaceChildren(build(data));
    }).catch(() => {
      if (id === generation && dlg.open && parent.isConnected) parent.replaceChildren(note("This preview couldn't load. You can still continue the introduction."));
    });
  }
  function select(label, options, value, change) {
    const s = el("select", null);
    s.setAttribute("aria-label", label);
    for (const [key, text] of options) s.append(new Option(text, key));
    s.value = value;
    s.addEventListener("change", () => change(s.value));
    return el("label", "intro-field", el("span", null, label), s);
  }
  function gameSummary(g) {
    return el("div", "intro-game-summary", el("b", null, pair(g)),
      el("span", null, String(g.season) + " season · " + (g.date ?? "Date TBD")),
      g.seasonStatus === "projected" ? el("small", "intro-projected", "Projected matchup") : null);
  }
  function gameRows(data, choose) {
    if (!data.length) return note("No matching future games in the available seasons.");
    return el("div", "intro-games", ...data.slice(0, 12).map(g => {
      const b = button("", () => choose(g), "intro-game");
      b.append(gameSummary(g), el("span", "intro-chevron", "›"));
      if (demo.chosenGame?.id === g.id) b.classList.add("selected");
      return b;
    }), data.length > 12 ? note("More games are available in the full timeline.") : null);
  }
  function demoMap(data, changed) {
    const row = stadiums.get(demo.stadium);
    const wrap = el("div", "intro-map");
    const ns = "http://www.w3.org/2000/svg";
    const svg = (tag, a) => {
      const n = document.createElementNS(ns, tag);
      for (const [k,v] of Object.entries(a)) n.setAttribute(k, v);
      return n;
    };
    const root = svg("svg", { viewBox: "0 0 " + data.width + " " + data.height, role: "group", "aria-label": "Practice stadium map; select a pin" });
    root.append(svg("path", {d: data.land, class: "land"}), svg("path", {d: data.borders, class: "borders"}));
    // A simplified map using the real map geometry. The dropdown offers every
    // stadium too, including overlapping pins and shared venues.
    for (const s of stadiums.values()) {
      const p = data.stadiums[s.name];
      if (!p) continue;
      const active = s.key === row.key, home = s.key === homeKey(league, demo.team);
      const label = s.name + " (" + s.hosts.map(name).join(" / ") + ")";
      const pin = svg("g", { transform: "translate(" + p.join(" ") + ")", tabindex: "0", role: "button", "aria-label": label, "aria-pressed": String(active), class: "intro-pin" + (active ? " active" : "") + (home ? " home" : "") });
      const tip = svg("title", {}); tip.textContent = label;
      pin.append(tip, svg("circle", {r: active ? 14 : 8}));
      if (active || home) { const t = svg("text", {y: -18, "text-anchor": "middle"}); t.textContent = active ? s.hosts.map(name).join("/") : demo.team; pin.append(t); }
      const pick = () => changed(s.key);
      pin.addEventListener("click", pick);
      pin.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      root.append(pin);
    }
    // Selected pin should stay visible if another pin is nearby.
    const active = root.querySelector(".active");
    if (active) root.append(active);
    wrap.append(root);
    return wrap;
  }

  const steps = [
    { title: "Every stadium, every season", render: () => el("div", "intro-welcome",
      el("div", "intro-hero", el("span", null, "EVERY STADIUM"), el("strong", null, "Every season."), el("p", null, "It’s never too early to start a Game Plan.")),
      el("p", null, "Ever wanted to see your team play in LA? Catch a game at Arrowhead? Visit Soldier Field before it changes? Stadium Season visualizes the NFL schedule with stadiums and locations at the center."),
      el("p", null, "Explore the future matchups, plan your road trips, and track the stadiums you’ve visited."),
      note("This guided practice uses sample selections and live schedule data. Nothing you select here is saved to your account.")) },
    { title: "Why do these teams play?", render: () => {
      const preview = el("div", "intro-preview");
      const year = el("strong", null);
      const prev = button("‹", () => { demo.rotation--; update(); }), nextYear = button("›", () => { demo.rotation++; update(); });
      prev.setAttribute("aria-label", "Previous division rotation season");
      nextYear.setAttribute("aria-label", "Next division rotation season");
      const rotation = el("div", "intro-rotation");
      function update() {
        const entry = seasonIndex[demo.rotation];
        year.textContent = entry.season;
        prev.disabled = demo.rotation === 0; nextYear.disabled = demo.rotation === seasonIndex.length - 1;
        // Separate container for each request prevents a slow prior year from replacing a newer one.
        const content = el("div"); rotation.replaceChildren(content);
        mountAsync(content, loadSeason(entry), season => seasonBody(league, season, league.teamById.get(demo.team).division));
      }
      preview.append(el("div", "intro-stepper", prev, year, nextYear), rotation);
      update();
      return el("div", null, el("p", null, "Division Rotation at the top of the home page shows the in-conference, cross-conference and 17th-game rules. Swipe or use the arrows in the full view to see how opponents rotate over time."),
        preview, live("Open Division Rotation in the app", "rotation"));
    }},
    { title: "Follow the playoff race", render: () => {
      const preview = el("div", "intro-preview");
      const entry = current()?.status === "in_progress" ? current() : seasonIndex.filter(e => e.status === "final").at(-1);
      const result = el("div");
      function showStandings(season) {
        const P = prepare(league, season);
        const table = el("div", "intro-standings");
        const analyses = new Map();
        const goals = [["playoffs", "Make playoffs"], ["division", "Win division"], ["top", "#1 seed"]];
        const pct = n => Math.round(n * 100) + "%";
        const draw = () => {
          const rows = today(P, demo.conf);
          table.replaceChildren(el("div", "intro-seg", ...["AFC", "NFC"].map(c => pressed(button(c, () => { demo.conf = c; demo.playoffTeam = null; demo.outcome = null; draw(); }), demo.conf === c))),
            ...rows.slice(0, 9).map((r, i) => {
              const row = button("", () => { demo.playoffTeam = r.team; demo.outcome = null; draw(); }, "intro-standings-row");
              row.append(el("span", null, String(r.seed)), el("b", null, name(r.team)), el("span", null, r.w + "–" + r.l + (r.t ? "–" + r.t : "")), el("span", "intro-chevron", "›"));
              row.setAttribute("aria-pressed", String(demo.playoffTeam === r.team));
              return el("div", null, i === 7 ? el("small", "intro-note", "Outside the top seven") : null, row);
            }));
          if (!demo.playoffTeam) return;
          const chart = el("div");
          table.append(el("div", "intro-playoff-detail",
            heading(name(demo.playoffTeam) + " · Playoff Picture"),
            el("div", "intro-seg", ...goals.map(([goal, label]) => pressed(button(label, () => { demo.playoffGoal = goal; demo.outcome = null; draw(); }), demo.playoffGoal === goal))),
            chart));
          const left = P.remaining.filter(g => g.home === demo.playoffTeam || g.away === demo.playoffTeam).length;
          // The real app only exposes the full simulation midway through the season.
          if (!P.remaining.length || left > 9) {
            chart.append(note(!P.remaining.length ? "The regular season is over. Open Playoff Standings to see the final seeds and bracket." : "The live Cheer Chart becomes available later in the season."));
            return;
          }
          if (!analyses.has(demo.playoffTeam)) {
            const team = demo.playoffTeam;
            analyses.set(team, new Promise(resolve => setTimeout(resolve, 0)).then(() => analyze(P, team, { perBucket: 100 })));
          }
          mountAsync(chart, analyses.get(demo.playoffTeam), A => {
            const goal = demo.playoffGoal;
            const swings = gameSwing(A, goal);
            const rows = swings.map((rates, i) => ({ rates, i, g: P.remaining[i] })).filter(r => r.rates)
              .sort((a,b) => Math.abs(b.rates[0]-b.rates[1]) - Math.abs(a.rates[0]-a.rates[1])).slice(0, 3);
            const pick = demo.outcome && rows.find(r => r.i === demo.outcome.i);
            const rate = pick ? pick.rates[demo.outcome.team === pick.g.home ? 0 : 1] : A.odds[goal];
            const status = el("div", "intro-odds", el("strong", null, pct(rate)), el("span", null, pick ? "if " + name(demo.outcome.team) + " win" : "practice estimate"));
            return el("div", null, status,
              heading("Cheer Chart · practice"),
              note("Tap a winner to see how that game could affect the selected goal."),
              ...rows.map(({g, i, rates}) => el("div", "intro-cheer-row",
                el("b", null, name(g.away) + " @ " + name(g.home)),
                el("div", "intro-seg", ...[[g.away, rates[1]], [g.home, rates[0]]].map(([team, value]) =>
                  pressed(button(name(team) + " · " + pct(value), () => { demo.outcome = {i, team}; draw(); }), demo.outcome?.i === i && demo.outcome?.team === team))))),
              pick ? button("Clear practice pick", () => { demo.outcome = null; draw(); }) : null,
              note("Quick illustrative simulation of the remaining schedule, using coin flips. For full odds, scenarios and multiple what-if picks, open the live Playoff Picture."));
          });
        };
        draw();
        return table;
      }
      if (entry) mountAsync(result, loadSeason(entry), showStandings);
      else result.append(note("No standings are available right now."));
      preview.append(heading(entry ? entry.season + " standings preview" : "Standings preview"), result);
      return el("div", null, el("p", null, "Playoff Standings appears when standings are available, with the live race (including In the Hunt) from the second half of the season and brackets for completed seasons. Select a team to explore its Playoff Picture and the Cheer Chart (Root for)."),
        preview, live("Open Playoff Standings in the app", "playoffs"));
    }},
    { title: "Find your next road trip", render: () => {
      const preview = el("div", "intro-preview");
      const mapBox = el("div"), results = el("div");
      const teamOptions = league.teams.map(t => [t.id, t.location + " " + t.name]);
      const stadiumOptions = [...stadiums.values()].map(s => [s.key, s.name + " · " + s.city]);
      const redraw = (key) => { demo.stadium = key; demo.chosenGame = null; draw(); };
      function draw() {
        preview.replaceChildren(select("Your Teams", teamOptions, demo.team, value => { demo.team = value; demo.chosenGame = null; demo.favorite = false; draw(); }),
          el("div", "intro-seg", ...[["at", "Games at this stadium"], ["vs", "Games vs this team"]].map(([key, label]) => pressed(button(label, () => { demo.mode = key; demo.chosenGame = null; draw(); }), demo.mode === key))),
          select("Stadium to explore", stadiumOptions, demo.stadium, redraw), mapBox, results);
        // Replace async slots rather than updating detached/outdated results.
        const m = el("div"), r = el("div");
        mapBox.replaceChildren(m); results.replaceChildren(r);
        mountAsync(m, map(), data => demoMap(data, redraw));
        mountAsync(r, matches(), data => el("div", null, heading(data.length + " upcoming match" + (data.length === 1 ? "" : "es")),
          note("Tap a game to carry it into the timeline step."),
          gameRows(data, g => { demo.chosenGame = g; show(page + 1); })));
      }
      draw();
      return el("div", null, el("p", null, "Let’s start with the Bears and Denver. Select a team and tap a stadium. Games at this stadium only includes games there; Games vs this team also includes home games against that opponent."),
        note("The map looks ahead using the available seasons. Change the date range on the home page to narrow the timeline."),
        preview, live("Explore these filters in the app", "map"));
    }},
    { title: "Look inside the stadium", render: () => {
      const row = stadiums.get(demo.stadium);
      const preview = el("div", "intro-preview");
      mountAsync(preview, facts(), data => {
        const card = factToggle(league, data, row, { title: true, open: true });
        return card ?? note("Stadium facts are not available for this venue.");
      });
      return el("div", null, el("p", null, "The stadium card shows capacity, ratings, roof and field material, souvenirs and planned changes. If a venue is being replaced or renovated, you can decide when to make your trip."),
        preview, note("Dates for proposed stadium changes may change."));
    }},
    { title: "Read the timeline & build a Game Plan", render: () => {
      const preview = el("div", "intro-preview");
      function detail(g) {
        demo.chosenGame = g;
        const ticket = button("", () => {
          demo.plan.has(g.id) ? demo.plan.delete(g.id) : demo.plan.set(g.id, g);
          sync();
        }, "intro-ticket");
        const fav = button("", () => { demo.favorite = !demo.favorite; sync(); });
        function sync() {
          ticket.textContent = demo.plan.has(g.id) ? "✓ In practice Game Plan" : "＋ Add to practice Game Plan";
          pressed(ticket, demo.plan.has(g.id));
          fav.textContent = (demo.favorite ? "★ " : "☆ ") + name(demo.team);
          pressed(fav, demo.favorite);
        }
        sync();
        return el("div", "intro-game-detail", gameSummary(g), el("div", "intro-seg", fav, ticket),
          heading("Why they play"), el("p", null, g.explanation ?? "The full timeline shows the matchup's scheduling rule when available."),
          note("Projected matchups are based on the NFL formula; exact dates and times are not set until the schedule is announced."));
      }
      mountAsync(preview, matches(), data => {
        const selected = data.find(g => g.id === demo.chosenGame?.id) ?? data[0];
        const details = el("div");
        if (selected) details.append(detail(selected));
        return el("div", null, heading("Choose a matchup"), gameRows(data, g => { details.replaceChildren(detail(g)); }), details);
      });
      return el("div", null, el("p", null, "Tap a game square in the actual timeline to see its date, opponent and why they play. Try the favorite star and Game Plan ticket here. The plan lives beneath the Stadium Map."),
        preview);
    }},
    { title: "Your Game Plan, wherever you go", render: () => {
      const preview = el("div", "intro-preview");
      const draw = () => preview.replaceChildren(heading("Game Plan · practice"),
        demo.plan.size ? el("div", "intro-games", ...[...demo.plan.values()].map(g => el("div", "intro-plan-card", gameSummary(g), button("Remove", () => { demo.plan.delete(g.id); draw(); })))) : note("No practice games yet. Go back to add one."),
        el("details", "intro-example", el("summary", null, "What if the opponent isn’t decided?"), el("p", null, "A standings-based matchup may depend on your team’s finishing position. The map can highlight all four potential stadiums until the opponent is determined.")),
        heading("Sharing a Game Plan"), el("p", null, "A shared list is read-only until the recipient chooses what to save."),
        ...[...demo.plan.values()].map(g => {
          const input = el("input"); input.type = "checkbox"; input.checked = demo.shared.has(g.id);
          input.addEventListener("change", () => input.checked ? demo.shared.add(g.id) : demo.shared.delete(g.id));
          return el("label", "intro-shared-choice", input, gameSummary(g));
        }),
        demo.plan.size ? button("Preview save selected", () => {
          const n = [...demo.plan.keys()].filter(id => demo.shared.has(id)).length;
          feedback.textContent = n ? n + " game" + (n === 1 ? "" : "s") + " selected. In the app only those games would be copied." : "Select a game first.";
        }, "intro-ticket") : null,
        feedback);
      const feedback = el("p", "intro-note"); feedback.setAttribute("role", "status");
      draw();
      return el("div", null, el("p", null, "Plan future trips from one place. Share your Game Plan with friends, and choose individual games to add from a link someone sends you. Sign in with Google to keep your lists synced across devices."),
        preview, live("Show my real Game Plan", "plan"));
    }},
    { title: "Track every stadium you visit", render: () => {
      const preview = el("div", "intro-preview");
      const row = stadiums.get(demo.stadium);
      const visit = button("", () => { demo.visits.has(row.key) ? demo.visits.delete(row.key) : demo.visits.add(row.key); sync(); });
      const sync = () => { visit.textContent = demo.visits.has(row.key) ? "✓ Practice visit recorded" : "＋ Record a practice visit"; pressed(visit, demo.visits.has(row.key)); };
      sync();
      const list = el("div");
      function update() {
        const target = el("div"); list.replaceChildren(target);
        mountAsync(target, facts(), data => {
          const rows = demo.changes ? changing(data, [...stadiums.values()]) : [...stadiums.values()];
          return el("div", "intro-stadium-list", ...rows.slice(0, 7).map(s => el("div", null, el("b", null, s.name), el("span", "intro-note", futureTag(data.stadiums[s.name]) ?? s.city))), rows.length > 7 ? note("Open the Stadium List for all venues.") : null);
        });
      }
      const all = button("All stadiums", () => { demo.changes = false; set(); });
      const changes = button("Stadium changes", () => { demo.changes = true; set(); });
      function set() { pressed(all, !demo.changes); pressed(changes, demo.changes); update(); }
      preview.append(heading("My Visits · practice"), el("b", null, row.name), visit, heading("Stadium List"), el("div", "intro-seg", all, changes), list);
      set();
      return el("div", null, el("p", null, "My Visits lets you record the stadiums you’ve visited. Stadium List lets you browse venues and filter for upcoming renovations or replacement plans."),
        preview, live("Show My Visits in the app", "visits"), live("Show the Stadium List", "stadiums"));
    }},
    { title: "Make every season count", render: () => el("div", "intro-welcome",
      el("div", "intro-hero", el("span", null, "STADIUM SEASON"), el("strong", null, "Your next trip awaits.")),
      el("p", null, "Discover matchups you didn't know were coming and stadiums you didn't know were changing. Start with your favorite teams, find the games you want to see, and build your Game Plan."),
      note("Your practice favorites, picks, visits and games won’t be saved. You can replay this introduction any time from the button beside your Google profile."),
      live("Find my next game", "map")) }
  ];
  function show(index) {
    page = Math.min(steps.length - 1, Math.max(0, index));
    generation++;
    const step = steps[page];
    title.textContent = step.title;
    counter.textContent = (page + 1) + " of " + steps.length;
    progress.max = steps.length; progress.value = page + 1;
    back.disabled = page === 0;
    next.textContent = page === steps.length - 1 ? "Start exploring" : "Next";
    body.replaceChildren(step.render());
    body.parentElement.scrollTop = 0;
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
  dlg.addEventListener("close", () => {
    generation++;
    dlg.remove();
    clearIntroductionFlag();
    if (!document.querySelector("dialog[open]")) trigger?.focus({ preventScroll: true });
  });
  document.body.append(dlg);
  dlg.showModal();
  show(0);
}
