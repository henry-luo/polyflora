// Port of the Flora part of plant2/specimen.ls: placed bounds and the
// final Flora specimen record. TreeGen batches arrive with Plant2 hosts.
import * as tr from '../lambda/scene/transform.js';

export function bounds(mesh) {
  const pts = mesh.positions, n = Math.trunc(pts.length / 3);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
    const v = pts[i * 3 + j];
    if (v < lo[j]) lo[j] = v;
    if (v > hi[j]) hi[j] = v;
  }
  return n > 0 ? { min: lo, max: hi } : { min: [null, null, null], max: [null, null, null] };
}
function extent(parts) {
  if (parts.length === 0) return { min: [0, 0, 0], max: [0, 0, 0] };
  return {
    min: [0, 1, 2].map((j) => Math.min(...parts.map((b) => b.min[j]))),
    max: [0, 1, 2].map((j) => Math.max(...parts.map((b) => b.max[j]))),
  };
}
export function placed_bounds(groups) {
  const boxes = groups.map((g) => bounds(g.mesh));
  const placed = groups.flatMap((g, i) => g.matrices.map((pose) => tr.bounds(pose, boxes[i].min, boxes[i].max)));
  return extent(placed.map((b) => ({ min: b.lo, max: b.hi })));
}
export const flora = (model) => ({ ...model, generator: 'flora', id: model.settings.id, metres_per_unit: 0.001, bounds: placed_bounds(model.groups) });
