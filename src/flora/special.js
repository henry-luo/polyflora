// Port of flora/special.ls. Bilateral flowers, bulbous plants and
// fused corollas.
import * as bloom from './bloom_stage.js';
import * as contact from './contact.js';
import * as g from './geometry.js';
import * as p from './petals.js';
import * as t from '../lambda/scene/transform.js';
import { add, mul, div, max, sum, idiv } from '../lambda/core.js';

const unit = (axis) => div(axis, Math.sqrt(sum(mul(axis, axis))));

function iris(sp, k, lift) {
  const stripe = [0.93, 0.69, 0.13];
  const falls = p.ring('flower-falls', {
    old: sp.old, base: [0.99, 0.88, 0.77], tip: sp.base, point: 0.43, flare: 1.12,
    curl: -0.87, fold: 0.17, frill: 0.053, mark: 'iris',
  }, [[3, 3, 2, 42, 35, 0.36 + lift * 1.11]], k);
  const upright = p.ring('flower-standards', {
    old: sp.old, base: sp.base, tip: sp.tip, phase: 1.047, point: 0.44, flare: 0.72,
    curl: 0.33, fold: 0.21, frill: 0.061,
  }, [[3, 2, 2, 44, 36, 0.77 + lift * 0.53]], k + 1);
  // Follow the centreline of the actual rippled falls as they lift or wilt.
  const surface = sp.wilt > 0 ? bloom.dry(falls, sp.wilt).mesh : falls.mesh;
  const poses = [];
  for (const m of falls.matrices)
    for (let j = 0; j <= 24; j++) {
      const local = p.midrib(surface, 5 + idiv(j, 4), (j % 4) * 0.25);
      poses.push(g.pose(t.point(m, local), 0.0, 0.0, 0.94, 2.2, 0.94));
    }
  const beard = p.group('beard', p.ball(stripe, 6), poses);
  return [falls, upright, beard, p.ring('flower-style', { old: sp.old, base: p.CREAM, tip: sp.tip, fold: 0.16 }, [[3, 2, 4, 25, 14, 0.49]], k)];
}
function pansy(sp, k, lift) {
  const dark = [0.18, 0.037, 0.32];
  const blotch = { old: sp.old, point: 0.32, flare: 0.79, fold: 0.15, frill: 0.023, mark: 'blotch', base: dark, tip: sp.tip };
  const upperPetal = p.blade({ ...blotch, base: [0.12, 0.025, 0.18], tip: [0.48, 0.2, 0.74], mark: 'eye' });
  return [p.group('flower-upper', upperPetal, [-0.58, 0.58].map((a) => g.pose(p.ZERO, a + Math.PI, 0.04 + lift, 52.0, 48.0, 48.0))),
    p.group('flower-side', p.blade(blotch), [-1.44, 1.44].map((a) => g.pose(p.ZERO, a, 0.19 + lift, 47.0, 44.0, 44.0))),
    p.ring('flower-lip', { ...blotch, tip: p.mix(sp.tip, p.CREAM, 0.37), notch: 0.036 }, [[1, 1, 1, 41, 57, 0.26 + lift]], k),
    p.bead('eye', p.GOLD, 5.0, 5.0, 3.0)];
}
function trumpet(sp, opening, u, a) {
  const lobes = Math.cos(a * 5.0), rim = u ** 6.0;
  const radius = 3.6 + u * 6.0 + u ** 3.0 * (36.0 + 4.8 * lobes) * opening;
  const h = 37.0 * (1.0 - (1.0 - u) ** 2.5) + rim * (3.0 * Math.sin(12 * a) + 1.8 * lobes);
  const wilt = sp.old ? rim * (0.8 + 0.19 * Math.sin(8 * a)) : 0.0;
  const twist = sp.wilt * u * u;
  const fold = twist * (0.28 + 0.23 * Math.sin(5 * a + 6 * u) + 0.12 * Math.sin(10 * a - 4 * u));
  const pigment = p.mix(p.mix(sp.base, sp.tip, u ** 2.0), [0.49, 0.27, 0.18], 0.54 * wilt);
  const stripe = (0.5 + 0.5 * lobes) ** 8.0;
  return g.vertex(g.radial(-a - 1.08 * twist, radius * (1.0 - 0.23 * wilt - fold), h - 19.0 * wilt + twist * (9 + 8 * lobes)), mul(pigment, 0.92 + 0.053 * Math.cos(30 * a) - 0.32 * stripe));
}
// Form two interleaved whorls around the pale tube. The margins overlap in
// angle but the inner tepals follow a smaller radius throughout.
function early_crocus(sp, outer) {
  const opening = sp.opening;
  const tint = outer ? p.mix(sp.tip, sp.base, 0.2) : sp.tip;
  const points = [];
  for (let i = 0; i <= 25; i++)
    for (let j = 0; j <= 16; j++) {
      const u = i / 25.0, v = j / 8.0 - 1.0, d = Math.abs(v);
      const span = 0.54 + 0.22 * Math.sin(Math.PI * u) - 0.17 * u;
      const a = v * span + 0.046 * u * u;
      const flare = (outer ? 6.0 : 1.0) + opening * (outer ? 38 : 32);
      const r = 2.0 + flare * u + Math.sin(Math.PI * u) * (outer ? 9 : 6);
      const y = (91 - 18 * opening) * u - 17 * u ** 4.0 * d * d + (outer ? 0 : 1.6);
      const rib = Math.cos(14 * v + 0.49 * u);
      const c = p.mix(sp.base, tint, 1.0 - (1.0 - u) ** 2.0);
      points.push(g.vertex(g.radial(a, r * (1.0 + 0.008 * rib), y), mul(c, 0.946 + 0.048 * rib)));
    }
  const blade = g.grid(25, 16, false, points);
  return p.group(outer ? 'flower-outer' : 'flower-inner', blade, [0, 1, 2].map((j) =>
    g.pose(p.ZERO, (g.TAU * j) / 3 + (outer ? 0.0 : Math.PI / 3), 0.0, 1.0, 0.97 + 0.08 * g.random(sp.key + j), 1.0)));
}
function crocus(sp, k, lift) {
  const early = sp.form === 'crocus';
  const shell = early ? [early_crocus(sp, true), early_crocus(sp, false)]
    : [p.ring('flower', { old: sp.old, base: sp.base, tip: sp.tip, point: 0.65, fold: 0.146, curl: 0.21, twist: 0.025 },
      [[3, 2, 0, 89, 43, 1.00 + lift * 0.43], [3, 1, 2, 82, 41, 1.17 + lift * 0.32]], k)];
  const styles = early ? [g.tube([p.ZERO, [0, 29, 0], [0, 46, 0]], [1.5, 1.2, 1.6], 8, p.GOLD),
    ...[0, 1, 2].map((i) => {
      const a = (i * g.TAU) / 3;
      return g.tube([[0, 45, 0], g.radial(a, 4, 57), g.radial(a, 10, 64), g.radial(a, 12, 65), g.radial(a, 13, 65)],
        [1.15, 1.34, 2.35, 1.81, 0.3], 9, [1.0, 0.47, 0.03]);
    })]
    : [0, 1, 2].map((i) => {
      const a = (i * g.TAU) / 3.0;
      return g.tube([p.ZERO, [0.0, 46.0, 0.0], g.radial(a, 9.0, 67.0)], [1.1, 1.36, 2.0], 7, [1.0, 0.36, 0.021]);
    });
  const filaments = early ? [
    p.bead('receptacle', sp.base, 3.3, 5, 2),
    p.single('filament', g.merge([0, 1, 2].map((i) => {
      const a = (i * g.TAU) / 3.0 + 0.8;
      return g.tube([g.radial(a, 2, 2), g.radial(a, 6, 21), g.radial(a, 8, 37)], [1.3, 1.0, 0.75], 7, p.GOLD);
    })))] : [];
  return [...shell, ...filaments, p.single('stigmas', g.merge(styles)),
    p.group('anther', p.ball(p.GOLD), [0, 1, 2].map((i) => {
      const a = (i * g.TAU) / 3.0 + 0.8;
      return g.pose(g.radial(a, 10.0, 46.0), a, -0.21, 2.3, 14.0, 2.3);
    }))];
}
export function simple(sp, k, opening) {
  const lift = (1.0 - opening) * 0.8;
  if (sp.id === 'iris') return iris(sp, k, lift);
  if (sp.id === 'pansy') return pansy(sp, k, lift);
  if (sp.id === 'crocus') return crocus(sp, k, lift);
  const points = [];
  for (let i = 0; i <= 24; i++) for (let j = 0; j <= 79; j++) points.push(trumpet(sp, opening, i / 24.0, (j * g.TAU) / 80.0));
  return [p.sepals(k), p.single('flower', g.grid(24, 80, true, points)), ...p.stamens(5, 3.2, 13.0, 0.0, p.CREAM, k)];
}

