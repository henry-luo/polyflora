// Port of home_flora/corollas.ls. Large flowers in a 100 mm local frame.
// The stalk joins at the origin.
import * as organic from './variation.js';
import * as growth from './growth.js';
import * as g from './geometry.js';
import * as bloom from './bloom_stage.js';
import * as p from './petals.js';
import * as stages from './stages.js';
import * as buds from './buds.js';
import { add, mul, max, min } from '../lambda/core.js';

// Wind each rose petal around the axis. The innermost row barely unfurls.
function guard(v, f, n, u, d) {
  const arc = max(0.0, Math.sin(Math.PI * u));
  const edge = u ** 4.0;
  const wave = Math.sin(8 * d + v.key + f * 11) + 0.38 * Math.cos(17 * d - 3 * u);
  const ranks = v.id === 'cabbage-rose' ? 7.0 : 5.0;
  const t = f - (0.335 * d + 0.024 * wave * u) / ranks;
  // PolyWorld names this local bloom too. Lambda still resolves bloom.ENABLED
  // to the module, so the local gets another name here.
  const blooming = v.opening * (v.id === 'cabbage-rose' ? 0.57 : 1.0);
  const unroll = blooming * (1.08 - t) ** 1.35 * (1 - 0.83 * v.wilt);
  const width = min((1.64 * Math.PI) / n, 0.08 + 0.78 * (arc ** 0.49 + 0.93 * edge) * (1.0 + 0.56 * f));
  const free = u * (1.0 - 0.18 * d * d + 0.036 * u * wave) + (0.74 - 0.31 * f) * organic.margin(v.detail, u, d);
  const q = free < 0.94 ? free : 0.94 + 0.14 * Math.tanh((free - 0.94) / 0.14);
  const a = d * width + (1.32 * f + 0.61) * q;
  const curl = v.old ? 1.24 : 0.70;
  const radius = 1.3 + 4.0 * (1 - t) + (18.0 - 15.5 * t) * (Math.sin(2.83 * q) ** 0.67 + 0.6 * q) + unroll * (19 * q * q + curl * 8 * q ** 5.0);
  const h = 4 * t + q * (42 - 6 * t) - unroll * (16 * q * q + curl * 6 * q ** 5.0);
  // Evaluate one continuous distortion across all occupied sectors.
  const az = a + v.yaw;
  const field = Math.sin(2 * az + v.sun) + 0.51 * Math.cos(3 * az - v.sun) + 0.38 * Math.sin(az + v.sun);
  const uneven = radius * v.variation.asymmetry * 0.00105 * field;
  const roll = radius * v.variation.deformation * 0.0012 * Math.sin(az * 3 + v.sun + 0.067 * radius);
  const pleat = v.wilt * radius * q * (0.074 * Math.sin(12 * az + 6 * q) + 0.026 * Math.sin(21 * az - 8 * q));
  const pigment = p.mix(v.base, v.tip, (0.23 + 0.75 * u) * (1.0 - 0.39 * f));
  const rim = v.old ? [0.54, 0.29, 0.13] : [1.0, 0.73, 0.72];
  return g.vertex(g.radial(a, radius + uneven + pleat, h + roll + pleat + 6 * v.wilt * q),
    organic.pigment(v.detail, mul(p.mix(pigment, rim, edge * (v.old ? (bloom.ENABLED ? 0.23 : 0.48) : 0.12)), (bloom.ENABLED ? 0.97 : 0.94) + 0.032 * wave), u, d));
}
function rose(v) {
  const cabbage = v.id === 'cabbage-rose';
  const rows = cabbage ? [9, 8, 8, 7, 6, 6, 4, 3] : [7, 7, 6, 5, 4, 3];
  const out = [p.sepals(v.key), p.bead('hip', [0.32, 0.44, 0.09], 7, 8, -3)];
  rows.forEach((n, j) => {
    const f = j / (cabbage ? 7.0 : 5.0);
    const freedom = growth.guard(n, f, v.opening);
    const countShapes = organic.rose_slots(v.variation, n);
    for (let slot = 0; slot <= countShapes - 1; slot++) {
      const detail = organic.petal(v.variation, organic.key(v.variation) + v.key + j * 37 + slot * 71, j * 2.4 + (g.TAU * slot) / countShapes, v.old);
      const yaw = j * 2.4 + ((slot + 0.19 * freedom * g.random(v.key + j * 37 + slot)) * g.TAU) / n;
      const style = { ...v, detail, yaw, sun: organic.key(v.variation) * 0.47 };
      const points = [];
      for (let i = 0; i <= 24; i++) for (let c = 0; c <= 24; c++) points.push(guard(style, f, n, i / 24.0, c / 12.0 - 1.0));
      const poses = [];
      for (let i = 0; i <= n - 1; i++) {
        const k = v.key + j * 37 + i;
        if (countShapes === 1 || i === slot) poses.push(g.pose(p.ZERO, j * 2.4 + ((i + 0.19 * freedom * g.random(k)) * g.TAU) / n));
      }
      out.push(p.group(organic.variant('flower' + String(j), slot), g.grid(24, 24, false, points), poses));
    }
  });
  return out;
}

