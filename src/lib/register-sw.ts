/* Mode hors ligne : seul endroit qui enregistre le service worker (/sw.js, généré par vite-plugin-pwa).
   Jamais en développement ni dans une iframe ; `?sw=off` le désactive. */
const SW_URL = "/sw.js";

function refused(): boolean {
  if (!import.meta.env.PROD) return true;
  try {
    if (window.self !== window.top) return true;
  } catch {
    return true;
  }
  return new URLSearchParams(window.location.search).get("sw") === "off";
}

async function unregisterApp(): Promise<void> {
  const regs = await navigator.serviceWorker.getRegistrations();
  await Promise.all(
    regs
      .filter((r) => [r.active, r.waiting, r.installing].some((w) => w && new URL(w.scriptURL).pathname === SW_URL))
      .map((r) => r.unregister()),
  );
}

export async function registerServiceWorker(): Promise<void> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  try {
    if (refused()) {
      await unregisterApp();
      return;
    }
    const reg = await navigator.serviceWorker.register(SW_URL, { scope: "/" });
    // Garde en réserve les pages utiles, pour qu'elles s'ouvrent sans connexion.
    const cache = await caches.open(`workbox-runtime-${reg.scope}`);
    for (const path of new Set([window.location.pathname, "/", "/devis"])) {
      if (!(await cache.match(path))) await cache.add(path).catch(() => undefined);
    }
  } catch {
    /* hors ligne indisponible : le site fonctionne normalement en ligne */
  }
}
