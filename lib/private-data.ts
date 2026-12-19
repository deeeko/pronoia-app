import {
  IDLE_PIN_STORAGE_KEY,
  IDLE_WEBAUTHN_STORAGE_KEY,
} from "@/lib/security";
import {
  KEEP_CARD_STORAGE_KEY,
  OFFLINE_STORAGE_KEY,
} from "@/lib/offline";

const PRIVATE_CACHE_PREFIXES = ["pronoia-shell", "pronoia-private"];

/*
 * Clear device-local private data on sign-out: offline card cache, keep-card
 * preference, responder unlock handoff, idle-lock credentials, and the
 * service-worker caches that hold private /app routes. Public first-aid caches
 * are left alone.
 */
export async function clearPrivateOfflineData(): Promise<void> {
  if (typeof window !== "undefined") {
    try {
      const localKeys = [
        OFFLINE_STORAGE_KEY,
        KEEP_CARD_STORAGE_KEY,
        IDLE_PIN_STORAGE_KEY,
        IDLE_WEBAUTHN_STORAGE_KEY,
      ];
      for (const key of localKeys) window.localStorage.removeItem(key);
      for (let index = window.localStorage.length - 1; index >= 0; index -= 1) {
        const key = window.localStorage.key(index);
        if (
          key &&
          (key.startsWith("pronoia.offline.") || key.startsWith("pronoia.keep-card."))
        ) {
          window.localStorage.removeItem(key);
        }
      }
      for (let index = window.sessionStorage.length - 1; index >= 0; index -= 1) {
        const key = window.sessionStorage.key(index);
        if (key?.startsWith("pronoia.responder.unlocked.")) {
          window.sessionStorage.removeItem(key);
        }
      }
    } catch {
      // Storage may be blocked; still clear service-worker caches below.
    }
  }

  if (typeof caches !== "undefined") {
    try {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) =>
            PRIVATE_CACHE_PREFIXES.some((prefix) => key.startsWith(prefix)),
          )
          .map((key) => caches.delete(key)),
      );
    } catch {
      // Cache API may be blocked; sign-out still proceeds.
    }
  }
}
