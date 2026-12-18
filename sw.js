// Cross-origin isolation for static hosts that cannot send headers, such as
// GitHub Pages. The fitter's extra threads (src/fit/lanes.js) need
// SharedArrayBuffer, which a page only gets when it and its workers are
// served with the COOP and COEP headers below; this worker adds them to the
// site's own responses. index.html registers it. Other origins' requests
// (three.js from jsDelivr) pass through untouched: they are CORS requests,
// which require-corp allows.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (new URL(request.url).origin !== self.location.origin) return;
  if (request.cache === 'only-if-cached' && request.mode !== 'same-origin') return;
  event.respondWith(fetch(request).then((response) => {
    if (response.status === 0) return response;
    // A rebuilt response would lose its final address; let the browser
    // follow the redirect and come back through here.
    if (response.redirected) return Response.redirect(response.url, 302);
    const headers = new Headers(response.headers);
    headers.set('Cross-Origin-Opener-Policy', 'same-origin');
    headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }));
});
