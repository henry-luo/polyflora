// Port of home_flora/arid_thicket.ls: TreeGen nature/thicket.js. Zigzag
// branches, spiny columns and Madagascar pachypodium with swollen main stems.
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as v from '../lambda/scene/camera.js';
import * as pachy from './pachypodium.js';
import * as relief from './spine_relief.js';
import { add, sub, mul, max, range, idiv } from '../lambda/core.js';

export const FORMS = ['stenoclada', 'decarya', 'comosa', 'procera', 'ascendens', 'montagnacii', 'dumosa', 'didierea',
  'trollii', 'lamerei', 'geayi', 'rutenbergianum', 'rosulatum', 'brevicaule', 'densiflorum', 'horombense', 'baronii'];
const BONE = m.linear('#c2ae93');
function zigzag(p, k, start, a, span, r, depth) {
  const end = add(start, m.radial(a, span * (0.53 + 0.4 * b.signed(p, k)), span * ((p.comosa ? 0.26 : 0.72) + 0.31 * b.signed(p, k + 1))));
  const joint = p.comosa ? add(b.mix(start, end, 0.5), m.radial(a + 1.57, span * 0.064, span * 0.124))
    : add(b.mix(start, end, 0.52), mul(m.radial(a + Math.PI * 0.5), span * (p.silver ? 0.051 : 0.206 + 0.133 * b.draw(p, k + 136))));
  const twig = p.comosa
    ? [b.sweep(p, (t) => add(b.mix(start, end, t), m.radial(a + 1.57, span * 0.064 * Math.sin(t * Math.PI), span * 0.124 * Math.sin(t * Math.PI))),
      (t) => r * (1 - (depth === 0 ? 0.91 : 0.46) * t), p.base, { rows: 6, cols: 5, fine: depth === 0 })]
    : [b.stem(p, start, joint, r, 0.76 * r, p.base, { cols: 5 }),
      b.stem(p, joint, end, 0.76 * r, depth > 0 ? 0.58 * r : 0.0005, p.base, { cols: 5, fine: depth === 0 })];
  let extra;
  if (p.comosa)
    extra = [b.stem(p, joint, add(joint, m.radial(a - 1.3, 0.038, 0.014)), 0.003, 0.0001, BONE, { cols: 4, fine: true }),
      ...(depth === 0 ? [b.blade(p, k + 2, end, a, 0.031, 0.014, 0.015, p.accent, { rows: 5, cols: 4, power: 0.43, fine: true })] : [])];
  else if (!p.silver)
    extra = [b.blade(p, k + 2, joint, a + 1.5, 0.031, 0.012, 0.009, p.accent, { rows: 4, cols: 3, flare: 0.7, fine: true }),
      ...[-1, 1].map((sign) => b.stem(p, joint, add(joint, m.radial(a + sign * 1.18, 0.026, 0.019)), 0.003, 0.0001, BONE, { cols: 3, closeOnly: true }))];
  else if (depth <= 1)
    extra = [b.stem(p, joint, add(joint, m.radial(a + 1.9, 0.057, 0.045)), 0.009, 0.0002, p.accent, { cols: 4, fine: true }),
      ...(depth === 0 && k % 4 === 0 ? range(0, 3).map((i) => b.bead(p, add(end, m.radial(k + i * m.TURN, 0.009, 0.004 * i)),
        0.009, 0.01, m.linear('#c37571'), { rows: 3, cols: 5, closeOnly: true })) : [])];
  else extra = [];
  const z = k + 2 + (!p.silver && (!p.comosa || depth === 0) ? 1 : 0);
  if (depth === 0) return { k: z, parts: [...twig, ...extra] };
  const first = zigzag(p, z + 1, end, a + 0.91 + 0.62 * b.signed(p, z), span * 0.77, 0.693 * r, depth - 1);
  const second = zigzag(p, first.k + 1, joint, a - 1.54 + 0.38 * b.signed(p, first.k), span * 0.78, 0.652 * r, depth - 1);
  return { k: second.k, parts: [...twig, ...extra, ...first.parts, ...second.parts] };
}
function thorns(p) {
  const foot = mul(m.UP, p.silver ? 0.82 : p.comosa ? 0.34 : 0.46);
  const main = p.silver ? b.sweep(p, (t) => mul(foot, t), (t) => 0.071 - 0.024 * t, m.linear('#866e5c'), { rows: 12, cols: 12 })
    : b.stem(p, m.ZERO, foot, 0.044, 0.034, mul(p.base, 0.62), { cols: 10 });
  return range(0, p.n - 1).reduce((acc, i) => {
    const twig = zigzag(p, acc.k + 1, mul(foot, 1 - ((p.silver ? 0.19 : 0.49) * i) / p.n), p.phase + m.TURN * i, p.w * (0.651 + 0.18 * b.signed(p, acc.k)),
      p.silver ? 0.035 : p.comosa ? 0.018 : 0.014, 4);
    return { k: twig.k, parts: [...acc.parts, ...twig.parts] };
  }, { k: 1, parts: [main] }).parts;
}
// Offset in the normal plane of the curved axis. A projected unit radial
// keeps the young paired leaves in contact even around the elbow.
function node(p, k, path, t, angle, r, i, paired) {
  const d = m.unit(sub(path(t + 0.001), path(t - 0.001)));
  const u = m.radial(angle);
  const ray = m.unit(sub(u, mul(d, v.dot(u, d))));
  const at = add(path(t), mul(ray, 0.88 * r));
  const h = p.needle * (1 + 0.24 * b.signed(p, k));
  const thorn = b.stem(p, at, add(at, mul(add(ray, mul(d, 0.11 + 0.17 * b.signed(p, k + 1))), h)), h * (p.octopus || p.trailing ? 0.041 : 0.097), h * 0.004,
    p.small || p.trailing ? m.linear('#ece3d7') : BONE, { cols: 4, fine: true });
  const spur = p.trailing ? [b.stem(p, at, add(at, mul(sub(mul(ray, 0.66), mul(d, 0.51)), h)),
    h * 0.035, h * 0.002, m.linear('#d5cebd'), { cols: 3, closeOnly: true })] : [];
  if (!paired) return [thorn, ...spur];
  return [thorn, ...spur, ...[-1, 1].map((sign, j) => {
    const z = k + 1 + j * 2;
    const span = p.blade * (1 + 0.19 * b.signed(p, z)), a = angle + sign * 0.68;
    // The two leaves straddle the thorn on the same stem section.
    const base = sub(add(at, mul(m.rotate(ray, d, -sign * 0.26), 0.87 * r)), mul(ray, 0.88 * r));
    return b.blade(p, z + 1, base, a, span * 0.85, span * p.lift, span * p.width, p.foliage, {
      rows: 6, cols: 4, arch: span * 0.085, flare: 0.56, power: p.tip, twist: sign * 0.48,
      fine: i % 2 === 1, paint: (t, x, c) => (Math.abs(x) > 0.94 ? b.mix(c, BONE, 0.19) : c),
    });
  })];
}
function column(p, top, i) {
  const a = p.phase + m.TURN * i, q = (i + 0.18) / p.n;
  const n = p.close ? 64 : 45;
  const minimum = p.upright ? 0.26 : p.curved ? 0.153 : 0.09;
  const first = max(0, Math.trunc(Math.ceil(((minimum - 0.114) * n) / 0.867)));
  const k = 1 + i * (p.whip ? 1 : 1 + n + (n - first) * 4);
  const start = mul(top, 1 - q * 0.42);
  const h = (1 - start[1]) * (1 - q * (p.trailing ? 1.08 : p.whip ? 0.56 : 0.306) + b.signed(p, k) * 0.11);
  const side = m.radial(a + Math.PI / 2);
  const path = (t) => add(add(add(start, m.radial(a, p.w * (0.086 + q ** 0.54) * (p.upright ? 1.49 * t ** 1.7 : p.curved || p.upright ? Math.sin(1.64 * t) : t), h * t)),
    mul(side, Math.sin(t * Math.PI * (p.octopus ? 2.45 : p.curved ? 2 : 1)) * q * (p.curved ? 0.048 : 0.087))),
  mul(m.UP, p.trailing ? 0.11 * t ** 6 * q - 0.13 * q * t * (1 - t) : p.whip ? 0.04 * Math.sin(t * Math.PI) * q : p.upright ? -0.13 * t ** 5 * q : 0.0));
  const radius = p.radius ?? 0.009;
  const thickness = (t) => radius * (1.14 - 0.43 * t - 0.67 * t ** 16);
  const stem = b.sweep(p, path, thickness, p.base, {
    rows: 18, minRows: 6, cols: 9, minCols: 5,
    paint: (t, x, c) => mul(c, 0.81 + 0.17 * Math.cos(5 * x + t * 12) + 0.23 * t),
  });
  const details = p.whip
    ? range(0, 5).map((j) => {
      const root = path(0.27 + j * 0.105);
      return b.sweep(p, (t) => add(root, m.radial(a + j * m.TURN, (0.08 + 0.04 * Math.sin(7 * j + i)) * t, 0.195 * t - 0.043 * t * t)),
        (t) => 0.006 * (1 - 0.86 * t), p.base, { rows: 5, cols: 5, fine: j % 2 === 1, closeOnly: j === 5 && i % 4 === 0 });
    })
    : range(0, n - 1).flatMap((j) => {
      const t = 0.114 + (0.867 * j) / n, angle = a + j * (p.small ? 2.76 : m.TURN);
      return node(p, k + 1 + j + 4 * max(0, j - first), path, t, angle, thickness(t), j, j >= first);
    });
  const buds = !p.whip ? [] : range(1, 19).map((j) => {
    const d = m.radial(a + j * m.TURN), pt = add(path(j / 21), mul(d, 0.006));
    return b.stem(p, pt, add(pt, mul(d, 0.007)), 0.0011, 0.0001, BONE, { cols: 3, closeOnly: true });
  });
  const skin = p.whip ? relief.shoot(stem, 2, 'single', a + m.TURN, m.TURN, 1 / 21, 1 / 21, 19)
    : relief.shoot(stem, 2, p.trailing ? 'pair' : 'single', a, p.small ? 2.76 : m.TURN, 0.114, 0.867 / n, n);
  return [skin, ...details, ...buds];
}
function columns(p) {
  const top = mul(m.UP, p.whip ? 0.397 : p.octopus ? 0.297 : p.upright ? 0.342 : p.curved ? 0.173 : 0.056);
  const trunk = p.whip ? [b.sweep(p, (t) => mul(top, t), (t) => 0.049 - 0.031 * t, m.linear('#83715f'), { rows: 9, cols: 10 })]
    : [b.stem(p, m.ZERO, top, p.octopus ? 0.076 : 0.044, 0.032, p.base, { cols: 12 })];
  return [...trunk, ...range(0, p.n - 1).flatMap((i) => column(p, top, i))];
}

