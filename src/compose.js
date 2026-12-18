// Port of home_flora/compose.ls: a Flora v2 recipe becomes a fitted,
// surfaced specimen. Flora's own presets grow standalone. The Plant2
// presets grow on a whole TreeGen host (whole.request picks it), with
// Flora's organs mounted on woody hosts. PolyFlora builds level 0.
import * as catalog from './flora/catalog.js';
import * as fitting from './flora/fitting.js';
import * as surfaces from './flora/surfaces.js';
import * as whole from './flora/whole.js';
import * as meadow from './flora/meadow.js';
import * as trees from './plant2/catalog.js';
import * as specimen from './plant2/specimen.js';
import { raise, error } from './lambda/core.js';

export { catalog };
// A recipe is {version:2, generator:"flora", plant:{id, ...settings}}.
// Plant2 presets grow on their host unless the recipe is standalone.
export function recipe(id, settings = {}, standalone = null) {
  return { version: 2, generator: 'flora', ...(standalone == null ? {} : { standalone }), plant: { ...settings, id } };
}
export function hosted(req, host) {
  raise(error('Flora organs on woody Plant2 hosts are not ported yet'));
}
// Plant2 routes are ported one at a time. Until a preset's route is
// ported it keeps growing as a standalone Flora specimen.
// The woody hosts already grow (tests/harness/host.mjs), but their Flora
// organs wait for compose.hosted.
const PORTED = ['sunflower', 'queen-annes-lace', 'leatherleaf-fern', 'pampas-grass', 'bunny-tail', 'banks-rose'];
export function prepare(input_recipe) {
  const grown = whole.request(input_recipe);
  const req = grown.host != null && grown !== input_recipe && !PORTED.includes(grown.plant.id) ? { ...input_recipe, standalone: true } : grown;
  if (req.version !== 2 || req.generator !== 'flora' || req.plant?.id == null) raise(error('Expected a Flora v2 recipe'));
  if (req.host == null) {
    if (req.binding != null) raise(error('Missing Plant2 host'));
    const raw = catalog.generate(req.plant);
    const model = fitting.finish(raw);
    if (model.blocked > 0) raise(error('Unresolved Flora contacts'));
    return { model: { ...specimen.flora(model), version: 2, request: req } };
  }
  if (req.host.generator !== 'treegen' || req.host.version !== 1 ||
      (req.binding != null && (req.host.plant.detail === 'closeup' || req.host.lod != null))) {
    raise(error('Expected a balanced Plant2 v1 host with replaceable source slots'));
  }
  const host = trees.generate(req.host);
  if (host.method === 'cards' && host.settings.detail === 'closeup' && req.binding == null &&
      ['pampas-grass', 'bunny-tail'].includes(req.plant.id) && host.id === catalog.entry(req.plant.id).plant2) {
    return { host, model: meadow.grow(host, trees.entry(host.id), catalog.entry(req.plant.id), req) };
  }
  if (req.binding == null) return { host, model: { ...host, request: req, version: 2 } };
  return { host, model: hosted(req, host) };
}
// Homer's reduced levels resample the host (detail.finish) and reuse the
// fitted organs of every surviving slot. PolyFlora builds level 0, where
// review.protect keeps the model as it is.
export function represent(source, n = 0, atlas_cache = null) {
  if (n !== 0) raise(error('PolyFlora builds the full-detail level only'));
  return surfaces.finish(source.model, { ...source.model.request, level: n }, atlas_cache);
}
export const generate = (req) => represent(prepare(req), req.level ?? 0);
