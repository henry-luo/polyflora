// Port of home_flora/whole.ls. Canonical full specimens use the growth
// owner. Explicit hosts and arrangements keep their original recipe and
// editable dimensions.
import * as catalog from './catalog.js';
import * as owners from '../botany/ownership.js';
import * as plants from '../plant/recipe.js';
import { or } from '../lambda/core.js';

// PolyFlora does not port the kitchen-garden, spice and orchard nature
// routes of Plant hosts (plant/nature.js). Their Flora presets grow as
// standalone specimens instead.
const unported = (name) => ['kitchen-garden', 'spices', 'orchard'].includes(plants.entry(name).specimen?.collection);
export function request(req) {
  if (req.version === 3) return req;
  const plant = req.plant;
  const sp = catalog.entry(plant.id);
  const link = owners.preset(sp.id);
  // Preserve dimensions from older cut-stem recipes. They are not
  // interchangeable with a Plant host's height and spread in metres.
  const custom = plant.stems != null || plant.leaves != null || plant.height != null ||
    plant.spread != null || plant.leafSize != null || or(plant.preparation, 0) !== 0;
  if (req.host != null || req.binding != null || req.standalone === true || link?.owner !== 'plant') return req;
  if ((custom || unported(link.name)) && req.standalone == null) return { ...req, standalone: true };
  const woody = link.binding != null;
  const seed = or(plant.seed, 27);
  const wide = ['bigleaf-hydrangea', 'pincushion-protea'].includes(sp.id);
  const settings = {
    species: link.name, seed, resolution: 128,
    ...(woody ? { branches: 7, forks: 4, density: wide ? 0.48 : 0.78 } : { detail: 'closeup' }),
  };
  const tree = { version: 1, generator: 'treegen', plant: settings };
  return {
    ...req, plant: { ...plant, id: sp.id }, host: tree,
    ...(woody ? { binding: link.binding, detailCount: link.florets != null || wide ? 4 : 8 } : {}),
  };
}
