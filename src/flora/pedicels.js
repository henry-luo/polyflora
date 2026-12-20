// Port of flora/pedicels.ls. Shape the last free length of a flowering
// shoot. A local +Y axis points from the receptacle into the corolla,
// including on a hanging flower.
import * as g from './geometry.js';
import { add, sub, mul, div, min, max, sum, truthy } from '../lambda/core.js';

const length = (v) => Math.sqrt(sum(mul(v, v)));
export const unit = (v) => div(v, max(1e-9, length(v)));

// Overall height determines the basal gauge. The flower sets an upper limit
// on the free stalk so a small bud cannot sink into a broad cut end.
export const gauge = (sp) => min(sp.gauge, 0.09 * sp.diameter);

// Integrate a constant turn from the stem tangent to the head axis. Using
// the bisector for the chord preserves length even on a nodding bud.
export function arc_end(base, incoming, axis, span) {
  const half = 0.5 * Math.acos(max(-1.0, min(1.0, sum(mul(incoming, axis)))));
  const scale = half < 0.0001 ? 1.0 : Math.sin(half) / half;
  return add(base, mul(unit(add(incoming, axis)), scale * span));
}
export function arc(base, incoming, end, axis) {
  const cosine = Math.sqrt(max(0.0, 0.5 + 0.5 * sum(mul(incoming, axis))));
  const handle = (length(sub(end, base)) * 2) / (3 * (1 + cosine));
  return { first: add(base, mul(incoming, handle)), last: sub(end, mul(axis, handle)) };
}

// Never discard the receptacle or inside of a tight curve at lower
// resolutions. Removing an isolated ring is safe on a shallow arc. Keep both
// neighbours at tighter turns so the reduced chord cannot cut across. On a
// thin parent shoot even a shallow chord can bypass a lateral root. Reserve
// half the local radius for interpolation between insertion sites.
export function sweep(points, radii, n, base, tip, collar, parentRows = 0) {
  const tube = g.stalk(points, radii, n, base, tip);
  const rows = points.length - 1;
  const legs = [];
  for (let i = 1; i <= rows; i++) legs.push(unit(sub(points[i], points[i - 1])));
  const keep = [];
  for (let i = 0; i <= rows; i++)
    if (i === 0 || i === rows || i % 2 === 0 || (collar && i === rows - 1) ||
      sum(mul(legs[i - 1], legs[i])) < 0.985 ||
      (i <= parentRows && length(sub(add(points[i - 1], points[i + 1]), mul(2.0, points[i]))) > radii[i])) keep.push(i);
  return { ...tube, patches: [[...tube.patches[0], keep]] };
}

// The parent continues past a lateral flower. Depart diagonally from it,
// then bend towards the actual contact-adjusted mount. A terminal on a
// trailing raceme instead continues the parent tangent without a fork.
export function lateral(q, color) {
  const delta = sub(q.pos, q.root);
  const span = length(delta);
  const chord = div(delta, span);
  // The unsupported end sags before the junction does. Keep the base of a
  // senescing stalk growing away from its parent even as the head drops.
  const start = truthy(q.continueAxis) ? q.parentDir : unit(add(chord, mul(q.parentDir, 0.78 + 0.52 * q.wilt)));
  const approach = sum(mul(chord, q.dir));
  const first = add(q.root, mul(start, 0.34 * span));
  const control = sub(q.pos, mul(q.dir, (0.37 + 0.13 * (1 - approach)) * span));
  const steps = approach < -0.6 ? 64 : approach < 0.35 || truthy(q.continueAxis) ? 32 : approach < 0.8 ? 20 : 14;
  const curve = [];
  for (let i = 0; i <= steps; i++) curve.push(g.cubic(q.root, first, control, q.pos, i / steps));
  const r = min(q.gauge, g.bend_radius(curve) / 1.25);
  const over = min(0.065 * span, 0.83 * r);
  const radii = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    radii.push(r * (0.86 - 0.23 * u + 0.30 * (1 - u) ** 5.0 + 0.51 * u ** 7.0));
  }
  return sweep([...curve, add(q.pos, mul(q.dir, over))], [...radii, 1.17 * r], 8, mul(color, 0.88), mul(color, 1.09), true);
}