export function grow(settings) {
  const f = settings.m.form;
  const p = { ...settings, n: settings.m.count, w: settings.m.width, f };
  if (f === 'decarya') return thorns({ ...p, silver: false, comosa: false, base: m.linear('#8b886b') });
  if (f === 'stenoclada') return thorns({ ...p, silver: true, comosa: false, base: m.linear('#91a79e') });
  if (f === 'comosa') return thorns({ ...p, silver: false, comosa: true });
  if (f === 'ascendens') return columns({ ...p, upright: true, base: m.linear('#847767'), foliage: m.linear('#44583d'),
    radius: 0.022, needle: 0.033, blade: 0.037, width: 0.48, lift: 0.25, tip: 0.41 });
  if (f === 'montagnacii') return columns({ ...p, small: true, base: m.linear('#b1a592'), foliage: m.linear('#466528'),
    radius: 0.016, needle: 0.057, blade: 0.026, width: 0.405, lift: 0.56, tip: 0.49 });
  if (f === 'dumosa') return columns({ ...p, whip: true, w: p.w * 0.47, base: m.linear('#97a383') });
  if (f === 'didierea') return columns({ ...p, octopus: true, w: p.w * 0.69, base: m.linear('#866e58'), foliage: m.linear('#52732b'),
    radius: 0.018, needle: 0.075, blade: 0.104, width: 0.052, lift: 0.22, tip: 0.69 });
  if (f === 'trollii') return columns({ ...p, trailing: true, base: m.linear('#887869'), foliage: m.linear('#557528'),
    radius: 0.019, needle: 0.064, blade: 0.052, width: 0.138, lift: 0.56, tip: 0.62 });
  if (f === 'procera') return columns({ ...p, curved: true, base: m.linear('#aba18e'), foliage: m.linear('#3d6729'),
    radius: 0.016, needle: 0.045, blade: 0.033, width: 0.447, lift: 0.39, tip: 0.436 });
  return pachy.grow(p);
}
