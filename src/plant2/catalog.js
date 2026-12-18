// Port of the TreeGen host path of plant2/catalog.ls. A Plant2 recipe
// grows one balanced or close-up specimen with its generated materials.
// Forests, ground tiles, atlases, rigs, reduced levels and editable
// rebuilds are not part of PolyFlora.
import * as r from './recipe.js';
import * as selection from './selection.js';
import * as cards from './cards.js';
import * as crops from './crops.js';
import * as fern from './fern.js';
import * as nature from './nature.js';
import * as specimen from './specimen.js';
import * as detail from './detail.js';
import WOODY_DATA from '../../data/plant2/woody.json' with { type: 'json' };
import { raise, error } from '../lambda/core.js';

export const WOODY = WOODY_DATA;
export const entry = (id) => r.entry(id);
export const supported = (sp) => ['grass', 'crop', 'fern'].includes(sp.kind) || WOODY.includes(sp.name) || nature.family(sp) != null;

// Shader graphs are not ported, so shader.bake keeps every batch as it is.
function finish(sp, options, recipe, batches, retained) {
  if (recipe.shader != null) raise(error('Plant2 shader graphs are not supported in PolyFlora'));
  return specimen.treegen(sp, options, recipe, { ...batches, retained });
}
function full(sp, recipe, options) {
  if (!supported(sp)) raise(error('Plant2 has catalogue data only for ' + sp.name));
  // rebuild.materials keeps nothing for a new plant.
  const retained = {};
  if (recipe.detail === 'closeup' && sp.patch) {
    if (sp.kind === 'fern') return finish(sp, options, recipe, fern.grow(recipe, sp.profile), retained);
    if (sp.kind === 'crop') return finish(sp, options, recipe, crops.grow(recipe, sp.profile), retained);
  }
  if (recipe.asset === 'nature') return finish(sp, options, recipe, nature.grow(recipe, sp), retained);
  if (recipe.detail === 'closeup' && sp.patch) raise(error(`The Plant2 route for ${sp.name} is not ported yet`));
  // The painted card atlas (projection.maps) is drawn only by Homer's
  // reduced levels. At level 0 the two Flora meadow grasses replace the
  // card host, so PolyFlora leaves the cards without leaf maps.
  const card = cards.grow(recipe);
  return finish(sp, options, recipe, { ...card, leafMaps: null }, retained);
}
function derived(sp, model, recipe, options) {
  if (options.levels != null || (options.rig != null && options.rig !== false)) raise(error('Plant2 levels and rigs are not supported in PolyFlora'));
  return detail.finish(sp, model, options);
}
function plant(options) {
  if (options.generator != null && options.generator !== 'treegen') raise(error('Expected a TreeGen recipe'));
  if (options.version != null && options.version !== 1) raise(error('Unknown Plant2 recipe version'));
  const request = selection.request(options);
  const sp = r.lookup(request);
  const recipe = r.resolve(sp, request);
  const source = full(sp, recipe, options);
  return derived(sp, source, recipe, options);
}
export function generate(options) {
  if (['flora', 'atlas', 'forest', 'ground'].includes(options.generator)) raise(error(`Plant2 ${options.generator} recipes are not supported in PolyFlora`));
  return plant(options);
}
