// Keep buttons in the map, trip planner and playoff views independent of the
// schedule renderer. The app opens the same sheet used by timeline cells.
export function gameButton(game, cls, ...children) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = cls + " game-open";
  button.setAttribute("aria-haspopup", "dialog");
  button.append(...children);
  button.addEventListener("click", event => {
    event.stopPropagation();
    button.dispatchEvent(new CustomEvent("open-matchup", { bubbles:true, detail:game }));
  });
  return button;
}
