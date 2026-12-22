#!/usr/bin/env node
// Write data/names.json, the short facts the command line searches and
// prints: each preset's botanical order, other common names ("also"),
// growth type, native range and size, read from doc/wiki/text/<id>.md.
//   node tools/names.mjs [--check]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { LIBRARY } from '../src/flora/catalog.js';

const KEYS = ['order', 'also', 'type', 'native', 'size'];
const root = new URL('../', import.meta.url);
const out = {};
for (const { id } of LIBRARY) {
  const file = new URL(`doc/wiki/text/${id}.md`, root);
  if (!existsSync(file)) continue;
  const facts = {};
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (line.trim() === '---') break;
    const m = /^([a-z]+):\s*(.*)$/.exec(line);
    if (!m || !KEYS.includes(m[1]) || !m[2].trim()) continue;
    facts[m[1]] = m[1] === 'also' ? m[2].split(/,\s*/).map(s => s.trim()).filter(Boolean) : m[2].trim();
  }
  if (Object.keys(facts).length) out[id] = facts;
}
const text = JSON.stringify(out, null, 0).replace(/\},"/g, '},\n"') + '\n';
const target = new URL('data/names.json', root);
if (process.argv.includes('--check')) {
  if (!existsSync(target) || readFileSync(target, 'utf8') !== text) {
    console.error('data/names.json is out of date: run node tools/names.mjs');
    process.exit(1);
  }
} else {
  writeFileSync(target, text);
}
console.log(`data/names.json: ${Object.keys(out).length} presets, ` +
  `${Object.values(out).filter(f => f.also).length} with other names`);