function tepal(v, u, d) {
  const arc = max(0.0, Math.sin(Math.PI * u));
  const a = d * (0.015 + 0.86 * (arc ** 0.46 + 0.59 * u ** 5.0));
  const dry = v.old ? u * u * (v.wilt > 0 ? v.wilt : 1.0) : 0.0;
  const ripple = Math.sin(7 * d + 13 * u) + 0.47 * Math.cos(15 * d - 7 * u);
  const radius = 1.1 + 30 * arc ** 0.59 + v.opening * (36 * u ** 4.0 + 4 * u) + dry * (11 + v.wilt * (7 * ripple - 18));
  const h = 84 * u - 12 * u ** 5.0 * d * d - 8 * v.opening * u * u - dry * (32 + 5 * Math.sin(8 * d) - v.wilt * (17 + 6 * ripple));
  const stripe = bloom.ENABLED ? 0.016 * Math.cos(23 * d + u) + 0.028 * d * d : 0.045 * Math.cos(23 * d + u) + 0.11 * d * d;
  const col = p.mix(v.base, v.tip, u);
  return g.vertex(g.radial(a, radius, h), mul(p.mix(col, p.CREAM, 0.24 * d * d + 0.11 * u), (bloom.ENABLED ? 0.953 : 0.842) + stripe));
}
// Integrate two tangent arcs along the midrib. A limp throat gives
// way to a much tighter, backward roll at the papery free end.
function ribbon(v, i, u, d) {
  const k = v.key + i * 31;
  const w = v.wilt;
  const arch = Math.sin(Math.PI * u);
  const angle = 1.14 + 0.24 * g.random(k);
  const split = 0.39 + 0.22 * g.random(k + 2);
  const turn = 0.77 - 0.26 * w;
  const curl = 0.86 + w * (2.12 + 1.72 * g.random(k + 1));
  const a = angle - turn * min(1.0, u / split);
  const b = a - curl * max(0.0, (u - split) / (1 - split));
  const length = 56 + 9 * g.random(k + 5);
  const first = length * split / turn;
  const rollRadius = length * (1 - split) / curl;
  const y = first * (Math.cos(a) - Math.cos(angle)) + rollRadius * (Math.cos(b) - Math.cos(a));
  const z = first * (Math.sin(angle) - Math.sin(a)) + rollRadius * (Math.sin(a) - Math.sin(b));
  const ripple = Math.sin(16 * d + 8 * u + k) + 0.53 * Math.cos(32 * u + 5 * d);
  const width = (i % 2 === 0 ? 12 : 16) * (0.021 + max(0.0, arch) ** 0.54) * (1 - 0.38 * w);
  const twist = w * u * (1.65 * g.random(k + 3) - 0.77);
  const pleat = 0.31 * d * d + w * (0.35 * d * d + 0.097 * ripple);
  const fold = width * (pleat * Math.cos(twist) + d * Math.sin(twist));
  const side = width * (d * Math.cos(twist) - pleat * Math.sin(twist)) + w * u * 5 * Math.sin(4 * u + k);
  const pos = [side, y + fold * Math.cos(b), 1.0 + z - fold * Math.sin(b)];
  const col = p.tepal({ species: v.id }, p.mix(v.base, v.tip, u), u, Math.abs(d));
  const edge = min(1.0, max(0.0, 0.71 * d ** 4 + u ** 4 + 0.15 * ripple));
  return g.vertex(pos, mul(bloom.faded(col, w, edge), 0.94 + 0.047 * ripple));
}
const ribbons = (v) => [0, 1, 2, 3, 4, 5].map((i) => {
  const points = [];
  for (let r = 0; r <= 32; r++) for (let c = 0; c <= 16; c++) points.push(ribbon(v, i, r / 32.0, c / 8.0 - 1));
  return p.group('flower-tepal' + String(i), g.grid(32, 16, false, points), [g.pose(p.ZERO, (i * Math.PI) / 3.0)]);
});
export function lily(v) {
  const tulip = v.id === 'tulip';
  const lift = 1.16 * (1.0 - v.opening);
  let petals;
  if (!tulip && v.wilt > 0) petals = ribbons(v);
  else if (tulip) {
    const points = [];
    for (let i = 0; i <= 22; i++) for (let j = 0; j <= 26; j++) points.push(tepal(v, i / 22.0, j / 13.0 - 1.0));
    petals = [p.group('flower', g.grid(22, 26, false, points), [0, 1, 2, 3, 4, 5].map((i) => {
      const w = i % 2 === 0 ? 1.0 : 0.84;
      return g.pose(p.ZERO, (i * Math.PI) / 3.0, 0.065 * g.random(v.key + i) + 0.38 * v.wilt * (g.random(v.key + 33 * i) - 0.61), w, 0.94 + 0.12 * g.random(v.key + i + 7), w);
    }))];
  } else
    petals = [p.ring('flower', {
      old: v.old, base: v.base, tip: v.tip, mark: 'lily', species: v.id, recurved: v.form === 'recurved', offset: 1.0472,
      fold: 0.135, curl: -0.19, point: 0.62, flare: 0.14, frill: 0.019,
    }, [[3, 1, 0, 56, 26, 0.69 + lift], [3, 1, 1, 58, 33, 0.78 + lift]], v.key)];
  const ends = [0, 1, 2, 3, 4, 5].map((i) => g.radial((i * Math.PI) / 3.0, tulip ? 10 : 17, 31 + 6 * g.random(v.key + i)));
  const stalks = ends.map((end) => g.tube([p.ZERO, add(mul(end, 0.49), [0.0, 5.0, 0.0]), end], [0.93, 0.69, 0.42], 6, p.CREAM));
  const tip = [0.0, 45.0, 2.1];
  return [p.bead('ovary', [0.52, 0.662, 0.209], 3.64, 6.8, 3.9), ...petals,
    p.single('filaments', g.merge([...stalks, g.tube([p.ZERO, tip], [2.2, 0.95], 8, [0.72, 0.79, 0.3])])),
    p.group('anther', p.ball(tulip ? [0.19, 0.07, 0.04] : [0.79, 0.28, 0.031]),
      ends.map((end, i) => g.pose(end, (i * Math.PI) / 3.0, 0.29, tulip ? 1.6 : 5.2, tulip ? 6 : 1.5, 1.4))),
    p.group('stigma', p.ball([0.71, 0.68, 0.27]), [0, 1, 2].map((i) =>
      g.pose(add(tip, g.radial((i * g.TAU) / 3.0, 1.7, 0)), (i * g.TAU) / 3.0, 0.0, 1.2, 2.1, 2.0)))];
}

