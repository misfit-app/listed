/** Service worker registration, guarded so it never runs in dev or Lovable previews. */

const BLOCKED_HOST_SUFFIXES = [
  ".lovableproject.com",
  ".lovableproject-dev.com",
  ".beta.lovable.dev",
];
const BLOCKED_HOSTS = ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"];

function shouldRegister(): boolean {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return false;
  if (!import.meta.env.PROD) return false;
  if (window.self !== window.top) return false;
  const host = window.location.hostname;
  if (host.startsWith("id-preview--") || host.startsWith("preview--")) return false;
  if (BLOCKED_HOSTS.includes(host)) return false;
  if (BLOCKED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))) return false;
  if (new URLSearchParams(window.location.search).has("sw") ) {
    return new URLSearchParams(window.location.search).get("sw") !== "off";
  }
  return true;
}

async function unregisterAppWorker() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.allSettled(
    registrations
      .filter((registration) => (registration.active?.scriptURL ?? "").endsWith("/sw.js"))
      .map((registration) => registration.unregister()),
  );
}

export function registerServiceWorker() {
  if (!shouldRegister()) {
    void unregisterAppWorker();
    return;
  }
  void navigator.serviceWorker.register("/sw.js").catch(() => {
    /* installability is best-effort */
  });
}
