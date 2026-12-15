// The header of a collapsible section under the map (Game Plan, My Visits,
// Stadium List): a colored icon, a title, a one-line count, and a chevron.

export function sectionSummary(icon, title, sub, ...extra) {
  const s = document.createElement("summary");
  const ic = Object.assign(document.createElement("span"), { className: "sec-icon", textContent: icon });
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
