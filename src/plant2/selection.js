// Port of the request step of plant2/selection.ls. PolyFlora names its
// hosts directly; picking species by tag needs Plant2's forest tables.
import { raise, error } from '../lambda/core.js';

export function request(options) {
  if (options.query != null) raise(error('Plant2 species queries are not supported in PolyFlora'));
  return options.plant ?? options;
}
