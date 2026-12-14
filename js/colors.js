// Team colours as CSS variables, shared by the picker, chips and map.

/** Relative luminance of a #rrggbb colour (0 = black, 1 = white). */
export const luminance = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);

/**
 * Give an element a team's colours: --t1 primary, --t2 secondary, --tfg text
 * on the primary, --t-bright a colour that still shows on a dark page.
 */
export function paintTeam(node, team) {
  const [a, c] = team?.colors ?? [];
  if (!a) return;
  node.classList.add("tc");
  node.style.setProperty("--t1", a);
  node.style.setProperty("--t2", c ?? a);
  node.style.setProperty("--tfg", luminance(a) > 0.35 ? "#111" : "#fff");
  // On a dark page a near-black primary disappears: use the secondary there instead.
  node.style.setProperty("--t-bright", luminance(a) < 0.04 && c ? c : a);
}
