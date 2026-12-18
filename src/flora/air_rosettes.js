// Port of home_flora/air_rosettes.ls: non-orchid forms from
// nature/epiphytes.js and ecuador-epiphytes.js. A mounted specimen starts
// at its host, including the Spanish moss curls.
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import * as flora from './air_plants.js';
import * as flower from './brush_bloom.js';
import { add, sub, mul, min, max, range } from '../lambda/core.js';

export const FORMS = ['spanish', 'xeric', 'blush', 'quill', 'tectorum', 'recurvata', 'complanata', 'baccifera'];

function ball(p, i, a) {
  const k = 1 + 4 * i, t = (i + 0.5) / p.n, round = p.f === 'recurvata';
  const angle = round ? -1.07 + 2.67 * t : -0.53 + 2.09 * t;
  const size = (0.412 + 0.151 * b.signed(p, k)) * (round ? 1.0 : 0.748 + 0.39 * Math.sin(Math.PI * t));
  const twist = b.signed(p, k + 1) * 0.943, w = size * Math.cos(angle), h = size * Math.sin(angle);
  const mid = (s) => m.radial(a + twist * s, w * Math.sin(s * (round ? 2.162 : 1.819)), h * s + 0.075 * Math.sin(s * Math.PI) - 0.143 * s ** 3);
  return b.blade(p, k + 3, m.ZERO, a, w, h, p.w, b.mix(p.base, round ? p.accent : p.white, 0.31 + 0.53 * b.draw(p, k + 2)),
    { flutter: true, rows: 14, cols: 4, minRows: 5, power: 0.39, flare: -1.59, fold: 0.682, mid, ripple: 0.153, twist });
}
function leaf(p, i, a) {
  const t = i / p.n, k = 1 + i * 3;
  const tilt = -0.43 + t * 1.93;
  const span = (0.789 - 0.235 * t) * (0.867 + 0.228 * b.draw(p, k));
  return b.blade(p, k + 2, m.ZERO, a, span * Math.cos(tilt), span * Math.sin(tilt), p.w * 1.19, p.base,
    { rows: 18, cols: 6, minRows: 6, flutter: true, arch: 0.21 * (1 - 0.84 * t), fold: 0.36, power: 0.41,
      twist: b.signed(p, k + 1) * 0.38, flare: -0.39, ripple: 0.053 });
}
function sideShoot(p, k, at, d) {
  const size = 0.139 + 0.184 * b.draw(p, k);
  const side = (t) => add(at, m.radial(d, 0.138 * Math.sin(2.14 * t), -size * t + 0.02 * Math.sin(t * 7)));
  return [b.sweep(p, side, (t) => p.w * (0.93 - 0.32 * t), p.base, { rows: 7, cols: 5 }),
    b.sweep(p, (t) => add(side(1.0), m.radial(d + 0.93 * b.signed(p, k + 1), 0.054 * t, -0.137 * t)),
      (t) => p.w * (0.61 - 0.33 * t), p.base, { rows: 4, cols: 4, fine: k % 3 !== 0 }),
    ...(p.flowering && b.draw(p, k + 3) < 0.38 ? flora.mistletoe(p, side(0.74), k) : [])];
}
function mistletoe(p, i, a) {
  const k = 1 + 17 * i, size = 0.47 + 0.483 * b.draw(p, k);
  const path = (t) => m.radial(a, (0.25 + 0.1 * Math.sin(i)) * Math.sin(t * 1.934), size * t * (0.57 - 1.51 * t));
  return [b.sweep(p, path, (t) => p.w * (1.24 - 0.69 * t), p.base, { rows: 12, minRows: 6, cols: 6 }),
    ...range(0, 3).flatMap((j) => sideShoot(p, k + 1 + 4 * j, path(0.275 + 0.155 * j), a + m.TURN * j))];
}
function spanish(p, i, a) {
  const k = 1 + 27 * i, h = 0.46 + 0.53 * b.draw(p, k), loops = 5 + b.draw(p, k + 1) * 6;
  const root = p.mount ? m.ZERO : m.radial(a, Math.sqrt(i / p.n) * 0.128, 1.0);
  const path = (t) => sub(add(root, mul(m.radial(a + loops * t + 0.38 * Math.sin(t * 16 + i)),
    0.088 * t + 0.029 * Math.sin(t * 21 + i) * (p.mount ? min(1.0, 8 * t) : 1.0))), mul(m.UP, h * t));
  return [b.sweep(p, path, (t) => 0.0046 * (1 - 0.79 * t), b.mix(p.base, p.white, 0.29), { rows: 31, cols: 4, minRows: 11 }),
    ...range(0, 23).map((j) => {
      const at = path(j / 24), d = a + j * m.TURN;
      return b.blade(p, k + 3 + j, at, d, 0.071, -0.128, p.w, b.mix(p.base, p.white, 0.25 + 0.15 * Math.sin(j)), {
        mid: (t) => sub(add(at, mul(m.radial(d + t * (3.1 + Math.sin(j))), 0.053 * Math.sin(t * 2))), mul(m.UP, (0.113 + 0.048 * Math.sin(k + j)) * t)),
        flutter: p.mount, twist: 1.53, rows: 10, cols: 2, minCols: 1, fine: j % 3 === 1,
      });
    }),
    ...(p.flowering ? flower.bloom(p, k + 31, path(0.46), 0.019 * p.bloomScale * p.opening, m.linear('#bad355'), 3, 1, 0.24, { small: true }).parts : [])];
}
function tillandsia(p, i, a) {
  const blush = p.f === 'blush' && p.flowering, t = i / p.n;
  const k = 1 + i * p.stride, z = blush ? k : k + 1;
  const tint = blush ? b.mix(p.base, p.accent, min(1.0, max(0.0, (t - 0.22) * 1.9))) : b.varied(p, k, p.base);
  const size = (0.97 - 0.42 * t) * (0.9 + 0.19 * b.draw(p, z));
  if (p.f !== 'xeric') return b.blade(p, z + 3, m.ZERO, a, size * (1 - 0.93 * t), size * (1.31 * t + 0.16), p.w * (blush ? 1.83 : 1.0), tint, {
    flutter: p.mount, arch: size * (0.46 - 0.31 * t), fold: 0.72, twist: 0.58 * b.signed(p, z + 1), flare: -1.23, power: 0.46,
    curve: 0.157 * b.signed(p, z + 2),
  });
  const curl = (1 - t) * 4.53 + 0.61 + 0.56 * b.signed(p, z + 1);
  const path = (u) => add(mul(m.radial(a + curl * u * u * 0.38), size * (0.16 * u + 0.84 * (1 - Math.cos(curl * u)) / curl)),
    mul(m.UP, size * (0.09 * u + 1.22 * Math.sin(u * curl) / curl)));
  return b.blade(p, z + 2, m.ZERO, a, 1.0, 1.0, p.w * (1.78 - 0.75 * t), b.mix(tint, p.white, 0.31), {
    mid: path, flutter: p.mount, twist: curl * 0.67, rows: p.close ? 30 : 18, minRows: 8,
    edge: (u) => 1.42 - u, power: 0.49, flare: -0.93, fold: 0.62,
    paint: (u, x, c) => b.mix(c, p.accent, 0.44 * Math.abs(x) ** 5),
  });
}
export function grow(settings) {
  const f = settings.m.form;
  const p = { ...settings, f, n: settings.m.count, w: settings.m.width, white: m.linear('#fff8dc'), stride: f === 'quill' ? 5 : 4 };
  const each = (fn) => range(0, p.n - 1).map((i) => fn(p, i, p.phase + i * m.TURN));
  if (f === 'spanish') return each(spanish).flat();
  if (f === 'baccifera') return each(mistletoe).flat();
  if (['recurvata', 'tectorum'].includes(f)) {
    const blades = each(ball);
    // The scales on T. tectorum form a pale halo. Keep these tiny
    // filaments only for inspection and retain the pale margins at distance.
    const hairs = !p.close || f !== 'tectorum' ? [] : blades.flatMap((q, i) => range(2, 12).map((j) => {
      const d = p.phase + i * m.TURN + 1.57 * (j % 2 === 0 ? 1 : -1);
      const at = q.points[j * 5 + (j % 2 === 0 ? 4 : 0)].p;
      return b.blade(p, 400 + 13 * i + j, at, d, 0.012, 0.015, 0.0019, p.white, { rows: 2, cols: 1, closeOnly: true, blade: false });
    }));
    const n = hairs.length === 0 ? 0 : 11;
    return [...blades.flatMap((q, i) => [{ ...q, carry: n }, ...hairs.slice(i * n, (i + 1) * n)]),
      ...(p.flowering ? flora.tillandsia(p, 1 + 4 * p.n) : [])];
  }
  if (['xeric', 'blush', 'quill'].includes(f))
    return [...each(tillandsia), ...(p.flowering ? flora.tillandsia(p, 1 + p.stride * p.n) : [])];
  return [...each(leaf), ...(p.flowering ? flora.rosette(p, 1 + 3 * p.n) : [])];
}
