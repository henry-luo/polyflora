// Port of home_flora/strelitzia.ls. The stalk bends into the base of the
// boat, with the sharp end along +X. The unopened inflorescence consists of
// the closed boat alone.
import * as p from './petals.js';
import * as g from './geometry.js';
import { mul, max, min } from '../lambda/core.js';

function boat(v, t, d) {
  const bud = v.stage === 'bud';
  const span = bud ? 3.116 : 2.98 - 0.42 * Math.sin(Math.PI * t);
  const a = d * span;
  const w = 0.07 + 10.1 * max(0.0, Math.sin(Math.PI * t)) ** 0.5;
  const r = 0.042 + w * (1.0 - t) ** 0.51;
  const ridge = Math.abs(d) ** 14.0;
  const x = 1.2 + 96 * t - 2.4 * Math.sin(Math.PI * t);
  const y = 10.3 + 2.2 * Math.sin(5 * t) + 3.1 * t ** 10.0 - r * Math.cos(a);
  const z = 0.72 * r * Math.sin(a) + 1.5 * Math.sin(4 * t);
  const purple = [0.32, 0.21, 0.345];
  const c = p.mix(bud ? [0.17, 0.31, 0.21] : purple, [0.36, 0.49, 0.31], min(1.0, t * 0.96 + 0.08 * d));
  const blush = p.mix(c, [0.88, 0.27, 0.23], ridge * (1.0 - t * t));
  const stria = 0.93 + 0.052 * Math.cos(82 * d + 5 * t) + 0.035 * Math.sin(163 * d);
  return g.vertex([x, y, z], mul(blush, stria));
}
function neck(t, a) {
  const b = t * 1.57;
  const w = 2.36 + 2.78 * Math.sin(t * 2.18) ** 2.0;
  const x = 12.0 - 12.0 * Math.cos(b);
  const y = 11.9 * Math.sin(b) - 1.5;
  const rgb = p.mix([0.23, 0.42, 0.24], [0.56, 0.18, 0.22], t * t);
  return g.vertex([x - w * Math.cos(a) * Math.cos(b), y + 0.91 * w * Math.cos(a) * Math.sin(b), 0.68 * w * Math.sin(a)], mul(rgb, 0.91 + 0.064 * Math.cos(a * 17)));
}
// A folded blade following a curved centreline in the plane of the fan.
function blade(v, i, t, d) {
  const bill = i > 2;
  const rear = i > 4;
  const m = rear ? i - 5 : i;
  const blue = bill && !rear;
  const h = rear ? 0.63 - 0.054 * m : m === 4 ? 0.74 : 1.0;
  const a = rear ? 2.54 + 0.16 * m + 0.14 * t : blue ? 0.25 + 0.23 * (m - 3) + 0.28 * t
    : (i === 0 ? 0.62 : i === 1 ? 1.45 : 1.72) + 0.24 * (t - 0.3) + 0.28 * (1 - v.opening);
  const length = h * (blue ? 74 : rear ? 76 : 68 + 8 * Math.sin(m * 3.7)) * t;
  const f = max(0.0, Math.sin(Math.PI * t));
  const w = (blue ? 3.4 : m === 0 ? 3.3 : 6.3) * (0.017 + f ** 0.73) * (1.17 - 0.46 * t);
  const base = rear ? 16.0 : 27.0 + 2 * Math.cos(3 * i);
  const x = base + length * Math.cos(a) - w * d * Math.sin(a);
  const y = 15 + length * Math.sin(a) + w * d * Math.cos(a) - (v.old ? 38 * t * t : 0);
  const z = 0.8 * m + w * (0.56 * Math.abs(d) + 0.26 * d * Math.sin(7 * t)) + (rear ? -4 * t : blue ? (m - 3.3) * t * 12 : (m - 1) * f * 6.2);
  const tone = blue ? p.mix([0.275, 0.16, 0.66], [0.065, 0.023, 0.21], t) : p.mix([0.97, 0.225, 0.014], v.tip, 0.18 + 0.79 * t);
  const baseColor = rear ? [0.73, 0.085, 0.18] : [0.99, 0.85, 0.75];
  const c = p.mix(baseColor, tone, min(1.0, t * 4.2));
  const value = 0.89 + 0.065 * d + 0.036 * Math.cos(d * 31 + 3 * t);
  return g.vertex([x, y, z], mul(p.mix(c, blue ? [0.67, 0.57, 0.96] : p.CREAM, 0.22 * Math.abs(d) ** 9.0), value));
}
export function build(v) {
  const bud = v.stage === 'bud';
  const n = v.stage === 'half' ? 4 : v.stage === 'alternate' ? 5 : 8;
  const sp = [];
  for (let i = 0; i <= 46; i++) for (let j = 0; j <= 36; j++) sp.push(boat(v, i / 46.0, j / 18.0 - 1));
  const sheath = g.grid(46, 36, false, sp);
  const np = [];
  for (let i = 0; i <= 16; i++) for (let j = 0; j <= 17; j++) np.push(neck(i / 16.0, (j * g.TAU) / 18));
  const stalk = g.grid(16, 18, true, np);
  const blooms = bud ? [] : [p.single('flower-fan', g.merge(Array.from({ length: n }, (_, i) => {
    const pts = [];
    for (let j = 0; j <= 34; j++) for (let k = 0; k <= 14; k++) pts.push(blade(v, i, j / 34.0, k / 7.0 - 1));
    return g.grid(34, 14, false, pts);
  })))];
  return [p.single(bud ? 'bud' : 'spathe', g.merge([stalk, sheath])), ...blooms];
}
