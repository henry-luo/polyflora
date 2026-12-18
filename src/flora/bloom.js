// Port of home_flora/bloom.ls. One floret points along +Z. The two lips
// meet the same tube rim.
import * as g from './geometry.js';
import { add, sub, mul, min } from '../lambda/core.js';

const PI = Math.PI;
function pigment(u, a, old) {
  const gold = [0.91, 0.78, 0.012];
  const cream = [1.0, 0.96, 0.49];
  const t = 0.38 + 0.37 * Math.cos(a) + 0.08 * u;
  const col = old ? [0.78, 0.58, 0.46] : add(gold, mul(sub(cream, gold), t));
  return mul(col, 0.83 + 0.15 * u + 0.018 * Math.cos(a * 7.0));
}
function throat(u, a, old) {
  const r = 1.12 + 0.92 * u + 1.78 * u ** 8.0;
  const h = r * (1.0 + 0.32 * u);
  const p = [r * Math.sin(a), 3.0 + 14.0 * u + h * Math.cos(a), 3.0 + 21.0 * u - 1.55 * u * Math.cos(a)];
  return g.vertex(p, pigment(u, a, old));
}
function lip(u, a, hood, old, half) {
  const p = throat(1.0, a, old);
  const x = Math.sin(a), m = Math.abs(Math.cos(a));
  const arch = Math.sin(PI * u);
  const curl = 1.0 - Math.cos(PI * u * 0.5);
  const notch = Math.exp(-80.0 * x * x);
  const side = Math.sin(PI * u * 1.5) * 0.46 * x;
  const shoulder = Math.sin(PI * min(1.0, u * 3.6));
  const w = hood ? 1.0 + 0.25 * shoulder + 0.03 * arch - 0.65 * u ** 3.0 : 1.0 + 0.67 * Math.sin(PI * u * 2.2) + 0.12 * u;
  const z = hood ? 8.9 * Math.sin(2.05 * u) + u * (5.6 * m - 0.34 * notch) - shoulder * x * x
    : u * (5.0 + 3.5 * m - 1.3 * notch) + arch * 2.3;
  const y = hood ? 5.3 * arch + u * (1.0 - 2.7 * m) - 6.2 * curl * Math.sqrt(m) + 0.68 * notch * arch + 0.22 * arch * Math.sin(7.0 * a)
    : 0.5 * arch - 7.8 * u + 3.8 * u * m + 0.9 * Math.sin(u * PI * 2.0) * m - 0.6 * u * notch;
  const fade = hood ? [1.0, 0.96, 0.56] : [0.95, 0.86, 0.025];
  const rgb = old ? mul(p.c, 1.0 - u * (0.11 - 0.10 * Math.cos(a * 11.0 + u * 4.0))) : add(p.c, mul(sub(fade, p.c), u));
  const wilt = old ? arch * (0.75 * Math.sin(9.0 * a + u * 2.0) - 2.1 * u) : 0.0;
  // Contract the lip margins and bring them together at the mouth.
  const fold = half ? u * (hood ? -2.9 : 5.7) : 0.0;
  const shade = half ? [0.99, 0.925, 0.62] : rgb;
  return g.vertex([p.p[0] * w * (half ? 1.0 - 0.39 * u : 1.0) + 0.32 * arch, p.p[1] + y + side + wilt + fold, p.p[2] + z],
    mul(add(rgb, mul(sub(shade, rgb), 0.32)), 1.0 - u * (0.07 - 0.045 * notch - 0.023 * Math.cos(a * 8.0))));
}
function filament(i) {
  const x = (i - 1.5) * 1.06;
  const z = i === 0 || i === 3 ? 30.8 : 33.1;
  return g.merge([g.tube([[x, 19.0, 22.0], [x, 21.1, 25.8], [x, 21.6, z - 1.5], [x, 20.7, z]], [0.21, 0.16, 0.12, 0.11], 5, [0.98, 0.77, 0.19]),
    g.tube([[x, 20.93, z - 0.47], [x, 20.7, z], [x, 20.31, z + 0.35]], [0.14, 0.38, 0.16], 6, [0.61, 0.36, 0.09])]);
}
export function flower(old, half = false) {
  const points = [];
  for (let i = 0; i <= 10; i++) for (let j = 0; j <= 19; j++) points.push(throat(i / 10.0, (PI * j) / 10.0, old));
  const stalk = g.grid(10, 20, true, points);
  const lips = [true, false].map((hood) => {
    const pts = [];
    for (let i = 0; i <= 14; i++) for (let j = 0; j <= 10; j++) pts.push(lip(i / 14.0, PI * (j / 10.0 + (hood ? -0.5 : 0.5)), hood, old, half));
    return g.grid(14, 10, false, pts);
  });
  return g.merge([g.velvet(g.merge([stalk, ...lips]), half ? 2100 : 3500, 0.47, 0.048), ...(half ? [] : [0, 1, 2, 3].map(filament))]);
}
export function bud() {
  const points = [];
  for (let i = 0; i <= 12; i++)
    for (let j = 0; j <= 13; j++) {
      const a = (g.TAU * j) / 14.0, u = i / 12.0, r = 0.1 + 3.6 * Math.sqrt(Math.sin(PI * u)) * (0.72 + 0.5 * u);
      points.push(g.vertex([r * Math.sin(a), 5.0 + 16.0 * u + r * Math.cos(a), 4.0 + 15.0 * u - 1.8 * Math.cos(a) * u],
        add([0.73, 0.68, 0.24], mul([0.26, 0.25, 0.40], u))));
    }
  return g.grid(12, 14, true, points);
}

// Five ridges continue beyond the rim as sharply tapering teeth.
export function calyx() {
  const points = [];
  for (let i = 0; i <= 6; i++)
    for (let j = 0; j <= 19; j++) {
      const u = i / 6.0, a = (g.TAU * j) / 20.0, ridge = Math.cos(5.0 * a);
      const tooth = i === 6 ? ((1.0 + ridge) * 0.5) ** 2 : 0.0;
      const r = 1.1 + 2.56 * Math.sin(1.75 * u) + 0.22 * ridge + 0.85 * tooth;
      const d = 15.3 * u + 2.85 * tooth, h = r * Math.cos(a);
      points.push(g.vertex([r * Math.sin(a), 1.0 + 0.55 * d + 0.835 * h, 2.4 + 0.835 * d - 0.55 * h],
        add(mul([0.55, 0.61, 0.13], 0.69 + 0.46 * u + 0.07 * ridge), mul([0.21, 0.19, 0.15], tooth))));
    }
  const cup = g.grid(6, 20, true, points);
  const sp = [];
  for (let i = 0; i <= 4; i++)
    for (let j = 0; j <= 4; j++) {
      const u = i / 4.0, t = j * 0.5 - 1.0;
      sp.push(g.vertex([2.8 * u + t * (1.1 - 1.05 * u), 0.6 + u * (1.4 + 4.5 * u) + 0.5 * t * t, 1.7 + 15.3 * u], mul([0.48, 0.53, 0.12], 0.55 + 0.75 * u)));
    }
  const spike = g.grid(4, 4, false, sp);
  return g.merge([g.velvet(cup, 250, 0.64, 0.05), spike]);
}
