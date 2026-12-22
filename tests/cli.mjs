// Command line and npm package checks: library search, recipes, the editor
// server, GLB export, and PNG and billboard export when a browser is found.
//   node tests/cli.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as library from '../src/library.js';
import { hashOf, makeRecipe } from '../src/node/recipe.js';
import { serve } from '../src/node/server.js';
import { findBrowser } from '../src/node/chrome.js';

const bin = new URL('../bin/polyflora.js', import.meta.url).pathname;
const run = (...args) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', maxBuffer: 64 << 20 });
const dir = mkdtempSync(join(tmpdir(), 'polyflora-cli-'));
let failed = 0, passed = 0;
async function check(name, fn) {
  const t0 = performance.now();
  try {
    await fn();
    passed++;
    console.log(`ok   ${name} (${Math.round(performance.now() - t0)} ms)`);
  } catch (error) {
    failed++;
    console.log(`FAIL ${name}: ${error.message.split('\n')[0]}`);
  }
}
function glb(path) {
  const b = readFileSync(path);
  assert.equal(b.toString('latin1', 0, 4), 'glTF');
  assert.equal(b.readUInt32LE(8), b.length);
  return JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
}
const png = (path) => { const b = readFileSync(path); assert.equal(b.toString('latin1', 1, 4), 'PNG'); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

await check('library lists every model and finds names', () => {
  assert.equal(library.list().length, 1206);
  assert.equal(library.list({ kind: 'cone' }).length + library.list({ kind: 'nut' }).length, 111);
  assert.equal(library.query({ text: 'rose' })[0].id, 'rose');
  assert.deepEqual(library.query({ name: '月季' }).map((r) => r.id).slice(0, 1), ['rose']);
  assert.equal(library.query({ alias: 'mum' })[0].id, 'chrysanthemum');
  assert.ok(library.query({ text: 'cempasuchil' }).some((r) => r.id === 'african-marigold'));
  assert.equal(library.find('Helianthus annuus').id, 'sunflower');
});
await check('groups and families match a name or its start', () => {
  const cacti = library.groups().find((g) => g.name === 'Cacti').count;
  assert.equal(library.query({ group: 'cactus' }).length, cacti);
  assert.equal(library.query({ group: 'CACTI' }).length, cacti);
  assert.ok(library.query({ family: 'rosa' }).every((r) => r.family === 'Rosaceae'));
  assert.ok(library.query({ group: 'orchid', family: 'Orchidaceae' }).length > 30);
  assert.equal(library.query({ text: 'zzzz' }).length, 0);
});
await check('recipes take settings, stages and tints', () => {
  const r = makeRecipe('rose', { set: ['stems=7'], seed: 42, stage: 'fruit', tint: 'd8336b' });
  assert.deepEqual(r.plant.stems, 7);
  assert.equal(r.plant.bloomStage, 200);
  assert.equal(hashOf(r), '#rose&stems=7&seed=42&bloomStage=200&tint=d8336b');
  assert.throws(() => makeRecipe('rose', { set: ['stem=7'] }), /no setting "stem"/);
  assert.throws(() => makeRecipe('rosee'), /Did you mean/);
  assert.throws(() => makeRecipe('lavender', { standalone: true }), /no Plant host/);
  assert.equal(makeRecipe('cone-26', { set: ['section=1'] }).plant.section, true);
});
await check('list, query and info commands', () => {
  const ids = run('list', '--ids').stdout.trim().split('\n');
  assert.equal(ids.length, 1206);
  const rows = JSON.parse(run('query', '--group', 'cacti', '--json').stdout);
  assert.ok(rows.length > 40 && rows.every((r) => r.groups.includes('Cacti')));
  assert.match(run('info', 'lavender').stdout, /Lavandula angustifolia[\s\S]*stems/);
  assert.equal(JSON.parse(run('info', 'cone-26', '--json').stdout).cutaway, true);
  assert.equal(run('query', 'zzzz').status, 1);
});
await check('usage errors exit with status 2', () => {
  for (const args of [['frobnicate'], ['list', '--size', '9'], ['export'], ['export', 'rose', '--level', '7'], ['export', 'rose', '--baked', '-f', 'png']]) {
    const r = run(...args);
    assert.equal(r.status, 2, args.join(' ') + ': ' + r.stderr);
  }
});
await check('editor server sends three.js locally with isolation headers', async () => {
  const { url, close } = await serve({ port: 0 });
  try {
    const page = await fetch(url);
    assert.equal(page.headers.get('cross-origin-embedder-policy'), 'require-corp');
    const html = await page.text();
    assert.match(html, /"three": "\.\/vendor\/three\/build\/three\.module\.js"/);
    assert.doesNotMatch(html, /cdn\.jsdelivr/);
    assert.equal((await fetch(url + 'vendor/three/build/three.module.js')).status, 200);
    assert.equal((await fetch(url + 'src/viewer/app.js')).status, 200);
    assert.equal((await fetch(url + 'docs/cards/rose.webp')).headers.get('content-type'), 'image/webp');
    assert.notEqual((await fetch(url + '%2e%2e/%2e%2e/etc/passwd')).status, 200);
  } finally { await close(); }
});
await check('GLB export at L0, L2 baked and with a recipe', () => {
  run('export', 'rose', '-o', dir + '/', '-q');
  const l0 = glb(join(dir, 'rose-27.glb'));
  assert.deepEqual(l0.extensionsUsed, ['EXT_mesh_gpu_instancing']);
  const out = JSON.parse(run('export', 'rose', '--level', '2', '--baked', '--set', 'stems=3', '-o', join(dir, 'r.glb'), '--json').stdout);
  assert.equal(out[0].level, 2);
  const l2 = glb(join(dir, 'r.glb'));
  assert.equal(l2.extensionsUsed, undefined);
  assert.ok(out[0].triangles > 0 && out[0].bytes === statSync(join(dir, 'r.glb')).size);
  const piped = execFileSync(process.execPath, [bin, 'export', 'cone-26', '-o', '-', '-q'], { maxBuffer: 64 << 20 });
  assert.equal(piped.toString('latin1', 0, 4), 'glTF');
});
let browser = null;
try { browser = findBrowser(); } catch {}
if (browser) {
  await check('PNG and billboard export in a headless browser', () => {
    const r = run('export', 'lavender', 'cone-26', '-f', 'png', '--size', '320x240', '--view', 'side', '--background', 'transparent', '-o', dir, '--json');
    assert.equal(r.status, 0, r.stderr);
    const files = JSON.parse(r.stdout);
    assert.equal(files.length, 2);
    for (const f of files) assert.deepEqual(png(f.file), [320, 240]);
    run('export', 'cherry', '--level', '3', '-o', join(dir, 'card.glb'), '-q');
    const card = glb(join(dir, 'card.glb'));
    assert.equal(card.meshes.length, 1);
    assert.equal(card.images.length, 1);
  });
} else {
  console.log('skip PNG and billboard export: no Chrome, Chromium or Edge found');
}
rmSync(dir, { recursive: true, force: true });
console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
