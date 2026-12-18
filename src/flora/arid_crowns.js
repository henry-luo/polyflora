// Port of home_flora/arid_crowns.ls: TreeGen nature/outcrops.js. Leaf
// spines and vegetative plantlets.
import * as m from '../botany/mesh.js';
import * as flesh from './arid_leaf.js';
import * as b from '../botany/brush.js';
import * as flora from './outcrops.js';
import { add, sub, mul, max, min, range } from '../lambda/core.js';

export const FORMS = ['vaombe', 'macroclada', 'capitata', 'haworthioides', 'bellatula', 'rauhii', 'albiflora', 'divaricata',
  'beharensis', 'daigremontiana', 'delagoensis', 'fedtschenkoi', 'blossfeldiana', 'synsepala', 'orgyalis'];
const CREAM = m.linear('#e0dcb9');
const BARK = m.linear('#866342');
function markings(p, q, t, x, c) {
  if (p.bristles) return b.mix(c, CREAM, Math.abs(x) > 0.9 ? 0.29 : 0.009);
  if (p.snow) return b.mix(c, CREAM, Math.abs(x) > 0.97 || Math.sin(67 * t - 4 * x * x + 0.4 * Math.sin(37 * x)) + 0.8 * Math.sin(79 * x + 187 * t) > 0.32 ? 0.88 : 0.035);
  if (p.head) return b.mix(c, m.linear('#b16666'), 0.83 * t ** 3 + 0.15 * Math.abs(x));
  if (Math.abs(x) > 0.93) return b.mix(c, p.single || p.branch ? BARK : CREAM, 0.65);
  if (p.narrow && Math.sin(t * 49 + x * 13.7) * Math.cos(x * 36 + t * 71) > 0.67) return b.mix(c, CREAM, 0.67);
  if (p.single) return b.mix(c, p.accent, t ** 2 * (1 - q) * 0.74);
  return c;
}
function aloe_leaf(p, at, k, i, j, n) {
  const a = j * m.TURN + p.phase + i * 2.41, q = (j + 0.4) / n;
  const angle = (p.incline ?? 0.0) + (p.tree ? -1.32 : p.branch ? -0.865 : p.narrow ? -0.41 : -0.185) +
    q * (p.tree ? 2.88 : p.branch ? 2.33 : 1.59);
  const size = p.w * (1 - 0.38 * q ** 3 + 0.088 * b.signed(p, k)) * (p.bristles && i > 0 ? 0.66 : 1.0);
  const width = size * (p.narrow ? 0.041 : p.snow ? 0.226 : p.branch ? 0.089 : p.tree ? 0.096 : 0.14);
  const offset = sub(at, mul(m.UP, (1 - q) * (p.tree ? 0.151 : 0.045)));
  const arch = size * (p.tree ? 0.213 : p.branch ? 0.176 : p.narrow ? 0.226 : 0.073) * (1 - q);
  const mid = (t) => add(offset, m.radial(a, size * t * Math.cos(angle), size * t * Math.sin(angle) + 4 * t * (1 - t) * arch - (p.drape ?? 0.0) * size * t ** 3 * (1 - q)));
  const c = p.tree && q < 0.19 ? BARK : p.base;
  const leaf = flesh.blade(p, k + 2, offset, a, size, 0.0, width, c, {
    mid,
    edge: (t, x) => 1 + (Math.abs(x) > 0.85 ? 0.059 * Math.cos(22 * Math.PI * t) : 0.0),
    rows: p.snow ? 28 : p.bristles ? 10 : 22, cols: p.snow ? 10 : p.bristles ? 4 : 8, minRows: p.bristles || p.bells || p.snow ? 4 : 6, minCols: 4,
    power: 0.646, flare: -1.05, fold: 0.47, twist: 0.21 * b.signed(p, k + 1), paint: (t, x, c) => markings(p, q, t, x, c),
  });
  const spines = [];
  if (!(q > 0.87 || p.narrow))
    for (const sign of [-1, 1])
      for (let z = 2; z <= 10; z++) {
        const dir = m.radial(a + (sign * Math.PI) / 2), row = Math.trunc(Math.floor((z * leaf.rows) / 11 + 0.5));
        const root = leaf.points[row * (leaf.cols + 1) + (sign < 0 ? 0 : Math.trunc(leaf.cols / 2))].p;
        const tip = add(add(root, mul(dir, size * (p.teeth ?? (p.bristles ? 0.088 : 0.023)))), mul(m.UP, size * (p.bristles ? 0.057 : 0.017)));
        spines.push(b.stem(p, root, tip, size * (p.bristles ? 0.0034 : 0.009), 0.0002, p.bristles || p.tree ? CREAM : BARK,
          { cols: 3, fine: true, closeOnly: p.teeth != null && (z % 2 === 1 || p.snow) }));
      }
  const hairs = [];
  if (p.bristles)
    for (let row = 2; row <= 9; row++)
      for (const col of [2, 5, 6, 7]) {
        const foot = leaf.points[row * (leaf.cols + 1) + col].p, z = b.signed(p, k + row * 7 + col);
        const out = m.unit(sub(foot, mid(row / leaf.rows))), curl = m.radial(a + z, 0.041, 0.044);
        hairs.push(b.sweep(p, (u) => add(foot, mul(add(mul(out, (0.064 + 0.012 * z) * u), mul(curl, u * u)), size)),
          (u) => size * (0.0086 - 0.0083 * u), CREAM, { rows: 2, cols: 3, closeOnly: true }));
      }
  return [{ ...leaf, carry: spines.length + hairs.length }, ...spines, ...hairs];
}
function spike(p, k, top, j) {
  const a = p.phase + m.TURN * j;
  const span = (j === 0 ? 0.043 : p.head ? 0.203 : 0.246) * (1 + b.signed(p, k) * 0.126);
  const end = add(top, m.radial(a, span, p.branch ? 0.347 - 0.038 * j : p.tree ? 0.226 - 0.018 * j : (p.single ? 0.627 : 0.414) + 0.065 * b.signed(p, k + 1)));
  const path = (t) => add(b.mix(top, end, t), mul(m.radial(a), span * 0.23 * Math.sin(Math.PI * t)));
  return [b.sweep(p, path, (t) => (p.branch ? 0.49 : p.bells ? 0.39 : 1.0) * (0.012 - 0.006 * t), p.bells || p.branch ? BARK : p.base, { rows: 7, cols: 5 }), ...flora.aloe(p, path, a)];
}
function aloe(p, i) {
  const at = m.radial(p.phase + i * m.TURN, p.bristles && i > 0 ? 0.37 : p.branch ? 0.218 * i : 0.01,
    p.tree ? 0.638 : p.branch ? 0.59 - 0.089 * i : 0.052);
  const main = p.tree || p.branch
    ? b.sweep(p, (t) => mul(at, t), (t) => (p.tree ? 0.061 : 0.042) * (1 + (p.wood ?? 0.17) * Math.cos(53 * t) - 0.26 * t), BARK, { rows: 36, minRows: 9, minCols: 6 })
    : b.stem(p, m.ZERO, at, 0.067, 0.049, p.base);
  const n = p.bristles ? Math.trunc(Math.ceil(p.n * 0.58)) : p.n;
  const k = 1 + i * (3 * n + (p.branch ? 5 : 0));
  const leaves = range(0, n - 1).flatMap((j) => aloe_leaf(p, at, k + 3 * j, i, j, n));
  let flowers = [];
  if (!(p.bristles || !p.flowering)) {
    const top = add(at, mul(m.UP, p.tree ? 0.188 : p.branch ? 0.17 : p.stalk ?? 0.425));
    const spikes = p.spikes ?? (p.tree ? 8 : p.branch ? 5 : p.head ? 3 : 1);
    flowers = [b.stem(p, at, top, p.bells ? 0.006 : 0.017, p.bells ? 0.004 : 0.012, p.bells || p.branch ? BARK : p.base),
      ...range(0, spikes - 1).flatMap((j) => spike(p, k + 3 * n + j * (p.tree || p.branch ? 1 : 2), top, j))];
  }
  return [main, ...leaves, ...flowers];
}

