// Port of plant2/nature.ls: TreeGen nature/geometry.js dispatches named
// forms before families. PolyFlora hosts one nature asset, the climbing
// rose (a tropical vine form). The other nature families are not ported.
import * as owners from '../botany/ownership.js';
import * as brush from '../botany/brush.js';
import * as tropical from './tropical.js';
import * as surface from './nature_surface.js';
import { raise, error } from '../lambda/core.js';

export function family(sp) {
  if (owners.delegated(sp)) return 'flora';
  if (sp.specimen == null) return null;
  if (tropical.FORMS.includes(sp.specimen.form)) return 'tropical';
  return null;
}
export function geometry(recipe, sp) {
  const kind = family(sp);
  if (kind !== 'tropical') raise(error(`Plant2 nature form ${sp.specimen?.form} is not ported to PolyFlora`));
  const p = brush.settings(recipe, sp);
  return brush.finish(p, tropical.grow(p));
}
// Homer paints large atlases on a thread while the geometry grows.
export function grow(recipe, sp) {
  const batches = geometry(recipe, sp);
  return { ...batches, leafMaps: surface.maps(recipe, sp) };
}
