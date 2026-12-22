// Serve the PolyFlora editor from this package. three.js comes from the
// installed dependency instead of a CDN, so the editor works offline. The
// cross-origin isolation headers let the fitter use extra threads.
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const THREE = resolve(dirname(fileURLToPath(import.meta.resolve('three'))), '..');
export const SITE = 'https://henry-luo.github.io/polyflora/';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.md': 'text/markdown; charset=utf-8',
};

// The page loads three.js from vendor/three/. The npm package leaves out
// the species wiki and the gardens, so their links open the public site.
let page = null;
async function editor() {
  if (page) return page;
  let html = await readFile(join(ROOT, 'index.html'), 'utf8');
  html = html.replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^/]+\//g, './vendor/three/');
  for (const [href, file] of [['doc/wiki/', 'doc/wiki/index.html'], ['garden.html', 'garden.html']]) {
    if (!existsSync(join(ROOT, file))) html = html.replaceAll(`href="${href}"`, `href="${SITE}${href}" target="_blank" rel="noopener"`);
  }
  return (page = html);
}

function locate(url) {
  const [base, rest] = url.startsWith('/vendor/three/') ? [THREE, url.slice('/vendor/three/'.length)] : [ROOT, url];
  const path = normalize(join(base, rest.endsWith('/') ? `${rest}index.html` : rest));
  return path === base || path.startsWith(base + sep) ? path : null;
}

/**
 * Start the editor server. Resolves to {server, url}. With port 0 the
 * system picks a free port; `fallback` tries the next ports when one is busy.
 */
export function serve({ port = 8080, host = '127.0.0.1', fallback = 0, quiet = true } = {}) {
  const server = createServer(async (req, res) => {
    const headers = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp', 'Cache-Control': 'no-cache' };
    try {
      const url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (url === '/' || url === '/index.html') {
        res.writeHead(200, { ...headers, 'Content-Type': TYPES['.html'] }).end(await editor());
        return;
      }
      const path = locate(url);
      if (!path) { res.writeHead(403).end(); return; }
      const body = await readFile(path);
      res.writeHead(200, { ...headers, 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body);
    } catch {
      res.writeHead(404, headers).end('Not found');
    }
  });
  return new Promise((done, fail) => {
    let tries = 0;
    const listen = (p) => server.listen(p, host);
    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE' && tries++ < fallback) listen(++port);
      else fail(error);
    });
    server.on('listening', () => {
      const { port: actual } = server.address();
      const shown = ['0.0.0.0', '::', '127.0.0.1'].includes(host) ? 'localhost' : host;
      const url = `http://${shown.includes(':') ? `[${shown}]` : shown}:${actual}/`;
      if (!quiet) console.log(`PolyFlora at ${url}`);
      const close = () => new Promise((r) => { server.close(r); server.closeAllConnections(); });
      done({ server, url, port: actual, close });
    });
    listen(port);
  });
}
