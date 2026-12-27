// The tour runs the actual app in a same-origin frame, but all of its app
// storage is a private in-memory store. Normal pages use browser storage as
// before; looking at a tour link outside the frame never enables demo mode.
export const tourPreview = typeof window !== "undefined" && !!window.parent &&
  window.parent !== window && new URLSearchParams(globalThis.location?.search ?? "").get("tour-preview") === "1";

function memoryStorage() {
  const entries = new Map();
  return {
    getItem: key => entries.get(String(key)) ?? null,
    setItem: (key, value) => entries.set(String(key), String(value)),
    removeItem: key => entries.delete(String(key)),
    clear: () => entries.clear(),
  };
}

// Resolve the real storage lazily so private-mode exceptions remain catchable
// at the existing call sites and no storage is accessed on module import.
const browserStorage = name => ({
  getItem: key => globalThis[name].getItem(key),
  setItem: (key, value) => globalThis[name].setItem(key, value),
  removeItem: key => globalThis[name].removeItem(key),
  clear: () => globalThis[name].clear(),
});
export const localStorage = tourPreview ? memoryStorage() : browserStorage("localStorage");
export const sessionStorage = tourPreview ? memoryStorage() : browserStorage("sessionStorage");
