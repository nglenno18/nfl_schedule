// The header of a collapsible section under the map (Game Plan, My Visits,
// Stadium List): a colored icon, a title, a one-line count, and a chevron.

export function sectionSummary(icon, title, sub, ...extra) {
  const s = document.createElement("summary");
  const ic = Object.assign(document.createElement("span"), { className: "sec-icon" });
  ic.append(icon); // text or an icon element
  ic.setAttribute("aria-hidden", "true");
  const text = Object.assign(document.createElement("span"), { className: "sec-text" });
  const t = Object.assign(document.createElement("span"), { className: "sec-title", textContent: title });
  const d = Object.assign(document.createElement("span"), { className: "sec-sub", textContent: sub });
  d.append(...extra);
  text.append(t, d);
  const chev = Object.assign(document.createElement("span"), { className: "sec-chev", textContent: "▾" });
  chev.setAttribute("aria-hidden", "true");
  s.append(ic, text, chev);
  return s;
}

/** Game Plan's mark: a ticket, drawn in the text colour. */
export function ticketIcon() {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("aria-hidden", "true");
  s.setAttribute("class", "ticket-ic");
  s.innerHTML = '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M15 7.5v9" stroke="currentColor" stroke-width="2" stroke-dasharray="2 2"/>';
  return s;
}