// Each cymose head has its own ripeness. Some florets lag behind the rest.
function floret(sp, opening) {
  const petals = [0, 1, 2, 3].map((j) => {
    const a = j * Math.PI * 0.5;
    const m = g.pose(p.ZERO, a, 0.12 + 1.21 * (1.0 - opening) + 0.09 * Math.sin(j * 7.0 + sp.key));
    const points = [];
    for (let i = 0; i <= 8; i++)
      for (let c = 0; c <= 8; c++) {
        const u = i / 8.0, v = c / 4.0 - 1.0;
        const arc = max(0.0, Math.sin(Math.PI * u)), x = (0.01 + 0.40 * arc ** 0.53) * v;
        const dry = sp.old ? u * u * (0.34 + 0.14 * Math.sin(j + v * 5)) : 0.0;
        points.push(g.vertex(t.point(m, [x, 0.12 * v * v * arc + 0.038 * Math.sin(v * 7.0 + sp.key + j) * u - dry, u * 0.82]),
          mul(p.mix(p.mix(sp.base, sp.tip, Math.sqrt(u)), [0.54, 0.33, 0.12], dry), 0.93 + 0.05 * Math.cos(v * 11.0))));
      }
    return g.grid(8, 8, false, points);
  });
  return g.merge(petals);
}
export function hydrangea(sp) {
  const k = sp.key;
  const young = sp.stage === 'bud';
  const radius = young ? 25.0 : sp.stage === 'half' ? 35.0 : 42.0;
  const raw = [];
  for (let i = 0; i <= 136; i++) {
    const a = i * 2.39996, cosine = 1.0 - (1.39 * (i + 0.45)) / 137.0;
    const angle = Math.acos(cosine), r = radius + 2.8 * g.random(k + i);
    const pos = g.radial(a, r * Math.sin(angle), r * cosine + 13.0);
    const m = p.scaled(pos, a, -angle, 8.1 + 2.4 * g.random(k + 2 * i));
    const closed = young || (sp.stage !== 'withered' && g.random(k + 71 * i) < 0.46 * (1.0 - sp.opening));
    raw.push({ pos, closed, r: closed ? 3.6 : 7.4, m: t.multiply(m, g.pose(p.ZERO, k + i * 0.76)) });
  }
  const offsets = contact.sites(raw);
  const sites = raw.map((q, i) => ({ ...q, pos: offsets[i], m: contact.moved(q.m, offsets[i]) }));
  const sprigs = sites.map((item) => {
    const m = item.m;
    return g.pedicel(p.ZERO, item.pos, unit([m[4], m[5], m[6]]), 0.44, p.GREEN, 3, 0.093);
  });
  const buds = sites.filter((item) => item.closed).map((item) => item.m);
  const blooms = sites.filter((item) => !item.closed).map((item) => item.m);
  return [p.single('sprigs', g.merge(sprigs)),
    ...(blooms.length > 0 ? [p.group('flower', floret(sp, sp.opening), blooms),
      p.group('eye', p.ball([0.86, 0.87, 0.49], 6), sites.filter((item) => !item.closed).map((item) => p.scaled(item.pos, 0.0, 0.0, 1.04)))] : []),
    ...(buds.length > 0 ? p.place([p.bead('bud-floret', [0.71, 0.84, 0.31], 0.38, 0.45, 0.32)], buds) : [])];
}
export function narcissus(sp) {
  const k = sp.key;
  const sites = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = (i * g.TAU) / 6.0 + 0.05, h = i === 5 ? 36.0 : 12.0 + 11.0 * g.random(k + i);
    const closed = sp.stage === 'bud' || (i === 5 && sp.stage !== 'withered') || (sp.stage === 'half' && i % 2 === 1);
    const pos = g.radial(a, i === 5 ? 8.0 : closed ? 14.0 : 27.0, h);
    const tilt = closed ? -0.37 : sp.old ? -1.68 : -1.3;
    return { pos, closed, m: p.scaled(pos, a, tilt + 0.33 * g.random(k + i), 0.86 + 0.21 * g.random(k + 37 + i)) };
  });
  const pedicels = sites.map((s) => g.pedicel(p.ZERO, s.pos, unit([s.m[4], s.m[5], s.m[6]]), 1.02, [0.58, 0.64, 0.22], 8, 0.23));
  const cupPoints = [];
  for (let i = 0; i <= 9; i++)
    for (let j = 0; j <= 35; j++) {
      const u = i / 9.0, a = (j * g.TAU) / 36.0;
      cupPoints.push(g.vertex(g.radial(-a, 3.1 + 1.5 * u + 1.1 * u ** 5.0 + 0.32 * Math.cos(12 * a) * u, 6.7 * u + u ** 4.0 * 0.55 * Math.sin(9 * a)),
        p.mix([0.99, 0.40, 0.018], sp.old ? [0.88, 0.61, 0.13] : [1.0, 0.84, 0.05], u)));
    }
  const cup = g.grid(9, 36, true, cupPoints);
  const star = [p.ring('flower', { old: sp.old, base: [0.99, 0.88, 0.35], tip: sp.tip, offset: 1.0472, point: 0.59, curl: -0.16 },
    [[3, 1, 0, 16, 10, 0.17 + (1.0 - sp.opening)], [3, 1, 0, 15, 10, 0.3 + (1.0 - sp.opening)]], k),
  p.single('trumpet', cup), p.bead('anther', p.GOLD, 2.0, 2.3, 2.5)];
  const blooms = sites.filter((s) => !s.closed).map((s) => s.m);
  return [p.single('pedicels', g.merge(pedicels)),
    ...(sp.stage === 'withered' ? [] : p.place([p.bead('bud-floret', [0.93, 0.91, 0.56], 3.6, 9.0, 8.5)], sites.filter((s) => s.closed).map((s) => s.m))),
    ...(blooms.length > 0 ? p.place(star, blooms) : [])];
}
