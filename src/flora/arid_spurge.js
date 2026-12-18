// Port of home_flora/arid_spurge.ls: TreeGen nature/madagascar-flowers.js.
// Spurge stems and spotted foliage.
import * as m from '../botany/mesh.js';
import * as flesh from './arid_leaf.js';
import * as b from '../botany/brush.js';
import * as flora from './outcrops.js';
import * as flower from './brush_bloom.js';
import * as relief from './spine_relief.js';
import { add, mul, max, range, idiv } from '../lambda/core.js';

export const FORMS = ['milii', 'leuconeura', 'lophogona', 'geroldii'];
function euphorbia(p, i, count) {
  const a = p.phase + i * m.TURN;
  // A uniform radial increment packs the first few flower clusters
  // into the centre. Give each spiny shoot an equal share of the crown.
  const rank = p.spiny ? Math.sqrt(i / count) : i / count;
  const path = (t) => m.radial(a, rank * (p.spiny ? 0.558 : p.bare ? 0.577 : 0.423) * t + 0.038 * Math.sin(t * 5.64),
    t * (0.826 - (0.29 * i) / count + 0.061 * Math.sin(i * 11)));
  const r = p.jewel ? 0.053 : p.pink ? 0.031 : p.spiny ? 0.021 : 0.013;
  const main = b.sweep(p, path, (t) => r * (1 - 0.61 * t ** 11), p.wood, {
    rows: 21, cols: 10, minRows: 6, minCols: p.jewel ? 10 : 5,
    sculpt: (pt, o, t, x) => b.mix(o, pt, 1 + 0.163 * Math.cos(5 * x + 0.89 * t) + 0.064 * Math.sin(37 * t)),
    paint: (t, x, c) => mul(c, 0.95 + 0.24 * Math.cos(5 * x) + 0.14 * Math.cos(63 * t)),
  });
  const spine = p.spiny || p.jewel || p.pink;
  const thorns = !spine ? [] : range(0, 31).map((j) => {
    const d = m.radial(a + j * m.TURN, 1.0, 0.38), pt = add(path(j / 34), mul(d, r * 0.73));
    return b.stem(p, pt, add(pt, mul(d, p.spiny ? 0.079 : 0.026)), p.jewel ? 0.003 : 0.006, 0.00019, p.spiny ? m.linear('#6a4b36') : p.wood,
      { fine: true, cols: 4, closeOnly: p.spiny && j % 2 === 1 });
  });
  const n = p.jewel || p.pink ? p.n : p.spiny ? 10 : 15;
  const q = p.jewel ? 0.66 : p.pink ? 0.73 : p.spiny ? 0.625 : 0.29;
  const color = p.jewel ? m.linear('#964639') : p.base;
  const heads = p.pink ? 7 : p.bare ? 4 : 5;
  const k = 1 + i * (2 * n + 2 * heads);
  const paint = (t, x, c) => (p.jewel ? b.mix(c, p.accent, x === 0 ? 0.38 : 0.137 * max(0.0, Math.cos((t - Math.abs(x) * 0.24) * Math.PI * 13)) ** 3) : c);
  const leaves = range(0, n - 1).flatMap((j) => {
    const t = j / n, angle = a + (spine ? j * m.TURN : (j % 2) * Math.PI + Math.PI * 0.5 * idiv(j, 2));
    const root = path(q + (1 - q) * (spine ? t : (2 * idiv(j, 2)) / n));
    const size = p.w * (p.pink ? 1.28 : 1.0) * (1 + 0.14 * b.signed(p, k + 2 * j) - 0.33 * t ** 4);
    const pt = add(root, m.radial(angle, size * 0.239, size * (0.51 * t - 0.16)));
    return [b.stem(p, root, pt, 0.006, 0.004, color),
      flesh.blade(p, k + 2 * j + 1, pt, angle, size, size * (t * 1.318 - 0.517), size * (p.jewel ? 0.221 : p.pink ? 0.136 : 0.296), p.base,
        { rows: p.jewel ? 20 : 10, cols: p.jewel ? 10 : 6, power: 0.677, flare: 0.589, arch: 0.172 * size, paint })];
  });
  const crests = [];
  if (p.pink)
    for (let j = 1; j <= 17; j++)
      for (let s = 0; s <= 4; s++) {
        const t = j / 19, d = m.radial((s * b.TAU) / 5 - 0.16 * t), at = add(path(t), mul(d, r * 0.95));
        crests.push(b.stem(p, at, add(add(at, mul(d, 0.019)), mul(m.UP, 0.007)), 0.007, 0.0004, m.linear('#d1b288'), { cols: 4, closeOnly: true }));
      }
  const flowers = p.jewel || !p.flowering ? [] : range(0, heads - 1).flatMap((j) => flora.euphorbia(p, k + 2 * n + 2 * j, path(0.972), a + m.TURN * j));
  const skin = spine ? relief.shoot(main, 3, 'single', a, m.TURN, 0.0, 1 / 34, 32) : main;
  return [skin, ...thorns, ...crests, ...leaves, ...flowers];
}
export function grow(settings) {
  const f = settings.m.form, jewel = f === 'leuconeura', pink = f === 'lophogona', spiny = f === 'milii';
  const p = {
    ...settings, bare: f === 'geroldii', accent: f === 'geroldii' ? m.linear('#ef2447') : settings.accent,
    base: f === 'geroldii' ? m.linear('#345b2b') : jewel ? m.linear('#33622b') : spiny ? m.linear('#4a772d') : settings.base,
    n: settings.m.count, w: settings.m.width, jewel, pink, spiny,
    wood: m.linear(jewel ? '#736343' : pink ? '#866950' : spiny ? '#917564' : '#713f2b'),
  };
  const n = jewel ? 1 : pink ? 3 : p.n;
  return range(0, n - 1).flatMap((i) => euphorbia(p, i, n));
}

function carpet(p, i) {
  const a = p.phase + m.TURN * i;
  const k = 1 + i * 28 + idiv(i + 6, 7) * 25;
  const size = 0.29 + 0.711 * b.draw(p, k);
  const tint = b.mix(p.base, p.accent, i % 7 === 0 ? 0.53 : 0.058);
  const path = [m.ZERO, ...range(0, 8).map((j) => m.radial(a + 0.109 * Math.sin(j), (size * (j + 1)) / 9, 0.021 + 0.037 * b.draw(p, k + 1 + 3 * j)))];
  const stems = range(0, 8).flatMap((j) => {
    const tip = path[j + 1];
    return [b.stem(p, path[j], tip, 0.012, 0.008, tint),
      ...[-1, 1].map((sign, s) => {
        const axis = m.unit(m.radial(a + sign * 1.12, 1.0, 0.74 + 0.72 * b.draw(p, k + 2 + 3 * j + s)));
        return b.bead(p, add(tip, mul(axis, 0.072)), p.w * 0.71, 0.068, tint, {
          axis, blade: true, cols: 7, rows: 6, minCols: 3,
          shape: (z) => 1 + 0.3 * z, fine: j % 2 === 0, closeOnly: j === 2 || j === 6,
        });
      })];
  });
  if (i % 7 !== 0) return stems;
  const top = add(path[9], mul(m.UP, 0.113));
  return [...stems, b.stem(p, path[9], top, 0.006, 0.005, tint),
    ...flower.bloom(p, k + 28, top, 0.068, m.linear('#fffde9'), 5, 1, 0.35, { small: true }).parts];
}
export const mat = (p) => range(0, p.m.count - 1).flatMap((i) => carpet({ ...p, base: m.linear('#729631'), w: p.m.width }, i));
