// The recipient chooses which items to copy; the sender's shared view stays read-only.
import { sideLabel } from "./data.js";
import { allStadiums } from "./stadiums.js";

function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c != null) e.append(c);
  return e;
}

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" });
function day(date) {
  const d = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? date : dateFormat.format(d);
}

export function openSharedImport(league, view, games, onSave) {
  const entries = [];
  const byId = new Map(games.map((g) => [g.id, g]));
  const stadiums = allStadiums(league);
  const name = (side) => side == null || (typeof side !== "string" && !side.division)
    ? "Unknown team" : sideLabel(league, side);

  const choice = (item, title, detail) => {
    const input = el("input");
    input.type = "checkbox";
    entries.push({ input, ...item });
    return el("label", "shared-choice", input, el("span", null, el("b", null, title), el("small", null, detail)));
  };
  const list = el("div", "rot-scroll shared-import-list");
  const button = (label, cls = "") => Object.assign(el("button", `int-tool ${cls}`, label), { type: "button" });
  const all = button("Select all"), clear = button("Clear");
  list.append(el("div", "shared-import-tools", all, clear));
  if (view.plan.length) {
    const group = el("fieldset", null, el("legend", null, "Game Plan"));
    // Newest season first, then newest scheduled date. Unknown dates go last
    // within their season; never reorder the shared list itself.
    const plan = [...view.plan].sort((a, b) => b.season - a.season ||
      (byId.get(b.id)?.date ?? "").localeCompare(byId.get(a.id)?.date ?? "") || a.id.localeCompare(b.id));
    for (const e of plan) {
      const g = byId.get(e.id);
      const detail = g?.date ? `${day(g.date)} · ${e.season} season` : `${e.season} season · Date TBD`;
      group.append(choice({ gameId: e.id }, `${name(e.away)} @ ${name(e.home)}`, detail));
    }
    list.append(group);
  }
  if (Object.keys(view.visits).length) {
    const group = el("fieldset", null, el("legend", null, "My Visits"),
      el("p", "muted", "Only select visits you also made."));
    // Sort each individual visit across all stadiums, oldest to newest.
    const visits = Object.entries(view.visits).flatMap(([key, dates]) => dates.map(date => ({ key, date })))
      .sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key));
    for (const { key, date } of visits) {
      const stadium = stadiums.get(key);
      group.append(choice({ key, date }, stadium?.name ?? key,
        [day(date), stadium?.city].filter(Boolean).join(" · ")));
    }
    list.append(group);
  }
  const title = el("b", null, "Choose what to save");
  title.id = "shared-import-title";
  const close = el("button", "rot-close", "×");
  close.type = "button";
  close.setAttribute("aria-label", "Close");
  const count = el("output");
  count.setAttribute("aria-live", "polite");
  const save = button("Save selected", "shared-confirm");
  const cancel = button("Cancel");
  const dlg = el("dialog", "rot-dialog shared-import",
    el("div", "rot-top", el("div", "rot-title", title, el("span", "muted", "Select the games and visits to add to your lists.")), close),
    list, el("div", "shared-import-footer", count, el("div", "shared-import-tools", cancel, save)));
  dlg.setAttribute("aria-labelledby", title.id);

  const selected = () => entries.filter((entry) => entry.input.checked);
  function update() {
    const n = selected().length;
    count.textContent = `${n} of ${entries.length} selected`;
    save.disabled = clear.disabled = n === 0;
    all.disabled = n === entries.length;
  }
  const toggleAll = (checked) => { for (const e of entries) e.input.checked = checked; update(); };
  list.addEventListener("change", update);
  all.addEventListener("click", () => toggleAll(true));
  clear.addEventListener("click", () => toggleAll(false));
  close.addEventListener("click", () => dlg.close());
  cancel.addEventListener("click", () => dlg.close());
  dlg.addEventListener("close", () => dlg.remove());
  save.addEventListener("click", () => {
    const gameIds = new Set(), visitDates = new Map();
    for (const e of selected()) {
      if (e.gameId != null) gameIds.add(e.gameId);
      else {
        if (!visitDates.has(e.key)) visitDates.set(e.key, new Set());
        visitDates.get(e.key).add(e.date);
      }
    }
    if (!gameIds.size && !visitDates.size) return;
    dlg.close();
    onSave({ gameIds, visitDates });
  });
  update();
  document.body.append(dlg);
  dlg.showModal();
}
