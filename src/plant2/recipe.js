// Port of plant2/recipe.ls: TreeGen rules.js and catalog.js. Defaults and
// control ranges are declarative. PolyFlora carries the catalogue rows of
// the Plant2 hosts only (data/plant2/species.json, made by tools/sync.mjs).
// Material donors, branch sketches, shader graphs, growth sites, dead
// stubs, epiphytes and root sites are not part of this port.
import SPECIES_DATA from '../../data/plant2/species.json' with { type: 'json' };
import RULES_DATA from '../../data/plant2/rules.json' with { type: 'json' };
import { raise, error } from '../lambda/core.js';

export const SPECIES = SPECIES_DATA;
export const RULES = RULES_DATA;
const LOOKUP = Object.fromEntries(SPECIES.flatMap((sp, i) => [[String(sp.id), i], [sp.name.toLowerCase(), i]]));

export const canonical = (name) => (typeof name === 'string' ? RULES.aliases[name] ?? name : name);
export function entry(id) {
  const k = LOOKUP[String(canonical(id)).toLowerCase()];
  if (k == null) raise(error('Unknown or excluded Plant2 preset ' + String(id)));
  return SPECIES[k];
}
export const defaults = (sp) => ({ ...RULES.bases[sp.kind], ...sp.diff });

const HEX = /^#[0-9a-fA-F]{6}$/;
function check(sp, key, value, original) {
  const bounds = RULES.ranges[sp.kind][key];
  const choices = RULES.options[key];
  if (key === 'variant' || (key === 'habit' && sp.kind === 'tree')) {
    if (sp.variants.includes(value)) return value;
    raise(error('Invalid variant for ' + sp.name));
  }
  if (value == null && RULES.profileKeys.includes(key)) return null;
  if (bounds != null && typeof value === 'number') {
    const amount = RULES.integers.includes(key) ? Math.trunc(Math.floor(value + 0.5)) : value;
    return Math.max(bounds[0], Math.min(amount, bounds[1]));
  }
  if (choices != null && choices.includes(value)) return value;
  if (typeof original === 'string' && typeof value === 'string' && original.startsWith('#') && HEX.test(value)) return value;
  raise(error('Invalid Plant2 option ' + key));
}
const UNSUPPORTED = ['barkSource', 'leafSource', 'branchSketch', 'shader', 'growth', 'deadStubs', 'epiphytes', 'rootSite'];
export function resolve(sp, options) {
  const base = defaults(sp);
  for (const name of UNSUPPORTED) {
    const v = options[name];
    if (v != null && v !== false && v !== 'native') raise(error(`Plant2 option ${name} is not supported in PolyFlora`));
  }
  const params = { ...base };
  const keys = Object.keys(params);
  const changes = {};
  for (const [name, v] of Object.entries(options)) {
    const key = name === 'variant' && sp.kind === 'tree' ? 'habit' : name;
    if (['id', 'species', 'rootSite'].includes(name) || (name === 'asset' && base.asset === 'nature')) continue;
    if (UNSUPPORTED.includes(name)) continue;
    if (!keys.includes(key)) raise(error('Unknown Plant2 option ' + name));
    changes[key] = check(sp, key, v, params[key]);
  }
  // TreeGen 2.4 stored a single roughness on complete woody recipes.
  const names = Object.keys(options);
  const legacy = ['tree', 'shrub'].includes(sp.kind) && !names.includes('leafRoughness') &&
    ['roughness', 'barkType', 'shape', 'resolution', 'spots'].every((k) => names.includes(k));
  return { ...params, ...changes, ...(legacy ? { leafRoughness: 0.31 + 0.29 * changes.roughness } : {}) };
}
export function lookup(options) {
  const sp = entry(options.id != null ? options.id : options.species != null ? options.species : 'English Oak');
  if (options.id != null && options.species != null && sp.id !== entry(options.species).id) raise(error('Plant2 preset ID and species disagree'));
  return sp;
}
