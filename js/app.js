// Scaffold only: proves the data loads. The filters and calendar view come in step 3.
import { loadLeague, loadSeasonIndex } from "./data.js";

const $ = (sel) => document.querySelector(sel);

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

async function main() {
  try {
    const [league, seasons] = await Promise.all([loadLeague(), loadSeasonIndex()]);

    const grid = $("#divisions");
    for (const conf of league.conferences) {
      for (const div of league.divisions.filter((d) => d.conference === conf.id)) {
        const card = el("section", null, "division");
        card.append(el("h3", div.name));
        const list = el("ul");
        for (const id of div.teams) {
          const t = league.teamById.get(id);
          list.append(el("li", `${t.location} ${t.name}`));
        }
        card.append(list);
        grid.append(card);
      }
    }

    $("#seasons").textContent = seasons.length
      ? seasons.map((s) => `${s.season} (${s.status})`).join(", ")
      : "No season files yet. They arrive in step 2.";
  } catch (err) {
    $("#status").textContent = `Could not load data: ${err.message}`;
  }
}

main();
