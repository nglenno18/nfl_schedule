import { buildCatalog } from "./history-model.js";
import { sectionSummary } from "./section.js";
import { canShowHistory } from "./history-access.js";

let catalog;
async function read(key) {
  const response = await fetch(new URL("../data/history/"+key+".json", import.meta.url));
  if (!response.ok) throw Error(key);
  return response.json();
}

export function journey(year, id = "", event = "") {
  const params = new URLSearchParams({view:"history", year, mode:id ? "franchise" : "full"});
  if (id) params.set("entity", id);
  if (event) params.set("event", event);
  return "#" + params;
}

function link(text, href) {
  const a = document.createElement("a");
  a.href = href;
  a.textContent = text;
  return a;
}

// Limit the event list to the displayed seasons. Keep the journey available
// even in a quiet year when the visitor has selected a team or group.
export async function seasonContext(root, years, ids, label, lazy = false) {
  if (!canShowHistory()) return;
  const selected = new Set(ids);
  const single = selected.size === 1 ? ids[0] : "";
  const panel = document.createElement("details");
  panel.className = "sec season-history";
  root.append(panel);
  const summary = sectionSummary("↶", "History", label || String(years[0]));
  const body = document.createElement("div");
  panel.append(summary, body);
  if (lazy) {
    body.textContent = "Loading history…";
    await new Promise(resolve => panel.addEventListener("toggle", resolve, {once:true}));
    if (!canShowHistory() || !panel.isConnected) return;
    body.replaceChildren();
  }
  try {
    catalog ??= Promise.all(["manifest","periods","moves","links","alignments","sources"].map(read))
      .then(data => buildCatalog(...data)).catch(error => { catalog = null; throw error; });
    const c = await catalog;
    if (!panel.isConnected || !canShowHistory()) return;
    const events = c.events.filter(e => years.includes(e.year) &&
      (!selected.size || !e.ids.length || e.ids.some(id => selected.has(id))));
    if (!events.length && !selected.size) { panel.remove(); return; }
    const year = Math.min(years[0], c.last);
    const sub = summary.querySelector(".sec-sub");
    sub.textContent = [label, events.length ? events.length+" season change"+(events.length===1?"":"s") : "Explore earlier seasons"].filter(Boolean).join(" · ");
    if (!lazy) panel.open = !!events.length;
    for (const e of events) {
      const item = document.createElement("article");
      const heading = link(e.year+" · "+e.title, journey(e.year, e.ids.includes(single)?single:"", e.key));
      const note = document.createElement("p");
      note.textContent = (e.status==="verified"?"":e.status+" · ") + e.description;
      item.append(heading,note);
      body.append(item);
    }
    body.append(link(single ? "Explore franchise history →" : "Open Time Machine →", journey(year, single)));
    if (ids.length > 1) {
      const group = document.createElement("div");
      group.className = "season-members";
      for (const id of ids) {
        const team = c.identities.find(t => t.id===id && t.start<=year && year<t.end);
        if (team) group.append(link(team.name, journey(year,id)));
      }
      body.append(group);
    }
  } catch {
    if (panel.isConnected && canShowHistory()) body.append(link("Explore History →", journey(years[0], single)));
  }
}
