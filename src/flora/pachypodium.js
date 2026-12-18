// Port of home_flora/pachypodium.ls. Local coordinates are fractions of
// the flowering plant. Keep the cork, spine bases and rosettes on the
// same curved shoot through deformation.
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as stalks from './flower_stalk.js';
import * as v from '../lambda/scene/camera.js';
import { add, sub, mul, max, min, range } from '../lambda/core.js';

const IVORY = m.linear('#ddd399');
const OLIVE = m.linear('#92943e');
const HORN = m.linear('#b78048');
const LIME = m.linear('#91aa36');
const CHROME = m.linear('#ffe320');

function armoured(p, path, radius, rows, cols, sites, key) {
  const wood = b.sweep(p, path, radius, p.bark, {
    rows, cols, keepWidth: p.horombe, tile: p.horombe ? 3 : 0, minRows: 5, minCols: 7,
    sculpt: (pt, o, t, a) => b.mix(o, pt, 1 + 0.032 * Math.cos(3 * a + t * 3 + p.phase) +
      0.012 * Math.sin(5 * a + 6 * t) + 0.004 * Math.sin(13 * a - 15 * t + Math.cos(7 * a + 3 * t))),
    paint: (t, a, c) => mul(c, 0.86 + 0.14 * t + 0.091 * Math.cos(11 * a + 5 * t) + 0.062 * Math.sin(17 * a + 38 * t) +
      0.094 * Math.cos(26 * a - 51 * t + Math.sin(7 * a + 8 * t)) +
      (p.horombe ? 0.23 * (b.draw(p, key + Math.trunc(t * rows) * cols + Math.trunc((a * cols) / b.TAU)) - 0.48) : 0.0)),
  });
  // Use actual ring samples. A world-horizontal offset buries one side
  // of a thorn pair on an inclined branch and leaves the other floating.
  const nodes = range(0, sites - 1).map((i) =>
    [Math.trunc(((i * m.TURN + p.phase) * cols) / b.TAU) % cols, 1 + Math.trunc(((rows - 1) * (i + 0.5)) / sites)]);
  const skin = {
    ...wood, spineMap: {
      panel: key === 1 ? 3 : 2,
      // The broad trunk needs more texels around its circumference.
      wide: !p.tree, style: p.tree ? 'triple' : 'pair',
      // Compensate for a squat base without shrinking marks below a texel.
      stretch: min(2.0, max(1.0, 3 * p.girth / p.heightBase)),
      sites: nodes.map((pt) => [pt[0] / cols, pt[1] / rows]),
    },
  };
  const spines = [];
  const every = p.f === 'baronii' ? 7 : p.tree ? 6 : p.horombe ? 5 : 4;
  for (let i = 0; i <= sites - 1; i++)
    for (const sign of p.tree ? [-1, 0, 1] : [-1, 1]) {
      const k = key + 3 * i;
      const col = nodes[i][0], j = nodes[i][1], t = j / rows;
      const pt = wood.points[j * (cols + 1) + col].p, out = m.unit(sub(pt, path(t)));
      const axis = m.unit(sub(path(t + 0.001), path(t - 0.001))), side = v.cross(axis, out);
      const h = p.spine * (p.f === 'geayi' ? 0.34 + 0.79 * t : 1.0) * (0.73 + 0.27 * t + 0.24 * b.signed(p, k));
      const at = add(pt, mul(sub(mul(side, 0.088 * sign), mul(out, 0.087)), h));
      const end = add(at, mul(add(add(out, mul(side, 0.34 * sign)), mul(axis, (sign === 0 ? -0.39 : 0.16) + 0.19 * b.signed(p, k + 1))), h));
      spines.push(b.sweep(p, (z) => b.mix(at, end, z), (z) => h * (0.006 + 0.21 * (1 - z) ** 2), HORN, {
        cols: 4, rows: 2, fine: true, closeOnly: i % every !== 0,
        paint: (z, a, c) => mul(b.mix(p.bark, c, z ** 0.62), 1.1 - 0.35 * z),
      }));
    }
  return [skin, ...spines];
}

