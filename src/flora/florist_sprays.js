// Port of home_flora/florist_sprays.ls. A spray is a sequence of rooted
// branchlets. Sample one shared curve for a stem's rings and the insertion
// points of the next order.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as f from './foliage.js';
import * as b from './florist_bloom.js';
import { add, sub, mul, sum } from '../lambda/core.js';

function twig(start, end, r, k) {
  const dx = sub(end, start);
  const bow = mul([Math.sin(k), 1.0, Math.cos(k)], Math.sqrt(sum(mul(dx, dx))) * 0.071);
  const nodes = Array.from({ length: 7 }, (_, i) => {
    const t = i / 6;
    return add(add(start, mul(dx, t)), mul(bow, Math.sin(t * Math.PI)));
  });
  return { nodes, mesh: g.stalk(nodes, Array.from({ length: 7 }, (_, i) => r * (1.0 - 0.061 * i)), 6, [0.24, 0.36, 0.12], [0.47, 0.56, 0.23]) };
}
// Distances in percent of floret width. A branchlet carries the whole
// flower, so a congested spray can turn at the branchlet base.
export const stalk_percent = (id) => (id === 'rice-flower' ? 183 : id === 'statice' ? 106
  : id === 'caspia' ? 369 : id === 'babys-breath' ? 316 : id === 'goldenrod' ? 96
  : id === 'oncidium' ? 52 : 48);
