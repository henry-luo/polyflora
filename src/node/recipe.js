// Build Flora v2 recipes from a preset ID or recipe file plus settings, and
// write the editor's link hash for a recipe (as src/viewer/app.js does).
import { readFileSync } from 'node:fs';
import * as catalog from '../flora/catalog.js';
import { find, info, suggest } from '../library.js';

export const STAGES = { bud: 0, bloom: 100, fruit: 200, wither: 300 };
const HEX = /^#?([0-9a-f]{6})$/i;
const unhex = (h) => [0, 2, 4].map((i) => parseInt(HEX.exec(h)[1].slice(i, i + 2), 16) / 255);
const hex = (rgb) => rgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');

export function unknown(id) {
  const near = suggest(String(id));
  return new Error(`Unknown flora "${id}".` + (near.length ? ` Did you mean ${near.map((r) => r.id).join(', ')}?` : ' Run "polyflora query <name>" to search.'));
}

function parseValue(key, raw, floraison) {
  if (typeof raw !== 'string') return raw;
  if (floraison && HEX.test(raw)) return '#' + HEX.exec(raw)[1].toLowerCase();
  if (raw === 'true' || raw === 'false') return raw === 'true';
  if (raw.trim() !== '' && Number.isFinite(+raw)) return +raw;
  throw new Error(`${key} needs a number${floraison ? ' or a #rrggbb colour' : ''}, not "${raw}"`);
}

/**
 * A recipe from a preset ID, a recipe object or a recipe JSON file, with
 * changes: `set` ({key: value} or ["key=value"]), `seed`, `stage` (bud,
 * bloom, fruit, wither or 0–300), `tint` (#rrggbb), `standalone`, `textures`
 * and `resolution`. Unknown settings are errors.
 */
export function makeRecipe(target, { set = {}, seed, stage, tint, standalone, textures, resolution } = {}) {
  let recipe;
  if (typeof target === 'object' && target) recipe = structuredClone(target);
  else if (/\.json$/i.test(target)) {
    try { recipe = JSON.parse(readFileSync(target, 'utf8')); } catch (e) { throw new Error(`Could not read ${target}: ${e.message}`); }
  } else {
    const hit = find(target);
    if (!hit) throw unknown(target);
    recipe = { version: 2, generator: 'flora', plant: { id: hit.id } };
  }
  if (recipe?.generator !== 'flora' || recipe.version !== 2 || recipe.plant?.id == null) throw new Error('Expected a Flora v2 recipe: {"version":2,"generator":"flora","plant":{"id":...}}');
  const entry = find(recipe.plant.id);
  if (!entry) throw unknown(recipe.plant.id);
  recipe.plant.id = entry.id;
  const details = info(entry.id), floraison = catalog.entry(entry.id)?.collection === 'floraison';
  const keys = new Set([...details.controls.map((c) => c.key), 'bloomStage']);
  const pairs = Array.isArray(set) ? set.map((s) => {
    const at = s.indexOf('=');
    if (at < 1) throw new Error(`Expected key=value, not "${s}"`);
    return [s.slice(0, at).trim(), s.slice(at + 1).trim()];
  }) : Object.entries(set);
  for (const [key, raw] of pairs) {
    if (key === 'id') throw new Error('Choose the preset with its ID, not --set id=');
    // Floraison controls depend on the chosen inflorescence pattern.
    if (!floraison && !keys.has(key)) throw new Error(`${entry.id} has no setting "${key}". Settings: ${[...keys].join(', ')}`);
    const value = parseValue(key, raw, floraison);
    // The cutaway switch of a cone or nut is a boolean, as in the editor.
    recipe.plant[key] = key === 'section' ? Boolean(value) : value;
  }
  if (seed != null) recipe.plant.seed = parseValue('seed', String(seed), false);
  if (stage != null) {
    const value = STAGES[String(stage).toLowerCase()] ?? parseValue('stage', String(stage), false);
    if (!(value >= 0 && value <= 300)) throw new Error('--stage takes bud, bloom, fruit, wither or 0–300');
    recipe.plant.bloomStage = value;
  }
  if (tint != null) {
    if (!HEX.test(tint)) throw new Error(`--tint takes a colour such as d8336b, not "${tint}"`);
    recipe.plant.tint = unhex(tint);
  }
  // Only the presets that grow on a Plant host have a standalone specimen.
  if (standalone != null) {
    if (standalone && !entry.hosted) throw new Error(`${entry.id} has no Plant host, so it is always standalone`);
    if (standalone) recipe.standalone = true; else delete recipe.standalone;
  }
  if (textures === false) recipe.textures = false;
  if (resolution != null) {
    if (![64, 128, 256, 512].includes(+resolution)) throw new Error('--resolution takes 64, 128, 256 or 512');
    if (+resolution === 128) delete recipe.resolution; else recipe.resolution = +resolution;
  }
  return recipe;
}

/** The editor link hash for a recipe, such as "#rose&stems=7&tint=d8336b". */
export function hashOf(recipe) {
  const { id, tint, ...rest } = recipe.plant;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(rest)) q.set(k, typeof v === 'boolean' ? String(+v) : String(v));
  if (Array.isArray(tint)) q.set('tint', hex(tint));
  if (recipe.standalone) q.set('standalone', '1');
  if (recipe.textures === false) q.set('textures', '0');
  if (recipe.resolution && recipe.resolution !== 128) q.set('resolution', String(recipe.resolution));
  const extra = q.toString();
  return `#${encodeURIComponent(id)}${extra ? '&' + extra : ''}`;
}

/** The recipe the editor builds from a hash: tints are rounded to 8 bits. */
export function asLinked(recipe) {
  const out = structuredClone(recipe);
  if (Array.isArray(out.plant.tint)) out.plant.tint = unhex(hex(out.plant.tint));
  return out;
}

// Compare recipes regardless of key order.
export function sameRecipe(a, b) {
  const sort = (x) => Array.isArray(x) ? x.map(sort) : x && typeof x === 'object'
    ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sort(x[k])])) : x;
  return JSON.stringify(sort(a)) === JSON.stringify(sort(b));
}

/** The file name the editor gives a download, such as rose-27-L1-baked.glb. */
export function fileName(recipe, settings, { format = 'glb', level = 0, baked = false, view = null } = {}) {
  const seed = settings?.seed ?? recipe.plant.seed ?? 'flora';
  return `${recipe.plant.id}-${seed}${level ? '-L' + level : ''}${baked && format === 'glb' ? '-baked' : ''}${view ? '-' + view : ''}.${format}`;
}
