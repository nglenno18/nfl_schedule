export function journey(year, id = "", event = "") {
  const params = new URLSearchParams({view:"history", year, mode:id ? "franchise" : "full"});
  if (id) params.set("entity", id);
  if (event) params.set("event", event);
  return "#" + params;
}
