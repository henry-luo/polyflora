// Port of flora/exotic_surfaces.ls. Parametric floral organs. Dimensions
// use the garden's 100 mm bloom frame. The pollinator looks along -Y.
// Azimuth zero points down the flower face.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as organic from './variation.js';
import * as bloom from './bloom_stage.js';
import { add, sub, mul, max, min, or, truthy, idiv, range } from '../lambda/core.js';

export const sat = (x) => max(0.0, min(1.0, x));
export function globe(center, r, c, n = 12) {
  const rows = max(4, idiv(n, 2));
  const points = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= n - 1; j++) {
      const a = 3.135 * (i / rows - 0.5), b = (j * g.TAU) / n;
      points.push(g.vertex(add(center, mul(r, g.radial(-b, Math.cos(a), Math.sin(a)))),
        mul(c, 0.87 + 0.1 * Math.sin(a) + 0.028 * Math.cos(4 * b))));
    }
  return g.grid(rows, n, true, points);
}
export function wire(root, control, end, r, d, c, tip, steps = 10, sides = 7) {
  const path = [], radii = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    path.push(add(add(mul(root, (1 - t) ** 2), mul(control, 2 * t * (1 - t))), mul(end, t * t)));
    radii.push(r + ((d - r) * i) / steps);
  }
  return g.stalk(path, radii, sides, c, tip);
}

function tissue(v, m, t, x, k) {
  const vein = Math.cos(21 * x + 1.42 * t + 0.61 * Math.sin(7 * x - t * 3));
  const spot = Math.cos(x * 31 + 3.1 * Math.sin(20 * t + k)) * Math.sin(43 * t + 4 * Math.cos(9 * x + k));
  const f = Math.abs(x);
  const field = p.mix(v.base, v.tip, sat(t * 1.85 - 0.08));
  const dye = m === 'spot' ? sat(2.1 * spot - 0.44)
    : m === 'eye' ? sat(2.3 * spot + 0.34 - 4.9 * t * t)
    : m === 'flag' ? sat(1.35 * spot + 2.3 * f ** 6 + 3 * t ** 8 - 0.05)
    : m === 'rim' ? sat(7 * f + 3 * t ** 5 - 5.8)
    : m === 'tip' ? sat(8 * t - 6.2 + 0.27 * vein)
    : m === 'ink' ? sat(1.28 - 3.6 * t + 1.1 * vein * t)
    : m === 'eyelet' ? sat(4 - 120 * (t - 0.31) ** 2 - 9 * x * x)
    : m === 'lines' ? (0.5 + 0.5 * Math.cos(19 * x * (1 + t) + 1.38 * Math.sin(t * 6 + x))) ** 6 * 0.69
    : m === 'quill' ? sat(1.43 - 6 * f + 0.8 * vein) : 0.0;
  const blotch = m === 'iris' ? sat(2.75 - 5 * f - 4 * t + 0.3 * vein)
    : m === 'flag' ? sat(8 * f + 6 * t ** 8 - 7.1)
    : m === 'flame' ? sat(2.2 - 3.6 * t + f ** 3)
    : m === 'eyelet' ? sat(2 - 450 * (t - 0.28) ** 2 - 43 * (x + 0.16) ** 2) : 0.0;
  const tone = p.mix(p.mix(field, v.ink, dye), v.lip, blotch);
  return bloom.faded(mul(tone, 0.968 + 0.021 * vein + 0.015 * spot - 0.05 * x * x), v.wilt, t);
}

