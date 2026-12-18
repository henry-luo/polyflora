#!/usr/bin/env node
// Keep PolyFlora in step with Homer, where Flora is developed in Lambda.
//
// Every JavaScript module names its Homer source in its first comment
// ("Port of home_flora/garden.ls"). sync.json records a SHA-256 of each
// source and data file as it was when last ported, so a release can see
// exactly which modules need their Homer diffs carried over.
//
//   node tools/sync.mjs status [--homer ../Homer]   list changed sources
//   node tools/sync.mjs data   [--homer ../Homer]   copy the JSON data files
//   node tools/sync.mjs mark   [--homer ../Homer]   record the current state
//   node tools/sync.mjs mark src/flora/garden.js    record one ported module
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = (name, fallback) => { const i = args.indexOf(name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const HOMER = resolve(ROOT, option('--homer', process.env.HOMER_ROOT ?? '../Homer'));
const [command = 'status', ...only] = args;
const STATE = join(ROOT, 'sync.json');
// JSON data is copied verbatim from Homer.
const DATA = {
  'data/botany/shared.json': 'botany/shared.json',
  ...Object.fromEntries(['arid', 'chinese', 'defaults', 'families', 'floristry', 'species', 'succulents']
    .map((n) => [`data/flora/${n}.json`, `home_flora/${n}.json`])),
};

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : path.endsWith('.js') ? [path] : [];
  });
}
// Map each ported module to its Homer source from its header comment.
function modules() {
  const map = {};
  for (const path of walk(join(ROOT, 'src'))) {
    const head = readFileSync(path, 'utf8').split('\n').slice(0, 3).join(' ');
    const m = /port of (?:the [^.]*?)?(?:Homer\/)?((?:home_flora|botany|plant2)\/[\w/]+\.(?:ls|cpp|hpp))/i.exec(head);
    if (m) map[relative(ROOT, path)] = m[1];
  }
  return map;
}
const digest = (path) => (existsSync(path) ? createHash('sha256').update(readFileSync(path)).digest('hex') : null);
function homerCommit() {
  try {
    const head = execFileSync('git', ['-C', HOMER, 'rev-parse', 'HEAD']).toString().trim();
    const dirty = execFileSync('git', ['-C', HOMER, 'status', '--porcelain', '--', 'home_flora', 'botany', 'plant2']).toString().trim() !== '';
    return { commit: head, dirty };
  } catch { return { commit: null, dirty: null }; }
}
const load = () => (existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : { homer: {}, sources: {}, data: {} });

if (!existsSync(join(HOMER, 'home_flora'))) {
  console.error(`Homer checkout not found at ${HOMER}. Pass --homer <path> or set HOMER_ROOT.`);
  process.exit(1);
}
const state = load();
const map = modules();
if (command === 'status') {
  const bySource = {};
  for (const [js, src] of Object.entries(map)) (bySource[src] ??= []).push(js);
  let changed = 0;
  for (const [src, js] of Object.entries(bySource).sort()) {
    const now = digest(join(HOMER, src)), then = state.sources[src];
    if (now === then) continue;
    changed++;
    console.log(`${then == null ? 'new    ' : now == null ? 'removed' : 'changed'} ${src} -> ${js.join(', ')}`);
  }
  for (const [dst, src] of Object.entries(DATA)) {
    if (digest(join(HOMER, src)) !== digest(join(ROOT, dst))) { changed++; console.log(`data    ${src} -> ${dst} (run: node tools/sync.mjs data)`); }
  }
  const { commit, dirty } = homerCommit();
  console.log(`${changed} to sync. Last synced Homer ${state.homer.commit?.slice(0, 8) ?? '-'}${state.homer.dirty ? ' (with local changes)' : ''}` +
    ` on ${state.homer.date ?? '-'}; Homer is now at ${commit?.slice(0, 8) ?? '-'}${dirty ? ' (with local changes)' : ''}.`);
} else if (command === 'data') {
  for (const [dst, src] of Object.entries(DATA)) {
    copyFileSync(join(HOMER, src), join(ROOT, dst));
    state.data[dst] = digest(join(ROOT, dst));
  }
  writeFileSync(STATE, JSON.stringify(state, null, 1) + '\n');
  console.log(`Copied ${Object.keys(DATA).length} data files.`);
} else if (command === 'mark') {
  const targets = only.length ? only.map((p) => relative(ROOT, resolve(p))) : Object.keys(map);
  for (const js of targets) {
    if (!map[js]) { console.error(`${js} has no "Port of" header`); process.exit(1); }
    state.sources[map[js]] = digest(join(HOMER, map[js]));
  }
  if (!only.length) {
    for (const dst of Object.keys(DATA)) state.data[dst] = digest(join(ROOT, dst));
    state.homer = { ...homerCommit(), date: new Date().toISOString().slice(0, 10) };
  }
  state.sources = Object.fromEntries(Object.entries(state.sources).sort());
  writeFileSync(STATE, JSON.stringify(state, null, 1) + '\n');
  console.log(`Recorded ${targets.length} module(s).`);
} else {
  console.error('Usage: node tools/sync.mjs status|data|mark [module...] [--homer <path>]');
  process.exit(1);
}
