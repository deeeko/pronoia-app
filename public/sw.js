const CACHE = "pronoia-shell-v5";
const OFFLINE_URL = "/offline";
const PRECACHE = [
  "/offline",
  "/logo.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
];

const FALLBACK_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Offline - Pronoia</title>
<style>
  :root { --bg:#F1FAF5; --surface:#FBFEFC; --text:#004E64; --muted:#337282; --border:#CDE0DF; --emergency:#E3170A; }
  * { box-sizing: border-box; }
  body { margin:0; min-height:100svh; display:grid; place-items:center; padding:16px; background:var(--bg); color:var(--text); font:400 18px/1.55 system-ui, sans-serif; }
  main { width:min(480px, 100%); padding:24px; text-align:center; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
  h1 { margin:0; font-size:27px; line-height:1.1; }
  p { margin:8px 0 0; color:var(--muted); }
  .links { display:grid; gap:12px; margin-top:20px; }
  a { display:flex; align-items:center; justify-content:center; min-height:48px; padding:0 16px; border-radius:8px; font-weight:800; text-decoration:none; }
  .em { background:var(--emergency); color:var(--surface); }
  .card { border:1.5px solid var(--text); color:var(--text); }
</style>
</head>
<body>
<main>
  <h1>No signal.</h1>
  <p>Emergency help and your card still work.</p>
  <div class="links">
    <a class="em" href="/app/emergency">Open Emergency</a>
    <a class="card" href="/app/card">Open your card</a>
  </div>
</main>
</body>
</html>`;

const OFFLINE_ROUTES = new Set([
  "/app/emergency",
  "/app/card",
  "/help",
  "/calculators",
  "/app/guides/first-aid",
  "/offline",
]);

function isOfflineRoute(path) {
  return OFFLINE_ROUTES.has(path) || path.startsWith("/app/guides/first-aid/");
}

function isNeverCache(path) {
  return (
    path === "/app" ||
    path === "/signin" ||
    path.startsWith("/auth") ||
    path.startsWith("/api/") ||
    path.startsWith("/responder") ||
    path.startsWith("/doctor") ||
    path.startsWith("/team") ||
    path === "/c" ||
    path.startsWith("/c/")
  );
}

async function precacheOffline(cache) {
  try {
    const response = await fetch(OFFLINE_URL, { cache: "reload" });
    if (!response.ok) return;
    await cache.put(OFFLINE_URL, response.clone());
    const html = await response.text();
    const assets = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)].map(
      (match) => match[1],
    );
    await Promise.all(
      [...new Set(assets)].map(async (asset) => {
        try {
          const res = await fetch(asset);
          if (res.ok) await cache.put(asset, res.clone());
        } catch {
          // The page shell still works without one optional asset.
        }
      }),
    );
  } catch {
    // The embedded fallback covers a failed precache.
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.allSettled([cache.addAll(PRECACHE), precacheOffline(cache)]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response("", { status: 504 });
  }
}

async function offlineFallback(cache) {
  const cached = await cache.match(OFFLINE_URL);
  if (cached) return cached;
  return new Response(FALLBACK_HTML, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

async function networkFirstNavigation(request, path) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected && !isNeverCache(path) && isOfflineRoute(path)) {
      const responseUrl = new URL(response.url);
      if (responseUrl.pathname === path) {
        await cache.put(request, response.clone());
      }
    }
    return response;
  } catch {
    if (!isNeverCache(path) && isOfflineRoute(path)) {
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
    }
    return offlineFallback(cache);
  }
}

async function networkFirstRoute(request, path) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected) {
      const responseUrl = new URL(response.url);
      if (responseUrl.pathname === path) {
        await cache.put(request, response.clone());
      }
    }
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    return offlineFallback(cache);
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.headers.get("RSC") === "1") return;

  const path = url.pathname;
  const isStatic = path.startsWith("/_next/static/");
  const isIcon = path.startsWith("/icons/") || path === "/logo.svg";
  if (isStatic || isIcon) {
    event.respondWith(cacheFirst(request));
    return;
  }

  const navigation =
    request.mode === "navigate" || (request.headers.get("accept") || "").includes("text/html");
  if (navigation) {
    event.respondWith(networkFirstNavigation(request, path));
    return;
  }

  if (!isNeverCache(path) && isOfflineRoute(path)) {
    event.respondWith(networkFirstRoute(request, path));
  }
});
