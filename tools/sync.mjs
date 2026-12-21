#!/usr/bin/env node
// Keep PolyFlora in step with PolyWorld, where Flora is developed in Lambda.
//
// Every JavaScript module names its source in its first comment ("Port of
// flora/garden.ls"). sync.json records a SHA-256 of each source and
// data file as it was when last ported, so a release can see exactly which
// modules need their upstream diffs carried over.
//
//   node tools/sync.mjs status --source <dir>   list changed sources
//   node tools/sync.mjs data   --source <dir>   copy the JSON data files
//   node tools/sync.mjs mark   --source <dir>   record the current state
//   node tools/sync.mjs mark src/flora/garden.js  record one ported module
//   ... mark <modules> --note "text"             also log the source state
// <dir> is a PolyWorld checkout; POLYWORLD_ROOT can name it instead. To port
// from one commit while the checkout has other edits, export it
// (git archive <commit> | tar -x -C <dir>) and pass --commit <sha>.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = (name, fallback) => { const i = args.indexOf(name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const given = option('--source', process.env.POLYWORLD_ROOT);
const NOTE = option('--note', null);
const COMMIT = option('--commit', null);
const [command = 'status', ...only] = args;
const STATE = join(ROOT, 'sync.json');
// JSON data is copied from PolyWorld, which names shared plants and their
// owners with its own prefixes and version numbers. The copies use the plain
// names: the key "plant" for the Plant catalogue index, and the owners
// "flora" and "plant". Other text is copied verbatim.
const publish = (text) => text
  .replace(/("owner":\s*")[a-z]+_(flora|plant)\d*"/g, '$1$2"')
  .replace(/"plant\d+"(\s*:)/g, '"plant"$1');
const DATA = {
  'data/botany/shared.json': 'botany/shared.json',
  ...Object.fromEntries(['arid', 'chinese', 'cultivars', 'defaults', 'epiphytes', 'exotics', 'families', 'floristry', 'fungi', 'imports', 'seed_profiles', 'species', 'succulents', 'urban', 'wildflowers']
    .map((n) => [`data/flora/${n}.json`, `flora/${n}.json`])),
  'data/plant/rules.json': 'plant/rules.json',
  'data/plant/woody.json': 'plant/woody.json',
};
// Derived data: Plant's catalogue and profile tables hold all 1273
// species. PolyFlora keeps the merged entries of the Plant hosts only.
function derived() {
  const read = (path) => JSON.parse(publish(readFileSync(join(SOURCE, upstream(path)), 'utf8')));
  const shared = read('botany/shared.json'), species = read('plant/catalog.json'), profiles = read('plant/profiles.json');
  const hosts = new Set(shared.filter((q) => q.owner === 'plant').map((q) => q.plant));
  const rows = species.flatMap((sp, k) => (hosts.has(sp.id) ? [{ ...sp, ...profiles[k] }] : []));
  return { 'data/plant/species.json': JSON.stringify(rows) + '\n' };
}
const hash = (text) => createHash('sha256').update(text).digest('hex');

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : path.endsWith('.js') ? [path] : [];
  });
}
// Map each ported module to its source from its header comment.
function modules() {
  const map = {};
  for (const path of walk(join(ROOT, 'src'))) {
    const head = readFileSync(path, 'utf8').split('\n').slice(0, 3).join(' ');
    const m = /port of (?:the [^.]*?)?((?:flora|botany|plant|garden)\/[\w/]+\.(?:ls|cpp|hpp))/i.exec(head);
    if (m) map[relative(ROOT, path)] = m[1];
  }
  return map;
}
const digest = (path) => (existsSync(path) ? createHash('sha256').update(readFileSync(path)).digest('hex') : null);
function sourceCommit() {
  // A clean export of one commit has no git metadata of its own.
  if (COMMIT != null) return { commit: COMMIT, dirty: false };
  try {
    const head = execFileSync('git', ['-C', SOURCE, 'rev-parse', 'HEAD']).toString().trim();
    const dirty = execFileSync('git', ['-C', SOURCE, 'status', '--porcelain', '--', 'flora', 'botany', 'garden', PLANT]).toString().trim() !== '';
    return { commit: head, dirty };
  } catch { return { commit: null, dirty: null }; }
}
const load = () => (existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : { source: {}, sources: {}, data: {} });