function tint(p, t, x, c) {
  if (p.mother) return b.mix(c, m.linear('#67454b'), 0.68 * max(0.0, Math.cos(37 * t + 9 * x) * Math.sin(26 * x + 7 * t)) ** 2 + 0.18 * Math.abs(x));
  if (p.felt) return b.mix(c, CREAM, 0.2 * Math.abs(x) + 0.19 * t * t);
  if (p.tubes && Math.cos(23 * t - 4 * x) * Math.sin(35 * t + 11 * x) > 0.35) return b.mix(c, m.linear('#644839'), 0.63);
  if (p.walking && x === 0) return b.mix(c, CREAM, 0.24);
  if ((p.walking || p.scallops) && Math.abs(x) > 0.91) return b.mix(c, p.accent, p.scallops ? 0.4 : 0.86);
  return c;
}
// Plantlets emerge from actual margin vertices, including the cant
// and scalloping of the parent leaf. L2 keeps a few silhouette groups.
function offsets(p, leaf, k, a, size) {
  const out = [];
  for (const sign of [-1, 1])
    for (const j of p.tubes ? [21, 23] : [4, 6, 8, 10, 12, 14, 16, 18, 20, 22])
      for (let z = 0; z <= 2; z++) {
        const at = leaf.points[j * (leaf.cols + 1) + (sign < 0 ? 0 : Math.trunc(leaf.cols / 2))].p;
        const seed = k + 3 * j + z, r = size * ((p.tubes ? 0.083 : 0.053) + 0.018 * b.signed(p, seed));
        const c = b.mix(p.base, p.accent, z === 0 ? 0.47 : 0.14);
        out.push(b.blade(p, seed, at, a + sign * 1.28 + z * m.TURN, r * (z === 2 ? 0.28 : 0.66), r * (0.61 + 0.12 * z),
          r * 0.42, c, { rows: 5, cols: 4, fold: 0.6, power: 0.49, flare: 0.73, arch: -0.21 * r,
            fine: (p.tubes ? j === 21 : j % 6 !== 0) || z === 2, closeOnly: j % 4 === 2 && z === 2 }));
      }
  return out;
}
function pair(p, k, root, end, a, offset, j, i) {
  const q = (j + 0.7) / p.n, t = p.felt ? 0.31 + 0.69 * q : 0.082 + 0.918 * q;
  const angle = a + Math.PI * ((i * 2) / p.pairs + j * (p.tubes ? 1 / 3 : 0.5)) + 0.138 * b.signed(p, k);
  const start = add(b.mix(root, end, t), p.katy ? m.radial(angle, 0.012 - 0.006 * t) : m.ZERO);
  const size = p.w * (1 - 0.396 * q ** 3 + 0.071 * b.signed(p, k + 1)) * (offset ? 0.46 : 1.0);
  const width = size * (p.tubes ? 0.053 : p.mother ? 0.238 : p.copper ? 0.288 : p.felt ? 0.42 : 0.401);
  const rise = size * ((p.copper ? 0.087 + q * 0.79 : p.felt ? -0.39 + 0.89 * q : p.walking ? -0.16 + 0.96 * q * q : p.tubes ? 0.14 + q * 0.81 : 0.012 + q * 0.53) + 0.078 * b.signed(p, k + 2));
  const arch = size * (p.mother ? 0.15 : p.tubes ? 0.061 : 0.093);
  const curve = (u) => add(start, m.radial(angle, u * size, u * rise + 4 * arch * u * (1 - u)));
  const tooth = p.copper ? 0.0 : p.felt ? 0.098 : p.scallops ? 0.048 : p.walking ? 0.054 : p.mother ? 0.067 : 0.039;
  const edge = (u) => (1 + tooth * Math.cos((p.felt ? 9 : 16) * Math.PI * u)) *
    (p.katy ? min(1.0, 0.15 + 2.2 * u) : 1.0);
  const flare = p.mother || p.felt ? -0.714 : p.tubes ? 0.0 : p.copper ? 0.49 : 0.871;
  const color = p.tubes ? m.linear('#8d9f67') : p.copper ? b.mix(p.base, p.accent, Math.sqrt(q)) : p.base;
  const fold = p.mother ? 0.514 : 0.243, power = p.walking ? 0.5 : p.tubes ? 0.147 : p.katy ? 0.41 : 0.57;
  const plain = !p.mother && !p.tubes;
  const leaf = flesh.blade(p, k + 3, start, angle, size, rise, width, color, {
    rows: plain ? 21 : 24, cols: 8, minRows: plain ? 6 : 8, minCols: plain ? 5 : 6, mid: curve,
    edge, fold, power, flare, ripple: p.copper ? 0.006 : p.felt ? 0.116 : 0.041,
    paint: (u, x, c) => tint(p, u, x, c),
  });
  const young = p.mother || p.tubes ? offsets(p, leaf, k + 4, angle, size) : [];
  return [{ ...leaf, carry: young.length }, ...young.map((q) => ({ ...q, blade: false }))];
}
function cluster(p, index, clusters) {
  const a = p.phase + index * m.TURN, offset = p.walking && index > 0;
  // Distribute the low basal nodes of the six flowering shoots. Their
  // opposite leaves need space to open before reaching the outer canopy.
  const rank = Math.sqrt(index / clusters);
  const root = offset ? m.radial(a, 0.71, 0.052) : p.katy ? m.radial(a, rank * p.w * 0.68) : m.ZERO;
  const link = offset ? [b.sweep(p, (t) => add(mul(root, t), m.radial(a + 1.57, 0.061 * Math.sin(3.14 * t), 0.073 * Math.sin(3.14 * t))), (t) => 0.012 - 0.005 * t, p.base, { rows: 8, cols: 5 })] : [];
  const stride = 4 + (p.tubes ? 12 : p.mother ? 78 : 0);
  const draws = 1 + p.n * p.pairs * stride;
  const k = 1 + index * (draws + (p.katy ? 19 * 20 : 0));
  const h = (p.walking ? 0.086 : p.katy ? 0.249 : p.felt ? 0.874 : 0.594) * (1 - (0.477 * index) / clusters + 0.086 * b.signed(p, k));
  const spread = p.walking ? 0.0 : p.katy ? 0.223 * rank : (index / clusters) ** 0.66 * (p.copper ? 0.45 : p.felt ? 0.513 : 0.329);
  const end = add(root, m.radial(a, spread, h));
  const main = b.stem(p, root, end, p.felt ? 0.044 : 0.018, p.felt ? 0.018 : 0.009, p.felt ? m.linear('#916e49') : p.base);
  const leaves = [];
  for (let j = 0; j <= p.n - 1; j++)
    for (let i = 0; i <= p.pairs - 1; i++) leaves.push(...pair(p, k + 1 + (j * p.pairs + i) * stride, root, end, a, offset, j, i));
  let flowers = [];
  if (p.flowering && (p.katy || p.scallops)) {
    const center = add(end, m.radial(a, 0.076, p.katy ? 0.126 : 0.244));
    flowers = [b.stem(p, end, center, 0.013, 0.008, p.base), ...flora.cluster(p, k + draws, center, a)];
  }
  return [...link, main, ...leaves, ...flowers];
}
export function grow(settings) {
  const f = settings.m.form;
  const p = {
    ...settings, n: settings.m.count, w: settings.m.width, tree: f === 'vaombe', branch: f === 'divaricata', head: f === 'capitata',
    bristles: f === 'haworthioides', single: f === 'macroclada', snow: f === 'rauhii', white: f === 'albiflora',
    narrow: ['albiflora', 'bellatula'].includes(f), felt: f === 'beharensis', mother: f === 'daigremontiana',
    tubes: f === 'delagoensis', walking: f === 'synsepala', katy: f === 'blossfeldiana', scallops: f === 'fedtschenkoi', copper: f === 'orgyalis',
    pairs: f === 'delagoensis' ? 3 : 2,
  };
  if (f === 'vaombe') return aloe({ ...p, drape: 0.35, pigment: true, base: m.linear('#59813a'), teeth: 0.016, wood: 0.045, spikes: 7, flowerCount: 25 }, 0);
  if (f === 'macroclada') return aloe({ ...p, pigment: true, teeth: 0.019, base: m.linear('#94884f'), accent: m.linear('#d94c2d'), incline: 0.44, stalk: 0.79, flowerCount: 58 }, 0);
  if (f === 'capitata') return aloe({ ...p, pigment: true, teeth: 0.012, base: m.linear('#889794'), incline: 0.139, flowerCount: 34 }, 0);
  if (f === 'haworthioides') return range(0, 4).flatMap((i) => aloe({ ...p, incline: 0.39, teeth: 0.038, base: m.linear('#305432') }, i));
  if (f === 'bellatula') return aloe({ ...p, pigment: true, bells: true, flowerCount: 12, incline: 0.186, stalk: 0.396 }, 0);
  if (f === 'rauhii') return aloe({ ...p, pigment: true, teeth: 0.011, base: m.linear('#547341'), flowerCount: 14 }, 0);
  if (f === 'albiflora') return aloe({ ...p, pigment: true, bells: true, flowerCount: 10, incline: 0.28, base: m.linear('#647647') }, 0);
  if (f === 'divaricata') return range(0, 2).flatMap((i) => aloe({ ...p, pigment: true, w: p.w * 1.18, drape: 0.19, teeth: 0.013, wood: 0.066, flowerCount: 10, base: m.linear('#74867d') }, i));
  const n = p.mother || p.tubes ? 1 : p.katy || p.scallops ? 6 : p.walking || p.copper ? 3 : 4;
  return range(0, n - 1).flatMap((i) => cluster(p, i, n));
}