// A single sheet from the green calyx through the inflated throat into
// the five slightly twisted, overlapping lobes. No disc over the opening.
function corolla(p, foot, d, r, spin) {
  const frame = m.around(d);
  const bell = b.patch(p.f === 'baronii' ? 9 : 12, 30, 1, (u, t, j) => {
    const a = u * b.TAU, flute = Math.cos(5 * a);
    const z = max(0.0, (t - 0.58) / 0.42), lip = (0.51 + 0.49 * flute) ** (p.f === 'baronii' ? 0.236 : 0.37);
    const base = Math.sin(min(1.0, t * 1.75) * Math.PI * 0.77) ** 2;
    const span = 0.044 + (p.f === 'densiflorum' ? 0.156 : p.f === 'rosulatum' ? 0.138 : p.f === 'brevicaule' ? 0.10 : p.tree || p.f === 'baronii' ? 0.085 : 0.28) * base + z * (0.18 + 0.59 * lip) + 0.023 * flute * base;
    const fold = p.horombe ? (0.5 + 0.5 * flute) ** 3 * max(0.0, 1 - Math.abs(t - 0.51) * 5.8) : 0.0;
    const depth = t * 1.94 + 0.14 * fold - 0.69 * z + z * z * (0.12 * flute + 0.092 * Math.sin(a * 3 + spin) + 0.055 * Math.sin(11 * a));
    const dir = m.direction(frame, a + spin + (p.horombe ? 0.57 : 0.42) * z + 0.082 * Math.sin(5 * a) * z);
    const rgb = p.horombe && t > 0.17 && t <= 0.59 ? b.mix(p.petals, p.throat, 0.94 * (0.5 - 0.5 * flute))
      : t <= 0.17 ? b.mix(OLIVE, p.petals, j * 0.46)
      : t <= (p.tree || p.f === 'baronii' ? 0.68 : 0.51)
        ? (p.tree ? p.throat : p.f === 'baronii' ? (t < 0.55 ? mul(p.petals, 0.49) : p.throat) : b.mix(p.petals, p.throat, 0.54 * (0.5 - 0.5 * flute)))
        : p.petals;
    return [add(foot, mul(add(mul(d, depth), mul(dir, span - 0.10 * fold)), r)), mul(rgb, 0.61 + 0.48 * t + 0.045 * Math.sin(13 * a + 2 * t))];
  }, { wrap: true, minRows: 4, minCols: p.horombe ? 12 : 8 });
  const cone = p.f === 'densiflorum' ? [b.stem(p, add(foot, mul(d, 0.78 * r)), add(foot, mul(d, 1.43 * r)), 0.14 * r, 0.026 * r, IVORY, { cols: 5, fine: true })] : [];
  return b.tagged([bell, ...cone], 'flower', null, 'pachypodium');
}
function cluster(p, tip, a, k) {
  const length = p.lift * (1 + 0.23 * b.signed(p, k));
  const path = (t) => add(add(tip, m.radial(a, length * (0.27 * t + 0.11 * t * t), length * t)),
    m.radial(a + 1.57, length * 0.041 * Math.sin(3.14 * t)));
  const top = path(1.0);
  const stalk = b.sweep(p, path, (t) => 0.0044 - 0.0017 * t, OLIVE, { rows: 8, cols: 6 });
  const sprays = range(0, p.blooms - 1).flatMap((i) => {
    const angle = a + i * m.TURN, r = p.flower * (1 + 0.13 * b.signed(p, k + i + 1));
    const dir = m.unit(m.radial(angle, 0.9, 0.48 + 0.37 * i + 0.22 * b.signed(p, k + 7 + i)));
    // Open flowers branch below the apical bud cluster. The buds
    // stay on the tip instead of starting inside every pedicel.
    const base = path(max(0.54, 1 - 0.38 * r / length));
    const foot = add(base, mul(add(mul(dir, 0.76), mul(m.UP, 0.1)), r));
    return [stalks.lateral(p, base, foot, dir, r * 0.054, r * 0.067, OLIVE, { rows: 4, cols: 5 }), ...corolla(p, foot, dir, r, angle)];
  });
  const buds = range(0, 2).flatMap((j) => {
    const d = m.unit(m.radial(a + j * m.TURN + 1.6, 0.32, 1.0));
    const span = p.flower * (0.7 + 0.21 * j);
    const base = add(top, m.radial(a + j * m.TURN + 1.6, 0.00175));
    return b.tagged([b.sweep(p, (t) => add(base, mul(d, span * t)), (t) => 0.00074 + span * 0.118 * Math.sin(Math.PI * t ** 1.5),
      OLIVE, { rows: 7, cols: 6, fine: true, paint: (t, x, c) => mul(b.mix(c, p.petals, t * t), 0.83 + 0.13 * Math.cos(5 * x + t)) })],
    'flower', null, 'bud');
  });
  return [stalk, ...sprays, ...buds];
}
function crown(p, tip, a, k) {
  return range(0, p.leaves - 1).map((i) => {
    const u = i / p.leaves, s = k + i * 5;
    const angle = a + i * m.TURN + 0.11 * b.signed(p, s), tilt = p.pitch + u * 1.47 + 0.21 * b.signed(p, s + 1);
    const length = p.blade * (1 - 0.42 * u ** 3 + 0.17 * b.signed(p, s + 2));
    const fill = b.mix(p.foliage, LIME, u ** 3 * 0.55);
    return b.blade(p, s + 4, sub(tip, mul(m.UP, (p.horombe ? 0.006 : 0.018) * (1 - u))), angle, length * Math.cos(tilt), length * Math.sin(tilt), length * p.width, fill, {
      rows: 12, cols: 8, minRows: p.horombe ? 4 : 3, keepWidth: p.horombe, arch: length * ((p.tree ? 0.197 : 0.092) - 0.048 * u), fold: 0.27, flare: 0.54, power: 0.69, tile: 0,
      // Narrow the mesh strip straddling the pale midrib.
      edge: p.horombe ? (t, x) => (Math.abs(x) === 0.25 ? 0.34 : 1.0) : null,
      ripple: 0.065, twist: 0.36 * b.signed(p, s + 3), curve: length * 0.067 * b.signed(p, s),
      paint: (t, x, c) => (x === 0 ? b.mix(c, p.vein ?? IVORY, p.horombe ? 0.86 - 0.28 * t : p.vein != null ? 0.63 : 0.34 - 0.21 * t)
        : Math.abs(x) > 0.99 ? b.mix(c, IVORY, 0.12) : mul(c, 1 + 0.066 * Math.sin(34 * t - 6 * Math.abs(x)))),
    });
  });
}
function shoot(p, axis, i) {
  const k = 901 + i * 311, q = (i + 0.3) / p.n;
  const a = p.phase + i * m.TURN + 0.14 * b.signed(p, k);
  const start = axis((p.f === 'rosulatum' ? 0.82 : p.f === 'densiflorum' ? 0.80 : 0.91) - q * 0.19);
  const fork = p.f === 'densiflorum' ? p.girth * q * 0.81 : 0.0;
  const w = p.w * p.reach * (0.23 + 0.81 * q ** 0.62);
  const h = p.rise * (1 - 0.47 * q + 0.16 * b.signed(p, k + 1));
  const path = (t) => add(add(start, m.radial(a, fork + (w - fork) * (t + 0.15 * Math.sin(Math.PI * t)), h * t)),
    m.radial(a + Math.PI / 2, w * 0.084 * Math.sin(t * 4)));
  const size = (t) => p.arm * (1.18 - 0.58 * t - 0.48 * t ** 14);
  const tip = path(1.0);
  let forked = [];
  if (p.f === 'rutenbergianum') {
    const end = add(tip, m.radial(a + 1.34, 0.12, -0.009));
    forked = [b.sweep(p, (t) => add(b.mix(path(0.57), end, t), m.radial(a + 1.33, 0.041 * Math.sin(3.14 * t))),
      (t) => 0.024 - 0.014 * t, p.bark, { rows: 9, cols: 8 }), ...crown({ ...p, leaves: 10 }, end, a + 1.34, k + 202)];
  }
  return [...forked, ...armoured(p, path, size, 17, 14, p.nodes, k + 60), ...crown(p, tip, a, k + 101),
    ...(p.flowering && i % p.stride === 0 ? cluster(p, tip, a + 0.09, k + 10) : [])];
}
function shrub(p) {
  const axis = (t) => m.radial(p.phase, 0.021 * t * t, p.heightBase * t);
  const radius = (t) => (p.tree ? p.girth * (1 + 0.106 * Math.sin(5 * t) - 0.24 * t - 0.65 * t ** 12)
    : p.girth * (0.59 + 0.48 * Math.sin(Math.PI * (0.1 + 0.96 * t ** 0.74)) - 0.49 * t ** 9));
  return [...armoured(p, axis, radius, p.f === 'geayi' ? 48 : 32, 36, p.sites, 1),
    ...(p.f === 'geayi' ? crown(p, axis(1.0), p.phase, 1700) : range(0, p.n - 1).flatMap((i) => shoot(p, axis, i)))];
}
// Lobes grade into one low, weathered cushion.
function cushion(p) {
  const skin = {
    rows: 14, cols: 22, minRows: 5, minCols: 8,
    shape: (z, a) => 1 + 0.088 * Math.sin(4 * a + z) + 0.052 * Math.cos(7 * a - 3 * z),
    paint: (t, a, c) => mul(c, 0.61 + 0.42 * t + 0.12 * Math.cos(9 * a + 4 * t) + 0.14 * Math.sin(a * 14 - 47 * t)),
  };
  const base = b.bead(p, mul(m.UP, 0.098), p.w * 0.62, 0.119, p.bark, skin);
  return [base, ...range(0, p.n - 1).flatMap((i) => {
    const a = i * m.TURN + p.phase, q = Math.sqrt(i / p.n);
    const w = p.w * (0.296 + 0.061 * b.signed(p, i + 1)), h = 0.124 + 0.027 * b.signed(p, i + 41);
    const pt = m.radial(a, q * p.w * 0.585, 0.159 - 0.051 * q), top = add(pt, mul(m.UP, h));
    const bud = b.bead(p, pt, w, h, p.bark, skin);
    return [{ ...bud, spineMap: { panel: 2, style: 'single', sites: range(0, 10).map((j) => [j / 11, 0.88]) } }, ...crown(p, top, a, 311 * i + 92),
      ...range(0, 10).map((j) => {
        const d = m.radial(a + j * m.TURN), foot = sub(add(top, mul(d, w * 0.27)), mul(m.UP, 0.065 * h));
        return b.stem(p, foot, add(foot, mul(add(d, m.UP), 0.017)), 0.005, 0.0001, HORN, { cols: 3, fine: true });
      }),
      ...(p.flowering && i % 3 === 0 ? cluster(p, top, a, 311 * i + 25) : [])];
  })];
}
export function grow(p) {
  const form = {
    ...p, heightBase: 0.413, girth: 0.145, rise: 0.255, arm: 0.048, reach: 0.67,
    bark: m.linear('#bdb293'), sites: 85, nodes: 24, spine: 0.023,
    blade: 0.124, width: 0.167, pitch: -0.12, leaves: 11, foliage: m.linear('#537323'),
    flower: 0.058, lift: 0.296, stride: 3, blooms: 4, petals: CHROME, throat: IVORY,
  };
  if (p.f === 'horombense') return shrub({ ...form, horombe: true, pitch: 0.046, blade: 0.137, width: 0.154,
    sites: 112, nodes: 29, spine: 0.026, heightBase: 0.461, flower: 0.062, lift: 0.326,
    bark: m.linear('#baad95'), petals: m.linear('#ffd307'), throat: m.linear('#f8edb1') });
  if (p.f === 'rosulatum') return shrub({ ...form, heightBase: 0.316, girth: 0.205, rise: 0.47, arm: 0.035, reach: 0.78,
    bark: m.linear('#aba699'), sites: 36, nodes: 28, spine: 0.021, blade: 0.133, width: 0.123,
    pitch: 0.07, leaves: 10, flower: 0.041, lift: 0.216, stride: 2, blooms: 3, throat: OLIVE });
  if (p.f === 'densiflorum') return shrub({ ...form, heightBase: 0.238, girth: 0.313, rise: 0.52, arm: 0.036, reach: 0.97,
    bark: m.linear('#aaa497'), sites: 16, nodes: 21, spine: 0.016, blade: 0.071, width: 0.205,
    pitch: 0.22, leaves: 4, flower: 0.033, lift: 0.377, stride: 2, blooms: 5, petals: m.linear('#ffce13'),
    throat: m.linear('#d28b09') });
  if (p.f === 'brevicaule') return cushion({ ...form, leaves: 7, blade: 0.077, width: 0.24, pitch: -0.21, blooms: 1,
    flower: 0.067, lift: 0.123, bark: m.linear('#b5aa93') });
  if (p.f === 'baronii') return shrub({ ...form, heightBase: 0.27, girth: 0.123, rise: 0.459, arm: 0.036, reach: 1.19,
    bark: m.linear('#9c8864'), sites: 47, nodes: 24, spine: 0.018, blade: 0.169, width: 0.217,
    pitch: -0.27, leaves: 10, foliage: m.linear('#345921'), flower: 0.051, lift: 0.19, stride: 1, blooms: 5,
    petals: m.linear('#ef343e'), throat: m.linear('#ffec7d') });
  if (p.f === 'lamerei') return shrub({ ...form, tree: true, heightBase: 0.665, girth: 0.067, rise: 0.283, arm: 0.032, reach: 0.755,
    bark: m.linear('#aaa28e'), sites: 142, nodes: 42, spine: 0.024, blade: 0.209, width: 0.077,
    pitch: -0.49, leaves: 25, foliage: m.linear('#4f721e'), flower: 0.041, lift: 0.069, stride: 3, blooms: 3,
    petals: m.linear('#fffdf1'), throat: CHROME });
  if (p.f === 'geayi') return shrub({ ...form, tree: true, heightBase: 0.91, girth: p.w * 0.452, bark: m.linear('#c2bcb1'),
    sites: 207, spine: 0.034, blade: 0.214, width: 0.045, pitch: -0.46, leaves: 41 + 6 * p.n,
    foliage: m.linear('#536960'), vein: m.linear('#d1947d') });
  if (p.f === 'rutenbergianum') return shrub({ ...form, tree: true, heightBase: 0.594, girth: 0.089, rise: 0.487,
    arm: 0.032, reach: 0.74, bark: m.linear('#a59b88'), sites: 56, nodes: 30, spine: 0.012,
    blade: 0.138, width: 0.087, pitch: -0.41, leaves: 19, flower: 0.05, lift: 0.064, stride: 2, blooms: 4,
    petals: m.linear('#fffdf7'), throat: LIME });
  return shrub(form);
}
