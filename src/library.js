// List and search the flora library: the presets and the cones and nuts
// the viewer offers, with their English, Chinese and Latin names, other
// common names, botanical family and order, and groups.
import * as catalog from './flora/catalog.js';
import names from '../data/names.json' with { type: 'json' };

// Case, accents and apostrophe style do not matter.
const fold = (s) => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').replace(/[’‘]/g, "'").toLowerCase().trim();
// Cones and nuts take a continuous stage, and some a cutaway, in place of
// the preset controls (as in the viewer).
const organControls = (q) => [['bloomStage', 'Stage', 0, 300, 10],
  ...(q.section ? [['section', 'View', 0, 1, 1, [{ title: 'Whole' }, { title: 'Cutaway' }]]] : [])];

function record(p) {
  const facts = names[p.id] ?? {};
  const organ = p.collection === 'seed-organs';
  return {
    id: p.id,
    title: p.title,
    latin: p.latin || null,
    zh: p.zh || null,
    family: p.family ?? null,
    order: facts.order ?? null,
    groups: p.groups.filter((g) => g !== p.family),
    also: [...new Map([...(facts.also ?? []), p.alias].filter((n) => n && fold(n) !== fold(p.title)).map((n) => [fold(n), n])).values()],
    kind: organ ? (p.groups.includes('Cones') ? 'cone' : 'nut') : p.collection === 'fungi' ? 'fungus' : 'plant',
    // Grown on a whole-plant host from Plant unless the recipe is standalone.
    hosted: p.owner === 'plant',
  };
}
const PRESETS = [...catalog.LIBRARY, ...catalog.ORGANS];
const RECORDS = PRESETS.map(record).sort((a, b) => a.title.localeCompare(b.title));
const BY_ID = new Map(RECORDS.map((r) => [r.id, r]));
const SOURCES = new Map(PRESETS.map((p) => [p.id, p]));

const words = (s) => fold(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
// "cactus" finds Cacti, "orchid" Orchids and "fungus" Fungi.
const stem = (s) => fold(s).replace(/(us|i)$/, '').replace(/s$/, '');
function label(value, wanted) {
  const v = stem(value), w = stem(wanted);
  return v === w || (w.length >= 3 && v.startsWith(w));
}

const nameFields = (r) => [r.id, r.title, r.latin, r.zh];
const aliasFields = (r) => [...r.also, SOURCES.get(r.id).legacyId];
const allFields = (r) => [...nameFields(r), ...aliasFields(r), r.family, r.order, ...r.groups];
// Each term must start a word, so "mum" finds mums but not chrysanthemums.
// Chinese names have no word breaks and match anywhere.
const CJK = /\p{Script=Han}/u;
const contains = (fields, terms) => {
  const hay = fold(fields.filter(Boolean).join(' | '));
  const starts = hay.split(/[^\p{L}\p{N}]+/u);
  return terms.every((t) => CJK.test(t) ? hay.includes(t) : starts.some((w) => w.startsWith(t)) || (t.includes(' ') && hay.includes(t)));
};

// Exact names first, then names that start with the query, then any match.
function rank(r, q) {
  if (!q) return 3;
  const names = [...nameFields(r), ...aliasFields(r)].filter(Boolean).map(fold);
  if (names.includes(q)) return 0;
  if (names.some((n) => n.startsWith(q))) return 1;
  if (names.some((n) => n.split(/[\s'·-]+/).some((w) => w.startsWith(q)))) return 2;
  return 3;
}

/** Every model, sorted by title. Pass `kind` ('plant', 'fungus', 'cone' or 'nut') to keep one kind. */
export function list({ kind = null } = {}) {
  return kind ? RECORDS.filter((r) => r.kind === kind) : [...RECORDS];
}

/**
 * Models matching every given criterion. `text` matches any name, other
 * name, family, order or group; `name` the ID and English, Chinese or Latin
 * name; `alias` the other common names. `group`, `family` and `order` match
 * a whole label or its start ("orchid" finds Orchids, "rosa" Rosaceae).
 */
export function query({ text, name, alias, group, family, order, kind, limit } = {}) {
  const t = words(text), n = words(name), a = words(alias);
  const out = RECORDS.filter((r) =>
    (!kind || r.kind === kind) &&
    (!t.length || contains(allFields(r), t)) &&
    (!n.length || contains(nameFields(r), n)) &&
    (!a.length || contains(aliasFields(r), a)) &&
    (!group || r.groups.some((g) => label(g, group))) &&
    (!family || (r.family && label(r.family, family))) &&
    (!order || (r.order && label(r.order, order))));
  const q = fold(text ?? name ?? alias ?? '');
  const ranked = out.map((r, i) => [rank(r, q), i, r]).sort((x, y) => x[0] - y[0] || x[1] - y[1]).map((x) => x[2]);
  return limit ? ranked.slice(0, limit) : ranked;
}

function distance(a, b) {
  if (Math.abs(a.length - b.length) > 3) return 99;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length];
}

/** Models for a query that may be misspelt: matches first, else the closest names. */
export function suggest(text, limit = 5) {
  const found = query({ text, limit });
  const q = fold(text);
  if (found.length || q.length < 3) return found;
  const cap = Math.max(1, Math.floor(q.length / 3));
  // A whole name beats one word of a longer name at the same distance.
  return RECORDS.map((r) => {
    const names = [r.id, r.title, r.latin, ...r.also].filter(Boolean).map(fold);
    const whole = Math.min(...names.map((n) => distance(q, n)));
    const word = Math.min(...names.flatMap((n) => n.split(/[\s'·-]+/)).map((n) => distance(q, n)));
    return [Math.min(whole, word + 0.5), r];
  }).filter(([d]) => d <= cap).sort((a, b) => a[0] - b[0]).slice(0, limit).map(([, r]) => r);
}

/** The model with this ID, or the one the generator would grow for a Latin name or other key. */
export function find(id) {
  if (BY_ID.has(id)) return BY_ID.get(id);
  const hit = catalog.entry(id);
  return hit ? BY_ID.get(hit.id) ?? null : null;
}

/** Full details for one model: its record, facts and recipe controls. */
export function info(id) {
  const r = find(id);
  if (!r) return null;
  const p = SOURCES.get(r.id);
  const { order, also, ...facts } = names[r.id] ?? {};
  const controls = (p.collection === 'seed-organs' ? organControls(p) : p.controls ?? []).map(([key, title, min, max, step, choices, section]) => ({
    key, title, min, max, step,
    ...(Array.isArray(choices) ? { choices: choices.map((c, i) => ({ value: min + i * step, title: c.title ?? String(c) })) } : {}),
    ...(choices === 'color' ? { type: 'color' } : {}),
    ...(section ? { section } : {}),
  }));
  return { ...r, ...facts, collection: p.collection ?? 'garden', cutaway: p.section === true, controls };
}

/** Non-family groups, such as Floristry or Cacti, with their model counts. */
export function groups() {
  const counts = new Map();
  for (const r of RECORDS) for (const g of r.groups) counts.set(g, (counts.get(g) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));
}

/** Botanical families with their order and model counts. */
export function families() {
  const counts = new Map();
  for (const r of RECORDS) if (r.family) {
    const f = counts.get(r.family) ?? { name: r.family, order: r.order, count: 0 };
    f.order ??= r.order;
    f.count++;
    counts.set(r.family, f);
  }
  return [...counts.values()].sort((a, b) => a.name.localeCompare(b.name));
}
