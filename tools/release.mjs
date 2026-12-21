// Build the editor for file://. Only the explicit files below go in the ZIP.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { strToU8, zipSync } from 'fflate';
import sharp from 'sharp';
import { LIBRARY, ORGANS } from '../src/flora/catalog.js';

const read = path => readFile(path, 'utf8');
const { version, devDependencies } = JSON.parse(await read('package.json'));
const name = `polyflora-${version}`;
const site = 'https://henry-luo.github.io/polyflora/';
const three = devDependencies.three;

// Keep the picker usable offline. The web cards are 112 px for a 54 px slot.
// Compress only the picker images, never the generator's textures or meshes.
const ids = [...LIBRARY, ...ORGANS].map(p => p.id);
if (new Set(ids).size !== ids.length) throw Error('Duplicate preset ID');
const previews = {};
for (const id of ids) {
  const bytes = await sharp(`docs/cards/${id}.webp`).resize(64, 64).webp({ quality: 80 }).toBuffer();
  previews[id] = bytes.toString('base64');
}

async function bundle(entry, options) {
  const result = await build({
    entryPoints: [entry], format: 'iife', bundle: true, write: false, minify: true,
    target: 'es2022', charset: 'utf8', external: ['node:worker_threads'], ...options,
  });
  return result.outputFiles[0].text;
}

// A file URL cannot start the usual module graph. Bundle the generator and
// its JSON tables as a Blob worker. Local files have no COOP/COEP headers,
// so the fitter uses its existing single-thread path.
const worker = await bundle('src/viewer/worker.js', {
  define: { 'globalThis.crossOriginIsolated': 'false', 'import.meta.url': 'self.location.href' },
});
const script = await bundle('src/viewer/app.js', {
  plugins: [{
    name: 'offline-resources',
    setup(build) {
      build.onLoad({ filter: /[\\/]viewer[\\/]resources\.js$/ }, () => ({
        contents: `
          const worker = URL.createObjectURL(new Blob([${JSON.stringify(worker)}], { type: 'text/javascript' }));
          const cards = ${JSON.stringify(previews)};
          export const generator = () => new Worker(worker);
          export const thumbnail = id => 'data:image/webp;base64,' + cards[id];
          export const shareLink = () => '${site}' + location.hash;
        `,
      }));
    },
  }],
});

const mark = (await readFile('mark.svg')).toString('base64');
const style = await read('topbar.css');
let html = await read('index.html');
if (!html.includes(`three@${three}/`)) throw Error('Match the viewer and release versions of three.js');
html = html
  .replaceAll('mark.svg', `data:image/svg+xml;base64,${mark}`)
  .replace('<link rel="stylesheet" href="topbar.css">', `<style>\n${style}</style>`)
  .replace(/<!-- Web editor bootstrap -->[\s\S]*?<!-- End web editor bootstrap -->/, '')
  .replace('<script type="module" src="src/viewer/app.js">', '<script src="polyflora.js">')
  .replace('href="./"', 'href="index.html"')
  .replace(/href="(doc\/wiki\/|garden\.html)"/g, `href="${site}$1" target="_blank" rel="noopener"`)
  .replace('Copy link to this plant', 'Copy public link to this plant')
  .replace('<title>PolyFlora', `<title>PolyFlora ${version} offline`);
if (!html.includes('src="polyflora.js"') || /importmap|serviceWorker|src="src\/|cdn\.jsdelivr|topbar\.css/.test(html)) {
  throw Error('Check the offline script tags in index.html');
}

// The SeedThree textures are used only by the online gardens.
const notices = (await read('NOTICE.md')).replace(/## SeedThree[\s\S]*?## three\.js[\s\S]*$/, '') +
  `## three.js\n\nThis editor includes [three.js](https://threejs.org) ${three} and its addons.\n\n` +
  await read('node_modules/three/LICENSE');
const files = {
  'index.html': strToU8(html),
  'polyflora.js': strToU8(script),
  'RELEASE_NOTES.md': await readFile('RELEASE_NOTES.md'),
  LICENSE: await readFile('LICENSE'),
  'NOTICE.md': strToU8(notices),
};
// Use the ZIP epoch to keep repeated builds byte-for-byte comparable.
const archive = zipSync({ [name]: files }, { level: 9, mtime: new Date(1980, 0, 1) });
const digest = createHash('sha256').update(archive).digest('hex');
await mkdir('dist', { recursive: true });
await writeFile(`dist/${name}.zip`, archive);
await writeFile(`dist/${name}.zip.sha256`, `${digest}  ${name}.zip\n`);
console.log(`dist/${name}.zip (${archive.length} bytes, ${ids.length} presets)\nSHA-256 ${digest}`);
