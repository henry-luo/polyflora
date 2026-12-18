// Port of plant2/grid_distance.ls. An area budget becomes a linear sampling
// rate along each grid axis. Both Plant2 patches and Flora's instanced lofts
// retain their end rings.
import { min, max } from '../lambda/core.js';

export const rate = (area) => Math.sqrt(area);
export function samples(n, area, minimum) {
  const steps = min(n, max(minimum, Math.trunc(Math.ceil(n * rate(area)))));
  const out = [];
  for (let i = 0; i <= steps; i++) out.push(Math.trunc(Math.floor((i * n) / steps + 0.5)));
  return out;
}
// Instanced blades use slightly denser margins than solid patch surfaces.
export const budget = (level, instanced) =>
  level === 0 ? 1.0 : level === 1 ? (instanced ? 0.189 : 0.12) : instanced ? 0.033 : 0.028;