export const mount = (v, mesh) => b.mounted(mesh, stalk_percent(v.id), v.id === 'rice-flower' || v.id === 'caspia' ? 3.31 : 2.62, p.GREEN);
function branch(sp, s, ax, j, i) {
  const k = ax.k + 57 * i;
  const t = i / (sp.count - 1);
  const cloud = sp.layout === 'cloud';
  const golden = sp.layout === 'panicle';
  const wax = sp.id === 'waxflower';
  const rice = sp.id === 'rice-flower';
  const oncidium = sp.id === 'oncidium';
  const n = cloud ? 5 : golden ? 6 : oncidium ? 3 : 4;
  const a = i === 0 && j === 0 ? 0.15 : ax.a + i * 2.39996 + 0.47 * g.random(k);
  const root = f.at(ax, 0.49 + 0.51 * t);
  const reach = ax.h * (wax ? 0.087 : golden ? 0.25 : 0.177) * (1.04 - 0.82 * t) * (0.84 + 0.25 * g.random(k + 3));
  const end = add(root, g.radial(a, reach, ax.h * (golden ? 0.073 : wax ? 0.066 : 0.17) * (1.0 - 0.72 * t)));
  const parent = twig(root, end, sp.gauge * 0.49, k);
  const shoots = Array.from({ length: n }, (_, q) => {
    const key = k + 31 * q, u = q / (n - 1), start = parent.nodes[7 - n + q];
    const yaw = a + (q % 2 === 0 ? 1 : -1) * (0.39 + 0.65 * g.random(key)) * (1 - 0.64 * u);
    const span = wax ? 9 : golden ? 22 : cloud ? 49 : rice ? 9 : oncidium ? 54 : 27;
    const finish = add(start, g.radial(yaw, span * (0.66 + 0.42 * g.random(key + 3)), span * (golden ? 0.53 : 0.87)));
    const limb = twig(start, finish, 0.18 * sp.gauge, key);
    const count = cloud ? 6 : golden ? 5 : wax || oncidium ? 1 : rice ? 13 : 6;
    const florets = Array.from({ length: count }, (_, z) => {
      const seed = key + z * 71;
      const az = oncidium ? 1.22 * Math.sin(k + q) : wax ? yaw : yaw + z * 2.4;
      const origin = limb.nodes[rice || count === 1 ? 6 : 7 - count + z];
      const angle = rice ? 0.84 * Math.sqrt((z + 0.12) / count) : cloud ? 0.38 + 0.67 * g.random(seed)
        : golden ? 0.47 + 0.52 * g.random(seed) : sp.tilt * (0.78 + 0.45 * g.random(seed + 3));
      const scale = sp.diameter * s.size * 0.0001 * (0.81 + 0.24 * g.random(seed + 8));
      const pos = add(origin, mul(g.radial(az, Math.sin(angle), Math.cos(angle)), scale * stalk_percent(sp.id)));
      const phase = i + j + q + z === 0 ? 'open' : t > 0.94 || g.random(seed + 5) < 0.109 ? 'bud' : t > 0.69 ? 'half'
        : g.random(seed + 6) < 0.095 ? 'fading' : j % 2 === 0 ? 'open' : 'alternate';
      return { stage: phase, pos, matrix: p.scaled(origin, az, -angle, scale) };
    });
    return { mesh: g.merge([limb.mesh, b.oval(finish, 0.16 * sp.gauge, 0.17 * sp.gauge, p.GREEN, 7)]), sites: florets };
  });
  const sprouts = [];
  if (rice || wax)
    for (let m = 1; m <= 5; m++)
      for (const sign of [-1, 1]) {
        const angle = a + sign * (0.9 + 0.23 * m);
        sprouts.push(g.stalk([parent.nodes[m], add(parent.nodes[m], g.radial(angle, 7, 6)), add(parent.nodes[m], g.radial(angle, 13, 17))],
          [0.79, 0.67, 0.055], 5, [0.14, 0.31, 0.16], [0.41, 0.56, 0.24]));
      }
  return { sites: shoots.flatMap((q) => q.sites), twigs: [parent.mesh, ...shoots.map((q) => q.mesh), ...sprouts] };
}
export function build(sp, s, axes) {
  const branches = [];
  axes.forEach((ax, j) => { for (let i = 0; i <= sp.count - 1; i++) branches.push(branch(sp, s, ax, j, i)); });
  return { sites: branches.flatMap((q) => q.sites), twigs: branches.flatMap((q) => q.twigs) };
}
// Small fused corollas have a fluted throat and lobes continuing from the
// mouth. Separate free petals are used for pinks, stock and wax.
function throat(v, h, r, n) {
  const points = [];
  for (let i = 0; i <= 12; i++)
    for (let j = 0; j <= n * 5 - 1; j++) {
      const t = i / 12, a = (-g.TAU * j) / (n * 5), tooth = Math.cos(n * a);
      const fq = t ** 3.0, radius = r * (0.28 + 0.72 * fq + 0.09 * tooth * fq);
      points.push(g.vertex(g.radial(a, radius, h * t + 4 * fq * tooth), mul(p.mix(v.base, v.tip, t), 0.91 + 0.079 * tooth)));
    }
  return g.grid(12, n * 5, true, points);
}
export function floret(v) {
  const id = v.id;
  const stock = id === 'stock', tuber = id === 'tuberose', wax = id === 'waxflower';
  const rice = id === 'rice-flower', stat = ['statice', 'caspia'].includes(id);
  const gold = ['goldenrod', 'feverfew'].includes(id);
  const ver = id === 'veronica';
  const count = stock || ver ? 4 : tuber ? 6 : gold ? (id === 'feverfew' ? 17 : 11) : 5;
  const h = tuber ? 64 : stat ? 43 : ver ? 32 : wax || stock ? 19 : gold ? 8 : 12;
  const d = wax ? 18 : ver ? 10 : gold ? 19 : tuber ? 11 : stat ? 39 : rice ? 19 : 9;
  const lift = 0.073 + 0.95 * (1 - v.opening) + (rice ? 1.04 : tuber ? 0.42 : v.old ? -0.33 : 0.0);
  const rim = stat ? p.CREAM : v.tip;
  const mid = gold ? [0.98, 0.74, 0.068] : ver ? p.mix(v.tip, p.CREAM, 0.37) : wax ? [0.38, 0.087, 0.17] : rice ? v.tip : p.CREAM;
  const baseRadius = stat ? 5.5 : wax ? 0.93 * d : 0.76 * d;
  const lobes = Array.from({ length: count }, (_, j) => {
    const a = (j * g.TAU) / count;
    const l = rice ? 26 : stat ? 13 : id === 'goldenrod' ? 22 : gold || wax ? 34 : 45;
    const w = stock ? 48 : id === 'goldenrod' ? 6 : gold ? 13 : stat ? 16 : tuber ? 29 : rice ? 31 : wax ? 39 : 35;
    return b.blade(g.radial(a, baseRadius, h - 2), a, l * (0.95 + 0.11 * g.random(v.key + j)), w, lift + 0.146 * Math.sin(j * 4.1),
      tuber ? -0.41 : rice ? 0.48 : wax || gold ? -0.16 : 0.09, stat ? p.CREAM : v.base, rim, tuber ? 0.67 : stock || wax ? 0.51 : gold ? 0.31 : 0.43, 0.115, tuber || stock ? 18 : 11);
  });
  let heart;
  if (gold) heart = Array.from({ length: 137 }, (_, j) => {
    const r = Math.sqrt(j / 137);
    return b.oval(g.radial(j * 2.39996, r * 20, h + 8.5 - 7 * r * r + 1.25 * g.random(j)), 1.78, id === 'goldenrod' ? 6.1 : 2.7, p.mix(mid, [1.0, 0.87, 0.19], g.random(j)), 6);
  });
  else if (rice) heart = [];
  else heart = Array.from({ length: (ver ? 1 : wax ? 9 : stock || tuber ? 5 : 4) + 1 }, (_, j) => {
    const a = j * 2.39996;
    const o = g.radial(a, stat ? 3 : d * 0.47, h), y = ver ? 38 : wax || stock ? 8 : stat ? 5 : 16;
    const tip = add(o, g.radial(a, 5.0, y));
    return [g.tube([o, tip], [0.98, 0.64], 5, p.CREAM), b.oval(tip, 1.8, 2.59, ver ? v.base : p.GOLD, 5)];
  }).flat();
  const collar = id === 'babys-breath' || tuber ? Array.from({ length: count }, (_, i) => {
    const a = ((i + 0.5) * g.TAU) / count;
    return b.blade(g.radial(a, d * 0.71, h - 1), a, tuber ? 28 : 34, tuber ? 17 : 24, lift + (tuber ? 0.21 : 0.41), 0.09, v.base, v.tip, 0.42, 0.16, 10);
  }) : [];
  const neck = gold || rice ? b.oval([0, 4, 0], d + 2.0, 7.0, p.GREEN, 10) : throat(v, h, d, count);
  const disc = stat ? b.oval([0, h - 5.0, 0], d * 0.79, 3.4, v.tip, 16) : b.oval([0, h - 1, 0], d * (ver ? 0.71 : 0.96), rice ? 19 : 4, mid, 14);
  const cup = stat ? [b.oval([0, h, 0], 6.9, 3.3, mid, 10)] : [];
  return g.merge([neck, disc, ...cup, ...lobes, ...collar, ...heart]);
}
