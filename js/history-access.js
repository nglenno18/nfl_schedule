// UI rollout on a public static site. This does not protect files or authorize writes.
import { tourPreview } from "./storage.js";

const ownerDigest = "21bcfc2189d82d42bdcf1f188d5e9dcf137406a87a41186970fbcd41517dceaa";
let enabled = false;
let revision = 0;
export const canShowHistory = () => enabled;

// Revoke immediately, including while an earlier account's token is resolving.
export async function refreshHistoryAccess(user, getToken) {
  const current = ++revision;
  const update = value => {
    if (current !== revision || enabled === value) return;
    enabled = value;
    document.dispatchEvent(new Event("history-access-change"));
  };
  update(false);
  if (tourPreview || !user) return;
  try {
    const { claims, signInProvider } = await getToken(user);
    if (signInProvider !== "google.com" || claims.email_verified !== true ||
        claims.sub !== user.uid || typeof claims.email !== "string") return;
    const input = new TextEncoder().encode(claims.email.trim().toLowerCase());
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", input));
    update(Array.from(digest, b => b.toString(16).padStart(2, "0")).join("") === ownerDigest);
  } catch {
    // Failed or unavailable authentication leaves the modern schedule usable.
  }
}