// A continuous rolled spathe surrounds the grainy spadix.
function wrap(v, u, d) {
  const tip = Math.cos(Math.PI * d);
  const edge = u ** 4.0;
  const dry = v.old ? 0.82 : 0.0;
  const a = Math.PI + d * (3.96 - 1.31 * v.opening * u * u) + 0.59 * (u - 1.0);
  const r = (4.0 + 21 * Math.sqrt(u) + edge * (24 + 6 * tip) * v.opening) * (1.0 + 0.16 * d);
  const h = 86 * u + edge * (32 * tip + 9 * tip ** 4.0 - 21 * dry) + 4.0 * Math.sin(6 * d) * edge;
  const col = p.mix(v.base, v.tip, 1.0 - (1.0 - u) ** 4.0);
  return g.vertex(g.radial(a, r, h), mul(p.mix(col, [0.61, 0.43, 0.18], dry * edge * 0.61), 0.96 + 0.025 * Math.cos(37 * d)));
}
function calla(v) {
  const points = [];
  for (let i = 0; i <= 32; i++) for (let j = 0; j <= 64; j++) points.push(wrap(v, i / 32.0, j / 32.0 - 1.0));
  const pollen = [];
  for (let i = 0; i <= 319; i++) {
    const u = i / 319.0;
    pollen.push(p.scaled(add(g.radial(i * 2.39996, 6.27 - 2.3 * u, 24 + 59 * u), [0.0, 0.0, 4 * u]), 0, 0, 1.27));
  }
  return [
    p.single('flower-spathe', g.grid(32, 64, false, points)),
    p.single('spadix', g.tube([p.ZERO, [0.0, 24.0, 0.0], [0.0, 83.0, 4.0]], [3.2, 6.3, 4.1], 14, p.GOLD)),
    p.group('spadix-tip', p.ball(p.GOLD), [p.scaled([0.0, 83.0, 4.0], 0, 0, 4.1)]),
    p.group('pollen', p.ball([1.0, 0.78, 0.11], 6), pollen),
  ];
}
function flat(v) {
  const lift = (1.0 - v.opening) * 1.18;
  const s = { old: v.old, base: v.base, tip: v.tip };
  if (v.id === 'daisy')
    return [p.sepals(v.key), p.ring('flower', { ...s, point: 0.44, flare: 0.72, notch: 0.025, fold: 0.04 },
      [[25, 13, 1, 36, 7.7, 0.02 + lift], [22, 12, 2, 32, 7.1, 0.19 + lift]], v.key),
    ...p.disc(145, 15.5, 8.8, [1.0, 0.54, 0.018], [1.0, 0.83, 0.13])];
  if (v.id === 'primrose')
    return [p.sepals(v.key), p.ring('flower', { ...s, mark: 'primrose', point: 0.36, flare: 0.93, notch: 0.092, frill: 0.022 },
      [[5, 2, 0, 47, 46, 0.18 + lift]], v.key), p.bead('eye', p.GOLD, 7, 6, 2), p.bead('style', p.CREAM, 2, 2, 8)];
  return [p.ring('flower', { ...s, mark: 'poppy', point: 0.35, flare: 1.18, fold: 0.095, twist: 0.089, frill: 0.066, notch: 0.009, offset: 1.571 },
    [[2, 1, 0, 48, 48, 0.31 + lift], [2, 2, 1, 46, 46, 0.49 + lift]], v.key),
  ...p.stamens(76, 16, 12, 0, [0.12, 0.045, 0.13], v.key), p.bead('capsule', [0.48, 0.55, 0.23], 6.4, 9, 7),
  p.group('rays', p.ball([0.22, 0.18, 0.13]), Array.from({ length: 11 }, (_, i) => {
    const a = (i * g.TAU) / 11;
    return g.pose(g.radial(a, 3, 15), a, -0.21, 0.44, 0.54, 3.6);
  }))];
}
export function build(v) {
  if (v.stage === 'bud' && ['lily', 'lily-raceme'].includes(v.id)) return buds.lily(v);
  if (v.stage === 'bud') return stages.bud(v);
  if (v.id === 'rose' || v.form === 'rose') return rose(v);
  if (v.id === 'calla') return calla(v);
  if (['tulip', 'lily', 'lily-raceme'].includes(v.id)) return lily(v);
  return flat(v);
}
