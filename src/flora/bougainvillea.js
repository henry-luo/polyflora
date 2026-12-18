// Port of home_flora/bougainvillea.ls. A trained Bougainvillea glabra with
// twisting leaders, long arching canes and short, densely flowering lateral
// shoots. Coordinates in mm.
import * as batch from './mesh_batch.js';
import * as contact from './contact.js';
import * as g from './geometry.js';
import * as p from './petals.js';
import * as ages from './leaf_stages.js';
import * as flower from './paperflower.js';
import * as bloom from './bloom_stage.js';
import * as transform from '../lambda/scene/transform.js';
import { add, sub, mul, max, min, idiv, raise, error } from '../lambda/core.js';

// Indices are persisted by the editor. Palette 1 uses the original
// magenta in species.json. Each other colour has a base, tip and second flush.
export const PALETTES = [
  { title: 'Mixed', swatch: '#394f45' },
  { title: 'Magenta', swatch: '#e815bd' },
  { title: 'Scarlet', swatch: '#fb1432', base: [0.68, 0.012, 0.094], tip: [1, 0.036, 0.12], alt: [1, 0.165, 0.25] },
  { title: 'Coral', swatch: '#ff6031', base: [0.9, 0.085, 0.042], tip: [1, 0.445, 0.083], alt: [1, 0.308, 0.277] },
  { title: 'Gold', swatch: '#ffbd20', base: [0.96, 0.34, 0.012], tip: [1, 0.839, 0.11], alt: [1, 0.606, 0.062] },
  { title: 'Ivory', swatch: '#fff9e2', base: [0.91, 0.873, 0.582], tip: [1, 1, 0.975], alt: [1, 0.933, 0.801] },
  { title: 'Blush', swatch: '#ffb2cc', base: [0.94, 0.294, 0.487], tip: [1, 0.798, 0.863], alt: [1, 0.946, 0.889] },
  { title: 'Cerise', swatch: '#ff1971', base: [0.82, 0.006, 0.203], tip: [1, 0.061, 0.438], alt: [1, 0.314, 0.583] },
  { title: 'Violet', swatch: '#a02fe2', base: [0.351, 0.015, 0.497], tip: [0.686, 0.144, 0.974], alt: [0.84, 0.201, 0.881] },
];
// A mixed plant represents several grafts. Keep all the flowers and buds
// on a cane together. With only one cane, split the colour by shoot instead.
function colour(s, i, j) {
  const grafts = [2, 1, 6, 7, 3, 5, 4, 8, 7, 6, 1, 2];
  const slot = s.stems === 1 ? idiv(j, 3) : i;
  if (s.palette !== 0) return s.palette;
  if (s.color === 0) return 1;
  return grafts[(slot + 5 * ((s.seed + 9) % 12)) % 12];
}
const BARK = [0.466, 0.394, 0.316];
const TWIG = [0.372, 0.342, 0.149];
function on_path(path, t) {
  const x = t * (path.length - 1);
  const j = min(path.length - 2, Math.trunc(x));
  return p.mix(path[j], path[j + 1], x - j);
}
const span = (n) => Array.from({ length: n + 1 }, (_, i) => i);
// A plant with fewer leaders ends at the highest occupied fork.
const trunk = (s) => span(24).map((i) => {
  const t = (i / 24.0) * (s.stems === 1 ? 0.66 : s.stems === 2 ? 0.86 : 1.0);
  return [s.height * (0.074 * t + 0.014 * Math.sin(9 * t) - 0.038 * Math.sin(3.2 * t)), s.height * 0.48 * t, s.height * 0.032 * Math.sin(t * 5.1)];
});
function fork(s, base, i) {
  const a = [-1.28, 1.47, 3.8][i];
  const startPos = base[i === s.stems - 1 ? 24 : [17, 22, 24][i]];
  const reach = i === 2 ? 0.16 : 0.29;
  const end = g.radial(a, s.spread * reach, s.height * [0.546, 0.574, 0.72][i]);
  const departure = i === s.stems - 1 && s.stems <= 2 ? add(startPos, mul(sub(base[24], base[22]), 3.2))
    : add(startPos, g.radial(a, 0.032 * s.spread, 0.117 * s.height));
  return span(16).map((j) => {
    const t = j / 16.0;
    return add(g.cubic(startPos, departure, sub(end, g.radial(a, 0.139 * s.spread, 0.021 * s.height)), end, t),
      g.radial(a + 1.5, 0.027 * s.spread * Math.sin(6.283 * t) * (s.stems <= 2 ? Math.sin(Math.PI * t) : 1.0), 0.0));
  });
}
function cane(s, forks, i) {
  const k = s.seed * 137 + i * 271;
  const side = i % 3;
  const rank = idiv(i, 3);
  const a = [-1.44, 1.37, 0.12][side] + (side === 2 ? rank * 2.19 : [0.0, 0.77, -0.72, 0.34][rank]) + 0.28 * (g.random(k) - 0.5);
  const terminal = i + 3 >= s.stems;
  const limb = forks[side];
  const root = limb[terminal ? 16 : 7 + 3 * rank];
  const outer = side !== 2;
  const radius = s.spread * (outer ? (side === 0 ? 0.81 : 0.67) + 0.27 * g.random(k + 1) : 0.29 + 0.216 * g.random(k + 1));
  const sag = i === 0 ? 0.173 : i === 1 ? 0.087 : 0.0;
  const h = s.height * ((outer ? 0.67 : 0.78) + 0.128 * g.random(k + 2) - sag);
  const end = g.radial(a, radius, h);
  const handle = terminal ? add(add(root, mul(sub(root, limb[14]), 2.7)), [0.0, 0.064 * s.height, 0.0])
    : add(p.mix(root, end, 0.27), [0.0, s.height * (0.18 + sag), 0.0]);
  const path = span(24).map((j) => {
    const t = j / 24.0, wave = Math.sin(Math.PI * t);
    return add(g.cubic(root, handle, add(p.mix(root, end, 0.86), [0.0, s.height * (0.19 + sag * 0.69), 0.0]), end, t),
      g.radial(a + 1.57, 0.073 * s.spread * wave * wave * Math.sin(7 * t + k), 0.015 * s.height * wave * Math.sin(11 * t + k)));
  });
  return { k, a, path, outer, index: i };
}
function spray(s, cane, j) {
  const k = cane.k + 47 * j;
  const a = cane.a + (j === 7 ? 0.08 : (j % 2 === 0 ? -1.0 : 1.0) * (0.63 + 0.97 * g.random(k + 8)));
  const root = cane.path[3 + 3 * j];
  const falls = cane.outer && (j >= 6 || (j > 1 && g.random(k + 13) < 0.38));
  const r = s.spread * (0.142 + 0.194 * g.random(k + 10));
  const rise = falls ? -0.119 - 0.158 * g.random(k + 45) : 0.02 + 0.17 * g.random(k + 16);
  const end = add(root, g.radial(a, r, rise * s.height));
  const path = span(16).map((i) => {
    const t = i / 16.0;
    return add(g.cubic(root, add(root, g.radial(a, r * 0.44, s.height * 0.083)),
      add(end, g.radial(a, r * (falls ? -0.14 : -0.29), s.height * (falls ? 0.085 : 0.052))), end, t),
    g.radial(a + 1.57, s.spread * 0.026 * Math.sin(6.28 * t), 0.003 * s.height * Math.sin(i * 2.4) * t));
  });
  return { a, k, path, falls, tone: colour(s, cane.index, j), age: g.random(k + 15), turn: g.random(k + 98) * g.TAU };
}
// Short side shoots emerge below the main flowering wood. One bears
// flowers, the other keeps a leafy skirt under the arch.
function lateral(s, cane, j) {
  const k = cane.k + 3943 + j * 179;
  const a = cane.a + (j === 0 ? 1.46 : -1.19) + 0.63 * g.random(k + 7);
  const root = cane.path[j === 0 ? 5 : 15];
  const falls = cane.outer && (j === 1 || g.random(k + 14) < 0.68);
  const reach = s.spread * (0.12 + 0.17 * g.random(k + 5));
  const rise = s.height * (falls ? -0.09 - 0.095 * g.random(k) : 0.16 + 0.084 * g.random(k + 3));
  const end = add(root, g.radial(a, reach, rise));
  const path = span(16).map((i) => {
    const t = i / 16.0;
    return add(g.cubic(root, add(root, g.radial(a, reach * 0.36, 0.047 * s.height)),
      add(end, g.radial(a, -reach * 0.28, falls ? 0.091 * s.height : -0.037 * s.height)), end, t),
    g.radial(a + 1.57, 0.021 * s.spread * Math.sin(t * 7), 0.0));
  });
  return { a, k, path, falls, tone: colour(s, cane.index, 8), age: g.random(k + 15), turn: g.random(k + 98) * g.TAU };
}
function leaf(sp, s, shoot, i) {
  const k = shoot.k + i * 31;
  const t = i / (s.leaves - 1.0);
  const root = on_path(shoot.path, 0.043 + 0.918 * t);
  const stage = t < 0.085 && shoot.age < 0.42 ? 3 : t > 0.83 ? 2 : g.random(k) < 0.51 ? 0 : 1;
  const size = s.leafSize * 0.01 * ages.scale(s, k, stage) * (1.17 - 0.39 * t);
  const a = shoot.turn + i * 2.4 + 0.24 * g.random(k + 3);
  const pitch = 0.42 + 0.61 * g.random(k + 1) + (shoot.falls ? 0.39 : 0.0);
  const d = g.radial(a, Math.cos(pitch), Math.sin(pitch));
  const end = add(root, mul(d, 0.173 * sp.blade * size));
  const radius = 0.83 * size;
  const angle = 1.04 - pitch + 0.21 * t;
  const tip = g.radial(a, radius * Math.cos(angle), radius * Math.sin(angle));
  return {
    stage, m: g.pose(end, a, angle, size, size, size),
    path: g.stalk([root, add(p.mix(root, end, 0.57), [0.0, 1.1, 0.0]), sub(end, tip), end, add(end, mul(tip, 0.55)), add(end, mul(tip, 0.82))],
      [radius, radius * 0.84, radius * 0.72, radius * 0.63, radius * 0.49, radius * 0.02], 6, TWIG, [0.16, 0.30, 0.095], sp.batch === true),
  };
}
// The youngest growth forms a loose terminal panicle. Each short spur
// forks out of a shoot node and bears a close bunch of bract triads.
function spur(shoot, i, defer) {
  const k = shoot.k + 79 * i;
  const root = shoot.path[6 + 2 * i];
  const a = shoot.turn + i * 2.39996;
  const tip = i === 5 ? 0.42 : 1.0;
  const reach = (29 + 47 * g.random(k + 36)) * tip;
  const rise = shoot.falls ? -0.66 : 0.76;
  const end = add(root, g.radial(a, reach, rise * (18 + 37 * g.random(k + 41))));
  const bend = g.radial(a + 1.57, 4.2, 6.7);
  const path = span(4).map((j) => {
    const t = j / 4.0;
    return add(p.mix(root, end, t), mul(bend, 4 * t * (1 - t)));
  });
  return {
    a, k, tone: shoot.tone, age: shoot.age, t: i / 5.0, falls: shoot.falls, path,
    stalk: g.stalk(path, [1.56, 1.44, 1.29, 1.07, 0.82], 5, TWIG, [0.461, 0.267, 0.19], defer),
  };
}
function site_phase(s, k, t, u, shootAge) {
  const age = 0.39 * t + 0.16 * u + 0.31 * shootAge + 0.28 * g.random(k + 5) + 0.25 * (0.91 - s.opening * 0.01);
  return age > 0.928 ? 'bud' : age > 0.785 ? 'half' : age < 0.166 ? 'fading'
    : shootAge + 0.53 * g.random(k + 7) > 0.79 ? 'alternate' : 'open';
}
function site(sp, s, spur, i) {
  const k = spur.k + 23 * i;
  const u = (i + 1.0) / sp.count;
  const a = spur.a + i * 2.39996 + 0.39 * g.random(k + 2);
  const root = on_path(spur.path, 0.34 + 0.66 * u);
  const pitch = 0.42 + 1.24 * g.random(k + 4) + (spur.falls ? 0.46 : 0.0);
  const axis = g.radial(a, Math.sin(pitch), Math.cos(pitch));
  const span = 14 + 16 * g.random(k + 32);
  const tangent = sub(spur.path[4], spur.path[3]);
  const continuation = i === sp.count - 1 ? mul(tangent, 0.69) : g.radial(spur.a, 8 * u, 0.0);
  const end = add(add(root, mul(axis, span)), continuation);
  const phase = site_phase(s, k, spur.t, u, spur.age);
  const size = sp.diameter * s.size * 0.0001 * (0.79 + 0.36 * g.random(k + 9)) * (phase === 'bud' ? 0.56 : phase === 'half' ? 0.83 : 1.0);
  const pose = transform.multiply(p.scaled(end, a, -pitch, size), g.pose(p.ZERO, g.TAU * g.random(k + 6)));
  // Continue the twig tangent into its last flower, including the collar
  // just inside the three bract bases. Side stalks branch off along the twig.
  const handle = add(root, mul(continuation, 0.69));
  return {
    pos: end, tone: spur.tone, phase, m: pose, axis, root, handle,
    span, terminal: i === sp.count - 1, r: size * (phase === 'bud' ? 13 : 35),
  };
}
function attach(q, end, defer) {
  const axis = q.axis, root = q.root, span = q.span, handle = q.handle;
  const stalk = q.terminal
    ? g.stalk([...[0, 1, 2, 3, 4, 5].map((j) => g.cubic(root, handle, sub(end, mul(axis, 0.36 * span)), end, j / 5.0)), add(end, mul(axis, 0.71))],
      [0.94, 0.85, 0.68, 0.64, 0.73, 0.96, 1.01], 5, TWIG, mul(TWIG, 1.09), defer)
    : g.pedicel(root, end, axis, 0.86, TWIG, 3, 0.12, false, defer);
  return { ...q, pos: end, m: contact.moved(q.m, end), path: stalk };
}
// Keep the sweep frame at each node while sculpting shallow, spiralling
// flutes and darker fissures into the mature wood.
function bark(path, radii, n, key) {
  const mesh = g.stalk(path, radii, n, mul(BARK, 0.88), mul(BARK, 1.23));
  const positions = [], colors = [];
  path.forEach((pt, i) => {
    for (let j = 0; j <= n; j++) {
      const a = (g.TAU * (j % n)) / n + 0.057 * i + 0.076 * Math.sin(i * 0.63 + key);
      const ridge = Math.sin(a * 5 + key) + 0.58 * Math.cos(9 * a + 0.27 * i) + 0.35 * Math.sin(2.8 * i + 17 * a);
      const h = radii[i] * (0.063 * ridge + 0.053 * Math.sin(2 * a));
      const idx = 3 * (i * (n + 1) + j);
      for (let d = 0; d <= 2; d++) positions.push(mesh.positions[idx + d] + h * mesh.normals[idx + d]);
      for (let d = 0; d <= 2; d++) colors.push(mesh.colors[idx + d] * (0.96 + 0.157 * ridge));
    }
  });
  return { ...mesh, positions, colors };
}
function wood(sp, s, base, forks, canes, shoots) {
  const r = sp.gauge * (s.height / sp.height) ** 0.56;
  const end = s.stems === 1 ? 24 : 17;
  // A smaller leader winds along the trunk and merges into the first fork.
  const coil = span(end).map((i) => {
    const t = i / end;
    return add(base[i], g.radial(2.6 - 5.9 * t, r * (4.8 - 1.9 * t) * (1 - t ** 7.0), 0.0));
  });
  return [
    bark(base, span(24).map((i) => {
      const t = i / 24.0;
      return r * (4.3 - 1.72 * t + 2.11 * (1 - t) ** 9.0 + 0.22 * Math.sin(i * 0.91));
    }), 40, s.seed),
    bark(coil, span(end).map((i) => r * (2.04 - (0.79 * i) / end)), 24, s.seed + 1),
    ...forks.map((limb, j) => bark(limb, span(16).map((i) => r * (2.38 - 0.082 * i)), 24, s.seed + j + 2)),
    ...canes.map((c) => g.stalk(c.path, span(24).map((i) => r * (1.23 - 0.041 * i)), 9, BARK, TWIG)),
    ...shoots.map((shoot) => g.stalk(shoot.path, span(16).map((i) => r * (0.39 - 0.019 * i)), 6, TWIG, [0.439, 0.32, 0.164])),
  ];
}
function leaders(s) {
  const base = trunk(s);
  const forks = span(min(2, s.stems - 1)).map((i) => fork(s, base, i));
  const canes = span(s.stems - 1).map((i) => cane(s, forks, i));
  const flowering = [...canes.flatMap((c) => span(7).map((j) => spray(s, c, j))), ...canes.map((c) => lateral(s, c, 0))];
  return { base, forks, canes, flowering };
}
// Recover the ordered membership of each bract draw, including on archived
// vines where two different canes shared the same original pigment. Only
// replay the seed and opening order. No mesh generation or fitting here.
export function bract_order(sp, s) {
  const plan = leaders(s);
  const shoots = plan.flowering;
  const sites = shoots.flatMap((q, j) => span(5).flatMap((t) => span(sp.count - 1).map((i) =>
    ({ shoot: j, phase: site_phase(s, q.k + 79 * t + 23 * i, t / 5.0, (i + 1.0) / sp.count, q.age) }))));
  const draws = {};
  for (const site of bloom.sites(s, sites)) {
    const j = site.shoot, tone = shoots[j].tone;
    const suffix = s.palette !== 0 || tone === 1 ? '' : '-' + PALETTES[tone].title;
    const kind = (site.phase === 'bud' ? 'bud' : site.phase === 'open' ? 'flower-bract' : 'flower-bract-' + site.phase) + suffix;
    (draws[kind] ??= []).push(j);
  }
  return { canes: plan.canes.map((c) => ({ pos: c.path[24] })),
    shoots: shoots.map((q, i) => ({ pos: q.path[16], age: 1.0 - q.age, cane: i < 8 * s.stems ? idiv(i, 8) : i - 8 * s.stems })),
    draws };
}
function branches(sp, s) {
  const plan = leaders(s);
  const base = plan.base, forks = plan.forks, canes = plan.canes, flowering = plan.flowering;
  const shoots = [...flowering, ...canes.map((c) => lateral(s, c, 1))];
  const leaves = shoots.flatMap((shoot) => span(s.leaves - 1).map((i) => leaf(sp, s, shoot, i)));
  const spurs = flowering.flatMap((shoot) => span(5).map((j) => spur(shoot, j, sp.batch === true)));
  const raw = spurs.flatMap((twig) => span(sp.count - 1).map((i) => site(sp, s, twig, i)));
  return { wood: wood(sp, s, base, forks, canes, shoots), spurs, leaves, raw };
}
export function build(sp, s) {
  const plan = branches(sp, s);
  const raw = plan.raw;
  // A second, tighter pass catches neighbours brought together by the first.
  const broad = contact.sites(raw);
  const offsets = contact.sites(raw.map((q, i) => ({ pos: broad[i], r: q.r * 0.34 })));
  return finish(sp, s, plan, offsets);
}
export function live(sp, s) {
  const plan = branches(sp, s);
  const offsets = batch.query([batch.SITES, plan.raw.length, plan.raw.map((q) => [q.pos, q.r])]);
  if (offsets.length !== plan.raw.length) raise(error('Incomplete flower query'));
  return finish(sp, s, plan, offsets);
}
function finish(sp, s, plan, offsets) {
  const raw = plan.raw, leaves = plan.leaves, spurs = plan.spurs;
  const sites = raw.map((q, i) => attach(q, offsets[i], sp.batch === true));
  const support = g.stems(plan.wood, [...spurs.map((twig) => twig.stalk), ...leaves.map((q) => q.path), ...sites.map((q) => q.path)]);
  const opened = sites.filter((q) => q.phase === 'open');
  const blooms = opened.length > 0 ? opened : sites;
  const scores = blooms.map((q) => q.pos[2] + 0.83 * q.pos[1] + 136 * q.axis[2] + 97 * q.axis[1]);
  const front = max(scores);
  const focus = blooms[scores.findIndex((v) => v === front)];
  return {
    species: sp.latin, settings: s, diameter: sp.diameter * s.size * 0.01, heads: [{ pos: focus.pos }],
    groups: [p.single('stem', support), ...flower.foliage(sp, s, leaves), ...flower.clusters(sp, s, sites, PALETTES)],
  };
}
