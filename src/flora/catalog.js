import { FORMS as diagrams } from './floraison.js';
// Port of flora/catalog.ls. The Flora preset library: garden,
// florist, succulent, arid, epiphyte, urban, fungus and wildflower presets,
// with families and extra groups.
import * as seeds from '../botany/seed_profiles.js';
import * as owners from '../botany/ownership.js';
import * as g from './geometry.js';
import * as contact from './contact.js';
import * as organic from './variation.js';
import * as desert from './succulents.js';
import * as sage from './sage.js';
import * as vine from './bougainvillea.js';
import * as bloom from './bloom_stage.js';
import * as garden from './garden.js';
import * as florist from './floristry.js';
import * as wildflowers from './wildflowers.js';
import * as cultivars from './cultivars.js';
import * as life from '../botany/reproduction.js';
import * as fungi from './fungi.js';
import * as canopy from './epiphytes.js';
import FAMILIES_DATA from '../../data/flora/families.json' with { type: 'json' };
import FLORISTRY_DATA from '../../data/flora/floristry.json' with { type: 'json' };
import IMPORTS from '../../data/flora/imports.json' with { type: 'json' };
import { raise, error, truthy } from '../lambda/core.js';

export const FAMILIES = FAMILIES_DATA;
export const FLORISTRY = FLORISTRY_DATA;
const PRESETS = [
  { id: 'turkish-sage', latin: 'Phlomis russeliana', title: 'Turkish sage', zh: '土耳其鼠尾草', controls: sage.CONTROLS },
  ...garden.DATA.map((sp) => ({ ...sp, controls: garden.controls(sp) })),
  ...FLORISTRY.map((sp) => ({ ...sp, controls: florist.controls(sp) })),
  ...desert.DATA.map((sp) => ({ ...sp, controls: desert.controls(sp) })),
  ...canopy.DATA.map((sp) => ({ ...sp, controls: canopy.controls(sp) })),
  ...garden.URBAN.map((sp) => ({ ...sp, controls: garden.controls(sp) })),
  ...(bloom.ENABLED ? fungi.DATA.map((sp) => ({ ...sp, controls: fungi.controls(sp) })) : []),
  ...(bloom.ENABLED ? wildflowers.DATA.map((sp) => ({ ...sp, controls: garden.controls(sp) })) : []),
  ...(bloom.ENABLED ? life.EXOTICS.map((sp) => ({ ...sp, controls: garden.controls(sp) })) : []),
  ...(bloom.ENABLED ? life.CULTIVARS.map((sp) => ({ ...sp, controls: garden.controls(sp) })) : []),
  ...(bloom.ENABLED ? IMPORTS.map((sp) => ({ ...sp, controls: sp.collection === 'succulents' ? desert.controls(sp) : garden.controls(sp) })) : []),
];
PRESETS.push(...diagrams);
// Botanical family always comes first. Extra groups can cross families.
export const LIBRARY = PRESETS.map((sp) => {
  const link = owners.preset(sp.id);
  return {
    ...sp, owner: link?.owner ?? 'flora',
    ...(link == null ? {} : { plant: link.plant, alias: link.name }), family: sp.family || FAMILIES[sp.id],
    groups: [sp.family || FAMILIES[sp.id], ...(sp.groups ?? []),
      ...(sp.collection === 'succulents' ? ['Succulents', ...((sp.family || FAMILIES[sp.id]) === 'Cactaceae' ? ['Cacti'] : [])] : [])],
  };
});
export const SPECIES = LIBRARY.filter((sp) => sp.owner === 'flora');
export const PLANT_ALIASES = LIBRARY.filter((sp) => sp.owner === 'plant');
export const GROUPS = [...new Set(LIBRARY.flatMap((sp) => sp.groups))].sort();
// Original IDs also select the corresponding Flora preset in a JSON file.
const ALIASES = { 'vegetation-allium': 'allium', 'vegetation-daisy': 'daisy', 'vegetation-tulip': 'tulip' };
// Detail specimens have picker keys of their own. They do not duplicate
// existing species or take over Plant's numeric whole-plant IDs.
export const ORGANS = seeds.ALL.map((q) => {
  const cone = q.scales != null;
  return {
    id: seeds.key(q), title: q.name + (cone ? ' · Cone' : q.kind === 'acorn' ? ' · Acorn' : ' · Nut'),
    latin: q.latin, zh: '', groups: [cone ? 'Cones' : 'Nuts'], plant: q.id, collection: 'seed-organs', owner: 'flora', section: seeds.section(q),
  };
});
const HEADS = Object.fromEntries(ORGANS.map((q) => [q.id, q]));
export function entry(id) {
  if (typeof id === 'string' && HEADS[id] != null) return HEADS[id];
  const key = Number.isInteger(id) ? id : ALIASES[id] ?? id;
  return LIBRARY.find((item) => item.id === key || item.latin === key ||
    (item.collection === 'fungi' && (item.title === key || (item.treegen != null && item.treegen === key))) ||
    (item.plant != null && (item.plant === key || item.alias === key || item.title === key)) || (item.source != null && item.source === key));
}
function draft(sp, options) {
  if (sp?.id === 'turkish-sage') return sage.generate(options);
  if (['cultivars', 'exotics'].includes(sp?.collection)) return cultivars.grow(sp, garden.settings(sp, options));
  if (sp?.collection === 'wildflowers') return wildflowers.grow(sp, garden.settings(sp, options));
  if (sp?.collection === 'fungi') return fungi.generate(sp, options);
  if (sp?.collection === 'epiphytes') return canopy.generate(sp, options);
  if (sp?.collection === 'succulents') return desert.generate(sp, options);
  if (['florist', 'greenery'].includes(sp?.form)) return florist.generate(sp, options);
  if (sp != null) return garden.generate(sp, options);
  return raise(error('Unknown Flora species'));
}
export const generate = (options) => organic.expand(draft(entry(truthy(options.id) ? options.id : SPECIES[0].id), options));

// Live models use the same recipes and organ order. Resolve deferred
// numerical work before variation and the final triangle contact pass.
export function live(options) {
  const preset = entry(truthy(options.id) ? options.id : SPECIES[0].id);
  if (preset == null) raise(error('Unknown Flora species'));
  const sp = { ...preset, batch: true };
  if (sp.collection === 'succulents' && sp.units != null) return organic.expand(desert.live(sp, options));
  const raw = sp.id === 'bougainvillea' ? vine.live(sp, garden.settings(sp, options)) : draft(sp, options);
  const first = raw.groups[0];
  const model = first.mesh.sweeps == null ? raw : { ...raw, groups: [{ ...first, mesh: g.expand(first.mesh) }, ...raw.groups.slice(1)] };
  const batch = model.groups.find((q) => q.contactSpec != null);
  if (batch == null) return organic.live(model);
  const solved = contact.solve(batch);
  return organic.live({ ...model, groups: model.groups.flatMap((q) => (q.contactSpec != null ? solved : [q])) });
}
