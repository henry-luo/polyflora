// Port of the standalone path of home_flora/compose.ls: a Flora v2 recipe
// becomes a fitted, surfaced specimen. Plant2-hosted whole trees are not
// part of this release; their presets build as standalone Flora models.
import * as catalog from './flora/catalog.js';
import * as fitting from './flora/fitting.js';
import * as surfaces from './flora/surfaces.js';
import * as specimen from './plant2/specimen.js';
import { raise, error } from './lambda/core.js';

export { catalog };
// A recipe is {version:2, generator:"flora", plant:{id, ...settings}}.
export function recipe(id, settings = {}) {
  return { version: 2, generator: 'flora', standalone: true, plant: { ...settings, id } };
}
export function prepare(req) {
  if (req.version !== 2 || req.generator !== 'flora' || req.plant?.id == null) raise(error('Expected a Flora v2 recipe'));
  if (req.host != null || req.binding != null) raise(error('Plant2-hosted recipes are not supported yet'));
  const raw = catalog.generate(req.plant);
  const model = fitting.finish(raw);
  if (model.blocked > 0) raise(error('Unresolved Flora contacts'));
  return { model: { ...specimen.flora(model), version: 2, request: req } };
}
export const represent = (source, n = 0, atlas_cache = null) =>
  surfaces.finish(source.model, { ...source.model.request, level: n }, atlas_cache);
export const generate = (req) => represent(prepare(req), req.level ?? 0);
