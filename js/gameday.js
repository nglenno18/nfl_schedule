// Game-day labels and chronology shared by the calendar and weekly shortcut.
// NFL schedule dates identify holidays; kickoff times render in the viewer's
// time zone, just as they do on the existing game cards.
import { isDecided } from "./data.js";

const nflDate = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });
const weekdayUTC = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" });
const weekdayLocal = new Intl.DateTimeFormat("en-US", { weekday: "short" });
const timeLocal = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: true });

function kickoff(g) {
  if (!isDecided(g.kickoff)) return null;
  const d = new Date(g.kickoff);
  return Number.isFinite(d.getTime()) ? d : null;
}

function isoDay(d) {
  const parts = Object.fromEntries(nflDate.formatToParts(d).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** The NFL's listed game date, not the viewer's potentially different date. */
export function scheduleDay(g) {
  if (typeof g.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(g.date)) return g.date;
  const d = kickoff(g);
  return d ? isoDay(d) : null;
}

export function holidayName(date) {
  if (!date) return null;
  const d = new Date(`${date}T12:00:00Z`);
  const month = d.getUTCMonth() + 1, day = d.getUTCDate(), weekday = d.getUTCDay();
  if (month === 11 && day >= 22 && day <= 28 && weekday === 4) return "Thanksgiving";
  if (month === 11 && day >= 23 && day <= 29 && weekday === 5) return "Black Friday";
  if (month === 12 && day === 24) return "Christmas Eve";
  if (month === 12 && day === 25) return "Christmas";
  if (month === 12 && day === 31) return "New Year's Eve";
  if (month === 1 && day === 1) return "New Year's Day";
  return null;
}

export function gameDayInfo(g) {
  const date = scheduleDay(g), d = kickoff(g);
  const dateObj = date ? new Date(`${date}T12:00:00Z`) : null;
  const day = d ? weekdayLocal.format(d) : dateObj ? weekdayUTC.format(dateObj) : null;
  const holiday = holidayName(date);
  const category = holiday ? "holiday" : dateObj?.getUTCDay() === 6 ? "saturday" : "";
  const time = d ? timeLocal.format(d) : null;
  // Compact, but retains both minutes and AM/PM.
  const compactTime = time ? time.replace(/\s*AM$/i, "a").replace(/\s*PM$/i, "p") : null;
  const network = typeof g.network === "string" && g.network.trim() ? g.network.trim() : "TBD";
  return { date, day, time, compactTime, holiday, category, network };
}

/** Dates first, then kickoff instants; known-date/unknown-time games come last
 * on that date and unknown dates come last for the week. Stable across rerenders.
 */
export function compareKickoff(a, b) {
  const da = scheduleDay(a), db = scheduleDay(b);
  if (da !== db) return da === null ? 1 : db === null ? -1 : da.localeCompare(db);
  const ta = kickoff(a)?.getTime() ?? Infinity, tb = kickoff(b)?.getTime() ?? Infinity;
  return (ta === tb ? 0 : ta - tb) || a.id.localeCompare(b.id);
}

/** The weekly shortcut uses one full-width day section, then one row per
 * common kickoff instant (including date/time TBD). Keep the original games
 * for the existing clickable game details.
 */
export function groupGameDays(games) {
  const groups = new Map();
  for (const game of [...games].sort(compareKickoff)) {
    const info = gameDayInfo(game);
    if (!groups.has(info.date)) groups.set(info.date, { date: info.date, info, slots: new Map() });
    const day = groups.get(info.date);
    const instant = kickoff(game)?.getTime() ?? null;
    if (!day.slots.has(instant)) day.slots.set(instant, { time: info.time, games: [] });
    day.slots.get(instant).games.push(game);
  }
  return [...groups.values()].map(({ date, info, slots }) => ({ date, info, slots: [...slots.values()] }));
}

/** Each real matchup appears once, regardless of how many teams are selected. */
export function chronologicalWeeks(games, weeks) {
  const columns = Array.from({ length: weeks }, () => []);
  const seen = new Set();
  for (const g of games) {
    if (seen.has(g.id) || !Number.isInteger(g.week) || g.week < 1 || g.week > weeks) continue;
    seen.add(g.id);
    columns[g.week - 1].push(g);
  }
  return columns.map((column) => column.sort(compareKickoff));
}

/** Next week with games still to kick off, independent of all view filters.
 * Never mistake an already-started game with a missing score for an upcoming one.
 * Once the current slate is over, advance to the next scheduled slate.
 */
export function upcomingWeek(season, now = new Date()) {
  if (!season || season.status === "projected" || season.status === "final") return null;
  const today = isoDay(now);
  const unplayed = season.games.filter((g) => Number.isInteger(g.week) && !isDecided(g.result));
  const future = unplayed.filter((g) => {
    const start = kickoff(g);
    return start ? start >= now : scheduleDay(g) !== null && scheduleDay(g) >= today;
  });
  // If the remaining slate doesn't yet have dates (e.g. a late-season flex),
  // retain its week and show the exact TBD status instead of guessing.
  const latestPlayed = Math.max(0, ...season.games.filter((g) => isDecided(g.result)).map((g) => g.week ?? 0));
  const unknown = unplayed.filter((g) => !scheduleDay(g) && g.week >= latestPlayed);
  const candidates = [...future, ...unknown];
  if (!candidates.length) return null;
  const week = Math.min(...candidates.map((g) => g.week));
  return { week, games: candidates.filter((g) => g.week === week).sort(compareKickoff) };
}