if (given == null || !existsSync(join(resolve(ROOT, given), 'flora'))) {
  console.error('No PolyWorld checkout found. Pass --source <path> or set POLYWORLD_ROOT.');
  process.exit(1);
}
const SOURCE = resolve(ROOT, given);
// Paths here name PolyWorld's Plant folder plant/. In the checkout the
// folder may carry a version number; the newest one with a catalogue wins.
const PLANT = readdirSync(SOURCE).filter((d) => /^plant\d*$/.test(d) && existsSync(join(SOURCE, d, 'catalog.ls')))
  .sort((x, y) => Number(x.slice(5) || 1) - Number(y.slice(5) || 1)).at(-1) ?? 'plant';
const upstream = (path) => path.replace(/^plant\//, `${PLANT}/`);
const state = load();
const map = modules();
if (command === 'status') {
  const bySource = {};
  for (const [js, src] of Object.entries(map)) (bySource[src] ??= []).push(js);
  let changed = 0;
  for (const [src, js] of Object.entries(bySource).sort()) {
    const now = digest(join(SOURCE, upstream(src))), then = state.sources[src];
    if (now === then) continue;
    changed++;
    console.log(`${then == null ? 'new    ' : now == null ? 'removed' : 'changed'} ${src} -> ${js.join(', ')}`);
  }
  for (const [dst, src] of Object.entries(DATA)) {
    if (hash(publish(readFileSync(join(SOURCE, upstream(src)), 'utf8'))) !== digest(join(ROOT, dst))) { changed++; console.log(`data    ${src} -> ${dst} (run: node tools/sync.mjs data)`); }
  }
  for (const [dst, text] of Object.entries(derived())) {
    if (hash(text) !== digest(join(ROOT, dst))) { changed++; console.log(`data    plant/catalog.json + profiles.json -> ${dst} (run: node tools/sync.mjs data)`); }
  }
  const { commit, dirty } = sourceCommit();
  console.log(`${changed} to sync. Last synced ${state.source.commit?.slice(0, 8) ?? '-'}${state.source.dirty ? ' (with local changes)' : ''}` +
    ` on ${state.source.date ?? '-'}; the source is now at ${commit?.slice(0, 8) ?? '-'}${dirty ? ' (with local changes)' : ''}.`);
} else if (command === 'data') {
  for (const [dst, src] of Object.entries(DATA)) {
    writeFileSync(join(ROOT, dst), publish(readFileSync(join(SOURCE, upstream(src)), 'utf8')));
    state.data[dst] = digest(join(ROOT, dst));
  }
  const made = derived();
  for (const [dst, text] of Object.entries(made)) {
    mkdirSync(dirname(join(ROOT, dst)), { recursive: true });
    writeFileSync(join(ROOT, dst), text);
    state.data[dst] = hash(text);
  }
  writeFileSync(STATE, JSON.stringify(state, null, 1) + '\n');
  console.log(`Copied ${Object.keys(DATA).length} data files and derived ${Object.keys(made).length}.`);
} else if (command === 'mark') {
  const targets = only.length ? only.map((p) => relative(ROOT, resolve(p))) : Object.keys(map);
  for (const js of targets) {
    if (!map[js]) { console.error(`${js} has no "Port of" header`); process.exit(1); }
    state.sources[map[js]] = digest(join(SOURCE, upstream(map[js])));
  }
  if (!only.length) {
    for (const dst of [...Object.keys(DATA), ...Object.keys(derived())]) state.data[dst] = digest(join(ROOT, dst));
    state.source = { ...sourceCommit(), date: new Date().toISOString().slice(0, 10) };
  }
  if (NOTE != null) {
    // A partial sync can port from a tree with uncommitted changes.
    // Log which files were dirty, so a later sync can tell what it saw.
    const { commit, dirty } = sourceCommit();
    let changed = [];
    if (COMMIT == null) try {
      changed = execFileSync('git', ['-C', SOURCE, 'status', '--porcelain', '--', 'flora', 'botany', 'garden', PLANT]).toString()
        .split('\n').filter((line) => /\.(ls|json)$/.test(line)).map((line) => line.slice(3).replace(/^plant\d*\//, 'plant/'));
    } catch { /* no git */ }
    const ported = targets.map((js) => map[js]);
    (state.notes ??= []).push({ date: new Date().toISOString().slice(0, 10), commit, dirty, note: NOTE,
      modules: ported, uncommitted: ported.filter((src) => changed.includes(src)) });
  }
  state.sources = Object.fromEntries(Object.entries(state.sources).sort());
  writeFileSync(STATE, JSON.stringify(state, null, 1) + '\n');
  console.log(`Recorded ${targets.length} module(s).`);
} else {
  console.error('Usage: node tools/sync.mjs status|data|mark [module...] --source <PolyWorld checkout>');
  process.exit(1);
}
