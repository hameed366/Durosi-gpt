const CACHE_NAME = 'durusi-shell-v19-platform';
const APP_SHELL = [
  './', './index.html', './privacy.html', './manifest.json', './durusi-icon.svg',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png',
  './apple-touch-icon.png', './content.json', './cloud-account.html', './cloud-account.mjs', './firebase-config.mjs', './cloud-roles.mjs', './cloud-client.mjs', './cloud-project.mjs', './admin.html', './admin.css', './admin.mjs', './cloud-membership.mjs', './workspace.html', './workspace.mjs', './lesson-studio.html', './lesson-studio.mjs'
];
const SCOPE = new URL(self.registration.scope);
const SHELL_PATHS = new Set(APP_SHELL.map(p => new URL(p,SCOPE).pathname));
const shellURL = p => new URL(p,SCOPE).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME)
    .then(cache => cache.addAll(APP_SHELL))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('durusi-shell-') && key !== CACHE_NAME)
      .map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
async function refresh(request,key,fallback) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request,{cache:'no-store'});
    if (response.ok) {
      try { await cache.put(key,response.clone()); } catch (_) {}
      return response;
    }
    if (response.status < 500) return response;
    return (await cache.match(key)) || (fallback && await cache.match(fallback)) || response;
  } catch (_) {
    return (await cache.match(key)) || (fallback && await cache.match(fallback)) || Response.error();
  }
}
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  // Do not intercept other projects, arbitrary API requests, videos or private records.
  if (request.method !== 'GET' || url.origin !== SCOPE.origin || !SHELL_PATHS.has(url.pathname)) return;
  const key = new URL(url.pathname,SCOPE).href;
  if (url.pathname === SCOPE.pathname || url.pathname === new URL('index.html',SCOPE).pathname) {
    event.respondWith(refresh(request,key,shellURL('index.html')));
    return;
  }
  if (url.pathname === new URL('content.json',SCOPE).pathname) {
    event.respondWith(refresh(request,key));
    return;
  }
  event.respondWith(caches.open(CACHE_NAME).then(async cache =>
    (await cache.match(key)) || refresh(request,key)
  ));
});
