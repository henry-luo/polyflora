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
import * as grain from './bark.js';
import * as design from './leaf_design.js';
import * as paint from './painting.js';
import * as textures from './material_worker.js';
import * as leaf_surface from './leaf_surface.js';
import * as growth from './growth.js';
import * as bush from './shrub.js';
import * as leaves from './leaves.js';
import * as foliage_grid from './foliage_worker.js';
import * as wood from './wood.js';
import * as shade from './shade.js';
import WOODY_DATA from '../../data/plant2/woody.json' with { type: 'json' };
import { raise, error } from '../lambda/core.js';

export const WOODY = WOODY_DATA;
export const entry = (id) => r.entry(id);
export const supported = (sp) => ['grass', 'crop', 'fern'].includes(sp.kind) || WOODY.includes(sp.name) || nature.family(sp) != null;

const truthy = (x) => x != null && x !== false && x !== '';
const or = (a, b) => (truthy(a) ? a : b);

// conditions.material: weathered habits repaint the bark and leaves.
function material(p) {
  if (p.habit === 'dead') return { ...p, bark: '#897b66', weathering: 0.97, scars: 1.0, lichen: 0.66, roughness: 0.95 };
  if (p.habit === 'charred') return { ...p, bark: '#342e2b', weathering: 0.09, lichen: 0.0, scars: 0.81, ridges: 1.88, barkType: 'plate', roughness: 0.97 };
  if (p.habit === 'moss') return { ...p, lichen: 1.0, weathering: 1.0, roughness: 0.91 };
  if (p.habit === 'snow') return { ...p, leaf: '#e7edf3', tips: '#f7fcff', bark: '#c9c9c2', roughness: 0.93 };
  return p;
}
// conditions.apply_condition leaves natural habits unchanged.
function apply_condition(p, b) {
  if (['uprooted', 'moss', 'snow'].includes(p.habit)) raise(error(`Plant2 ${p.habit} habits are not ported`));
  return b;
}
// Homer runs the foliage worker on a thread while the wood grows. Here
// the two run in turn, which yields the same meshes.
function host(p, field, cards = false) {
  if (!p.bush) raise(error(`The Plant2 woody tree route for ${p.species} is not ported yet`));
  const axes = bush.grow(p);
  const local = p.site != null || p.epiphytes != null || p.shader != null || p.habit === 'uprooted';
  const prepared = local ? leaves.grow(p, axes, cards) : leaves.prepare(p, axes, cards);
  const blades = prepared.plans != null ? foliage_grid.build(prepared.parameters, prepared.plans) : null;
  const bark = wood.grow(p, axes, field);
  const grids = blades ?? prepared;
  if (p.close && !p.bush && grids.links.length > 0) raise(error('Plant2 close-up crowns are not ported'));
  const canopy = grids;
  const count = canopy.links.length;
  const light = blades != null ? grids.light : !cards && count > 0 ? shade.field(canopy.mesh, count, p) : null;
  const foliage = blades != null ? grids.mesh : shade.apply_field(canopy.mesh, light, p);
  const wood_mesh = shade.apply_field(bark.mesh, light, p);
  const feather = or(p.wax, p.feather != null);
  return { wood: wood_mesh, foliage, method: p.bush ? 'shrub' : p.conifer != null ? 'conifer' : 'broadleaf',
    leaves: count, structure: {
      axes: bark.axes, ...(bark.site ?? {}), rootForks: bark.offset, curvedFans: p.curved, pairedLeaflets: feather, keepBlades: p.traveller,
      rosettes: or(or(p.yucca, p.quiver), p.dragon),
      anchorShoots: [p.wax, p.feather != null, p.traveller, p.yucca, p.quiver, p.dragon, p.conifer != null, p.crooked, p.shrub?.anchorShoots === true,
        ['Andean Oak', 'Kauri', 'Monkey Puzzle', 'Outeniqua Yellowwood'].includes(p.species)].reduce((a, b) => or(a, b)),
      rigLinks: bark.links, lodGrids: bark.grids, tipCaps: bark.caps, stems: bark.stems, leafFrames: canopy.frames,
      leafLinks: canopy.links.flatMap((link) => [link[0] === 0 ? 0 : link[0] + bark.offset, link[1]]),
      organs: canopy.organs, detail: canopy.detail ?? null } };
}
function woody(sp, recipe, options) {
  // site.simulate grows nothing without growth settings, and
  // site.parameters then keeps the recipe.
  if (recipe.growth != null) raise(error('Plant2 growth simulation is not ported'));
  const evaluated = recipe;
  const retained = {};
  const surface = material(evaluated);
  const pattern = grain.pattern(surface);
  const blade = design.profile(surface, sp);
  const jobs = paint.jobs(surface, blade, pattern, retained, sp);
  const field = grain.field(surface, null, pattern);
  const trunk = surface.scars === evaluated.scars && surface.barkType === evaluated.barkType ? field : grain.field(evaluated, field.data);
  const p = growth.evaluate(sp, evaluated, recipe.height, field.data, blade);
  const source = host(p.autumn ? { ...p, seasonNoise: field.data } : p, trunk, false);
  if (p.epiphytes != null) raise(error('Plant2 mounted epiphytes are not ported'));
  const batches = apply_condition(p, source);
  const colors = jobs.leaf != null ? textures.paint(jobs.leaf, { data: field.data }) : null;
  const wood_maps = jobs.wood != null ? textures.paint(jobs.wood, field) : null;
  const foliage = batches.foliage.positions.length === 0 ? null : colors != null ? colors : leaf_surface.maps(surface, sp, field.data, blade);
  return finish(sp, options, evaluated, { ...batches, leafMaps: foliage, woodMaps: wood_maps, barkField: field }, retained);
}

// Shader graphs are not ported, so shader.bake keeps every batch as it is.
function finish(sp, options, recipe, batches, retained) {
  if (recipe.shader != null) raise(error('Plant2 shader graphs are not supported in PolyFlora'));
  return specimen.treegen(sp, options, recipe, { ...batches, retained });
}
function full(sp, recipe, options) {
  if (!supported(sp)) raise(error('Plant2 has catalogue data only for ' + sp.name));
  if (WOODY.includes(sp.name)) return woody(sp, recipe, options);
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