// Quadratic midrib (r,y) at root, handle and apex. Roll about its tangent
// so a recurved tepal keeps its cross section through the bend.
export function blade(v, a, curve, width, opt = {}) {
  const q = {
    rows: 24, cols: 18, point: 0.66, flare: 0.26, twist: 0.15, cup: 0.21,
    wave: 0.28, sway: 0.0, turn: 0.0, tipWidth: 0.0, notch: 0.0, ripple: 0.0,
    shift: p.ZERO, mark: 'plain', ...opt,
  };
  const k = v.key + 4.85 * a + curve[3];
  const vars = organic.petal(v.variation, k, a, v.old);
  const angle = a + 0.018 * vars.side;
  const ca = Math.cos(angle), sa = Math.sin(angle);
  const rgb = { ...v, base: or(q.base, v.base), tip: or(q.tip, v.tip) };
  const aperture = truthy(q.fixed) ? 1.0 : v.opening;
  const teeth = or(q.teeth, 14);
  const points = [];
  for (let i = 0; i <= q.rows; i++)
    for (let j = 0; j <= q.cols; j++) {
      const u = i / q.rows, x = (2 * j) / q.cols - 1;
      const tip = u ** 4, arc = max(0.0, Math.sin(Math.PI * u));
      const ripple = Math.cos(teeth * x + 0.28 * Math.sin(3 * x));
      const t = u + 0.63 * organic.margin(vars, u, x) - tip * (q.notch * Math.exp(-18 * x * x) +
        q.ripple * (0.5 + 0.5 * ripple) + 0.21 * q.tipWidth * x * x);
      const wave = Math.sin(27 * u + 4.5 * x + k) + 0.49 * Math.cos(42 * u - 3 * x + k) + 0.46 * Math.sin(18 * x + 3 * u);
      const w = width * (0.013 + arc ** q.point * (1 + q.flare * (u - 0.5)) + q.tipWidth * tip) * (1 + q.wave * 0.044 * wave * arc);
      const roll = q.twist * u + 0.042 * wave * arc;
      const side = x * w * Math.cos(roll) + q.sway * arc + q.turn * t * t;
      const fold = w * (q.cup * x * x + 0.014 * Math.cos(13 * x) + q.wave * wave * x * x * 0.145 + x * Math.sin(roll));
      const dy = curve[3] - curve[1] + (curve[5] - 2 * curve[3] + curve[1]) * t;
      const dr = curve[2] - curve[0] + (curve[4] - 2 * curve[2] + curve[0]) * t;
      const norm = Math.sqrt(dr * dr + dy * dy + 0.001);
      const r = curve[0] * (1 - t) ** 2 + 2 * curve[2] * t * (1 - t) + curve[4] * t * t - (dy * fold) / norm;
      const y = curve[1] * (1 - t) ** 2 + 2 * curve[3] * t * (1 - t) + curve[5] * t * t + (dr * fold) / norm;
      const radius = curve[0] + (r - curve[0]) * (0.25 + 0.75 * aperture);
      const pos = add(q.shift, [ca * side + sa * radius, y + (1 - aperture) * t * Math.abs(curve[4] - curve[0]) * 0.72, ca * radius - sa * side]);
      points.push(g.vertex(pos, organic.pigment(vars, tissue(rgb, q.mark, u, x, k), u, x)));
    }
  return g.grid(q.rows, q.cols, false, points);
}
export const ring = (v, n, start, curve, w, q = {}) =>
  range(0, n - 1).map((i) => blade(v, start + (g.TAU * i) / n, curve, w, q));

// A fused corolla has a continuous seam and a scalloped rim. Teeth follow
// the same UV lines as the raised ribs beneath the lobes.
export function bell(v, root, h, r, waist, mouth, lobes, depth, pleat, offset = p.ZERO) {
  const cols = max(36, lobes * 6);
  const points = [];
  for (let i = 0; i <= 26; i++)
    for (let j = 0; j <= cols - 1; j++) {
      const t = i / 26, a = (-j * g.TAU) / cols, edge = t ** 6;
      const l = Math.cos(a * lobes), ridge = 0.5 + 0.5 * l;
      const radius = (r * (1 - t) ** 2 + waist * 2 * t * (1 - t) + mouth * t * t) * (1 + pleat * l * t + 0.036 * edge * Math.sin(11 * a)) * (1 - 0.49 * t * (1 - v.opening));
      const y = root + h * t + edge * (depth * ridge + 0.011 * h * Math.sin(7 * a));
      const c = mul(p.mix(v.base, v.tip, sat(t * 1.43)), 0.94 + 0.05 * l + 0.019 * Math.cos(3 * a * lobes));
      points.push(g.vertex(add(offset, g.radial(a, radius, y)), bloom.faded(c, v.wilt, t)));
    }
  return g.grid(26, cols, true, points);
}
export function stamens(v, n, reach, y, size, offset = p.ZERO) {
  const out = [];
  for (let i = 0; i <= n - 1; i++) {
    const a = (i * g.TAU) / n + 0.37;
    const h = y * (0.89 + 0.19 * g.random(v.key + i));
    const end = add(offset, g.radial(a, reach, h));
    const bend = add(offset, g.radial(a, reach * 0.26, h * 0.83));
    out.push(wire(offset, bend, end, size * 0.38, size * 0.19, v.base, p.CREAM, 7, 6),
      globe(end, [size, 1.54 * size, size * 0.77], v.lip, 8));
  }
  return out;
}
export const hub = (v, r, h) => globe([0.0, h * 0.46, 0.0], [r, h * 0.54, r], p.mix(v.green, v.base, 0.47), 14);
