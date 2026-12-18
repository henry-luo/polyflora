// Port of home_flora/compose.ls: a Flora v2 recipe becomes a fitted,
// surfaced specimen. Flora's own presets grow standalone. The Plant2
// presets grow on a whole TreeGen host (whole.request picks it), with
// Flora's organs mounted on woody hosts. PolyFlora builds level 0.
import * as cycle from './flora/tree_cycle.js';
import * as life from './botany/reproduction.js';
import * as recipes from './plant2/recipe.js';
import * as bloom from './flora/bloom_stage.js';
import * as catalog from './flora/catalog.js';
import * as fitting from './flora/fitting.js';
import * as surfaces from './flora/surfaces.js';
import * as whole from './flora/whole.js';
import * as meadow from './flora/meadow.js';
import * as garden from './flora/garden.js';
import * as templates from './flora/templates.js';
import * as mount from './flora/mount.js';
import * as trees from './plant2/catalog.js';
import * as specimen from './plant2/specimen.js';
import { or, raise, error } from './lambda/core.js';

export { catalog };
// A recipe is {version:2, generator:"flora", plant:{id, ...settings}}.
// Plant2 presets grow on their host unless the recipe is standalone.
export function recipe(id, settings = {}, standalone = null) {
  return { version: 2, generator: 'flora', ...(standalone == null ? {} : { standalone }), plant: { ...settings, id } };
}
// Resolve the viewer default here so callers of the shared v1 catalogue
// keep their native stages. Keep the original recipe as the cache key.
export function flowering(req) {
  const sp = catalog.entry(req.plant.id);
  if (req.binding != null) return req.plant.id !== 'douglas-cone';
  if (req.host != null) return recipes.flowering(trees.entry(or(req.host.plant.id, req.host.plant.species)));
  return sp.collection === 'fungi' ||
    ['turkish-sage', 'winterberry', 'hypericum', 'seeded-eucalyptus', 'monstera', 'italian-ruscus', 'israeli-ruscus'].includes(sp.id) ||
    (sp.controls ?? []).some((row) => row[0] === 'opening');
}
const plant_options = (req) => (flowering(req) ? { ...req.plant, bloomStage: bloom.value(req.plant) } : req.plant);
export function hosted(req, host) {
  const b = templates.binding(req, trees.entry(host.id));
  // Both Prunus and Malus use the five-petal spray builder. Cones only
  // share the variation controls, their anatomy comes from the host profile.
  const sp = catalog.entry(['apple', 'douglas-cone'].includes(b.flora) ? 'cherry' : b.flora);
  const settings = { ...garden.settings(sp, plant_options(req)), id: b.flora };
  const mounted = mount.fit(host, b, req, sp, settings);
  return { ...mounted, version: 2, generator: 'flora', id: b.flora, request: req, hostSettings: host.settings,
    settings: { ...settings, id: b.flora }, binding: b.id, diameter: mounted.heads[0].diameter };
}
export function prepare(input_recipe) {
  const req = whole.request(input_recipe);
  if (req.version !== 2 || req.generator !== 'flora' || req.plant?.id == null) raise(error('Expected a Flora v2 recipe'));
  if (req.host == null) {
    if (req.binding != null) raise(error('Missing Plant2 host'));
    const raw = catalog.generate(plant_options(req));
    const model = fitting.finish(raw);
    if (model.blocked > 0) raise(error('Unresolved Flora contacts'));
    return { model: { ...specimen.flora(model), version: 2, request: req } };
  }
  if (req.host.generator !== 'treegen' || req.host.version !== 1 ||
      (req.binding != null && (req.host.plant.detail === 'closeup' || req.host.lod != null))) {
    raise(error('Expected a balanced Plant2 v1 host with replaceable source slots'));
  }
  const tree = req.binding == null && flowering(req)
    ? { ...req.host, plant: { ...req.host.plant, bloomStage: or(or(req.plant.bloomStage, req.host.plant.bloomStage), 100) } } : req.host;
  const host = trees.generate(tree);
  if (host.method === 'cards' && host.settings.detail === 'closeup' && req.binding == null &&
      ['pampas-grass', 'bunny-tail'].includes(req.plant.id) && host.id === catalog.entry(req.plant.id).plant2) {
    return { host, model: meadow.grow(host, trees.entry(host.id), catalog.entry(req.plant.id), req) };
  }
  if (req.binding == null) return { host, model: { ...host, request: req, version: 2 } };
  return { host, model: hosted(req, host) };
}
// The renderer normally keeps native cards outside the fitted region.
// Use the same clock on the surrounding canopy as on the fitted organs.
function canopy(model, host, full) {
  if (model.binding == null || model.request.phase != null || (model.settings.bloomStage === 100 && !['apple', 'almond'].includes(model.id)) ||
      life.profile(model.settings.id) == null) return model;
  const sp = trees.entry(host.id);
  const settings = { ...host.settings, bloomStage: model.settings.bloomStage };
  const slots = cycle.sites(sp, full);
  const skip = model.mounted.clusters == null ? model.mounted.slots : model.mounted.clusters.flatMap((q) => q.members);
  const tree = cycle.grow(sp, { ...host, settings, structure: { ...host.structure, bloomSlots: slots } }, skip, true);
  const groups = [tree.groups[0], tree.groups[1], ...model.groups.slice(2), ...tree.groups.slice(2)];
  return { ...model, groups, structure: { ...tree.structure, organs: tree.structure.organs.map((a) =>
    (a.group === 2 ? { ...a, group: groups.length - 1 } : a)) }, bounds: specimen.placed_bounds(groups), stagedCanopy: true };
}
// Homer's reduced levels resample the host (detail.finish) and reuse the
// fitted organs of every surviving slot. PolyFlora builds level 0, where
// review.protect keeps the model as it is. The fern cards (ferns.reduce)
// apply to reduced levels only.
export function represent(source, n = 0, atlas_cache = null) {
  if (n !== 0) raise(error('PolyFlora builds the full-detail level only'));
  const model = source.host == null ? source.model : canopy(source.model, source.host, source.host);
  return surfaces.finish(model, { ...source.model.request, level: n }, atlas_cache);
}
export const generate = (req) => represent(prepare(req), req.level ?? 0);
