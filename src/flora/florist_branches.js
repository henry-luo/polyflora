// Port of home_flora/florist_branches.ls. Evergreen sprays, cut berry
// branches and leafless winter stems.
import * as tr from '../lambda/scene/transform.js';
import * as forms from './fruit.js';
import * as life from '../botany/reproduction.js';
import * as g from './geometry.js';
import * as p from './petals.js';
import * as b from './florist_bloom.js';
import * as blades from './florist_leaves.js';
import * as ages from './leaf_stages.js';
import { add, sub, mul, div, max, min, sum } from '../lambda/core.js';

function leaf(sp, s, root, a, rank, k, shoot) {
  const palm = sp.id === 'monstera';
  const age = ages.phase(k, rank);
  const scale = ages.scale(s, k, age) * s.leafSize * 0.01 * (shoot ? 0.81 : 1.0);
  const angle = palm ? 0.41 + 0.94 * rank : 0.049 + 0.43 * rank + 0.21 * g.random(k);
  const length = sp.blade * scale * (palm ? 1.03 : sp.outline === 'round' ? 0.071 : sp.id === 'dusty-miller' ? 0.17 : 0.084);
  const end = add(root, g.radial(a, length * Math.cos(angle), length * Math.sin(angle)));
  const radius = palm ? 5.94 : sp.id === 'dusty-miller' ? 1.64 : 1.02;
  const stem = sp.id === 'dusty-miller' ? [0.58, 0.63, 0.51] : sp.outline === 'round' ? [0.48, 0.37, 0.27] : p.GREEN;
  const tilt = palm ? 0.56 * angle : angle;
  return {
    age, pos: end, m: g.pose(end, a, tilt, scale, scale, scale),
    twig: g.pedicel(root, end, g.radial(a, Math.cos(tilt), Math.sin(tilt)), radius, stem, palm ? 16 : 5, palm ? 0.11 : 0.03, true),
  };
}
function capsule(v) {
  const points = [];
  for (let i = 0; i <= 15; i++)
    for (let j = 0; j <= 13; j++) {
      const t = i / 15, a = (-j * g.TAU) / 14;
      const w = i < 12 ? 0.48 + 0.51 * Math.sin(t * 3.1) : i < 14 ? 0.84 : 0.68;
      const h = i < 14 ? t * 1.63 : 1.34 - 0.17 * (i - 14);
      points.push(g.vertex(g.radial(a, w, h), i < 14 ? p.mix(v.base, v.tip, t) : [0.24, 0.23, 0.13]));
    }
  return g.merge([g.grid(15, 14, true, points), b.oval([0, 1.1, 0], 0.72, 0.13, v.base, 8)]);
}
function berry(sp, s, j) {
  const willow = sp.id === 'pussy-willow';
  const hyper = sp.id === 'hypericum';
  const col = p.mix(sp.tip, sp.alt, s.color * 0.0026 * j);
  // Sample a rounded shoulder and recessed style scar, with finer rings near both poles.
  const points = [];
  for (let i = 0; i <= 20; i++)
    for (let z = 0; z <= 23; z++) {
      const t = 0.5 - 0.49999 * Math.cos((Math.PI * i) / 20), a = (-z * g.TAU) / 24;
      const r = 2 * Math.sqrt(t * (1 - t)) * (willow ? 1.09 - 0.23 * t : hyper ? 1.16 - 0.32 * t : 1.02 - 0.06 * t);
      const h = willow ? 3.17 : hyper ? 2.37 : 2.0;
      points.push(g.vertex(g.radial(a, r, t * h - 0.064 * t ** 32.0), mul(p.mix(sp.base, col, min(1.0, t * 1.75)), 0.97 + 0.016 * Math.cos(6 * a))));
    }
  const skin = g.grid(20, 24, true, points);
  if (willow) return g.merge([g.velvet(skin, 1023, 0.29, 0.023), b.blade(p.ZERO, 3.14, 1.77, 1.47, 0.61, 0.27, sp.base, [0.44, 0.28, 0.16])]);
  return g.merge([skin, b.oval([0, hyper ? 2.30 : 1.94, 0], 0.119, 0.065, [0.24, 0.072, 0.038], 7),
    ...[0, 1, 2, 3, 4].map((z) => b.blade(p.ZERO, z * 1.257, hyper ? 1.41 : 0.59, 0.64, 0.087, 0.18,
      hyper ? p.GREEN : [0.24, 0.136, 0.048], hyper ? [0.39, 0.51, 0.17] : [0.42, 0.24, 0.115]))]);
}
// Orient winter nodes in the plane normal to the local twig. Fruit must
// grow away from the bark even on the outside of a sharply leaning shoot.
const unit = (d) => div(d, Math.sqrt(sum(mul(d, d)) + 1e-16));
function winter_node(sp, s, path, q, radius, n) {
  const willow = sp.id === 'pussy-willow';
  const t = unit(sub(path[min(path.length - 1, q.at + 1)], path[q.at - 1]));
  const side = unit([t[1], -t[0], 0.0]);
  const front = [side[1] * t[2], -side[0] * t[2], side[0] * t[1] - side[1] * t[0]];
  const sites = Array.from({ length: n }, (_, i) => {
    const key = q.k + i;
    const a = q.a + (i - (n - 1) * 0.5) * (1.39 + 0.13 * g.random(q.k));
    const out = add(mul(front, Math.cos(a)), mul(side, Math.sin(a)));
    const pitch = willow ? 0.69 : 0.46 - 0.73 * g.random(key + 2);
    const axis = add(mul(out, Math.cos(pitch)), mul(t, Math.sin(pitch)));
    const r = sp.diameter * s.size * 0.005 * (0.84 + 0.2 * g.random(key));
    const idx = radius / r > 0.44 ? 2 : key % 2;
    const x = unit([axis[2], 0.0, -axis[0]]);
    const z = [-x[2] * axis[1], x[2] * axis[0] - x[0] * axis[2], x[0] * axis[1]];
    return { index: idx, pos: add(q.pos, mul(axis, r * 1.92)), m: [...mul(x, r), 0.0, ...mul(axis, r), 0.0, ...mul(z, r), 0.0, ...q.pos, 1.0] };
  });
  return { sites, twigs: [] };
}
// Keep stalk and fruit on a single pivot, including when the solver swings
// a cluster away from a neighbouring twig.
function tissue(sp, s, j) {
  const raw = sp.id === 'seeded-eucalyptus' ? capsule(sp)
    : ['italian-ruscus', 'israeli-ruscus'].includes(sp.id) ? b.oval([0, 0.96, 0], 1.0, 1.02, [0.86, 0.059, 0.031], 12)
    : berry(sp, s, j);
  if (s.bloomStage == null || sp.id === 'pussy-willow') return raw;
  if (s.bloomStage <= 100) {
    const t = s.bloomStage * 0.01;
    const male = s.sex === 'male', hyper = sp.id === 'hypericum';
    const col = hyper ? [1.0, 0.79, 0.084] : [0.98, 0.96, 0.87];
    const n = sp.id === 'seeded-eucalyptus' ? 14 : hyper ? 5 : 6;
    const size = male ? 0.81 : 1.0;
    const petals = [];
    for (let i = 0; i <= n - 1; i++) {
      const a = i * g.TAU / n;
      petals.push(b.blade(p.ZERO, a, size, n === 14 ? 0.1 : 0.72, 1.42 - t * (n === 14 ? 0.58 : 1.29), 0.11, p.GREEN, col));
    }
    const anthers = !male && !hyper ? [] : [0, 1, 2, 3, 4, 5].map((i) => b.oval(g.radial(i * g.TAU / 6, 0.25 * t, 0.39), 0.073, 0.16, [0.91, 0.58, 0.06], 6));
    return g.merge([b.oval([0, 0.21, 0], 0.24, 0.27, male ? [0.95, 0.65, 0.18] : p.GREEN, 8), ...petals, ...anthers]);
  }
  const gain = life.scale(s);
  const colors = [];
  for (let i = 0; i <= Math.trunc(raw.colors.length / 3) - 1; i++)
    colors.push(...life.color(s, [0.33, 0.53, 0.14], raw.colors.slice(3 * i, 3 * i + 3), [0.36, 0.18, 0.08]));
  return { ...raw, positions: mul(raw.positions, gain), colors };
}
function winter_fruit(sp, s, j) {
  const willow = sp.id === 'pussy-willow';
  const reach = willow ? 0.97 + 0.12 * j : 0.89 + 0.21 * j;
  const skin = tissue(sp, s, j);
  return b.mounted(skin, reach, willow ? 0.134 : 0.096, [0.39, 0.224, 0.119]);
}
function fruit(sp, s, root, a, k, n) {
  const hyper = sp.id === 'hypericum', seeded = sp.id === 'seeded-eucalyptus';
  const r = seeded ? 5.3 : sp.diameter * 0.5;
  const base = add(root, g.radial(a, hyper ? 2.0 : 13.0, seeded ? -8.0 : 3.0));
  const sites = Array.from({ length: n }, (_, j) => {
    const angle = a + j * 2.39996, q = j / n;
    const yaw = hyper ? 0.22 + 0.94 * q : 2.63 - 0.74 * q;
    const outward = hyper ? 32 * Math.sqrt(q + 0.08) : 13 * Math.sqrt(q + 0.1);
    const y = hyper ? 41 - 17 * q : -14 + 5 * q;
    const pos = add(base, g.radial(angle, outward, y));
    const scale = r * 0.01 * s.size * (0.75 + 0.33 * g.random(k + j));
    return {
      index: (k + j) % 3, pos, m: p.scaled(pos, angle, -yaw, scale),
      stem: g.pedicel(base, pos, g.radial(angle, Math.sin(yaw), Math.cos(yaw)), hyper ? 0.95 : 0.6, hyper ? [0.39, 0.39, 0.16] : [0.38, 0.47, 0.32], 6, 0.04, true),
    };
  });
  return { sites, twigs: [g.tube([root, base], [1.3, 0.97], 7, [0.33, 0.27, 0.14]), ...sites.map((q) => q.stem)] };
}
function twig(sp, s, root, a, length, rise, n, k, minor) {
  const winter = sp.layout === 'winter', curly = sp.id === 'curly-willow';
  const paired = sp.habit === 'paired';
  const h = minor ? 0.45 : 1.0;
  const bend = curly ? 0.042 : winter ? 0.013 : 0.006;
  const count = curly ? 72 : max(28, n * 2);
  const path = Array.from({ length: count + 1 }, (_, j) => {
    const t = j / count;
    const u = sp.id === 'italian-ruscus' ? t * (1.37 - 0.43 * t * t) : t;
    const wave = 2.3 * Math.sin(t * 5 + k) + Math.sin(t * 13 + k) + 0.49 * Math.sin(26 * t + k);
    return add(add(root, g.radial(a + 0.14 * Math.sin(t * 5), length * (0.61 * t + 0.39 * t * t), rise * u)),
      g.radial(a + 1.3, bend * rise * wave * min(1.0, t * 8), 0));
  });
  const radius = sp.gauge * h;
  const radii = Array.from({ length: count + 1 }, (_, j) => {
    const t = j / count;
    // A twig bearing several fruits still needs wood at its final node.
    return winter && !curly ? radius * (1.0 - 0.61 * t + 0.106 * (1 - t) ** 8.0) + (0.56 - 0.39 * radius) * t ** 5.0
      : radius * (1.0 - 0.61 * t - 0.38 * t ** 9.0 + 0.106 * (1 - t) ** 8.0);
  });
  const wood = g.stalk(path, radii, 9,
    winter ? [0.26, 0.15, 0.095] : sp.id === 'dusty-miller' ? [0.39, 0.46, 0.34] : [0.32, 0.39, 0.21],
    winter ? [0.54, 0.31, 0.16] : sp.id === 'dusty-miller' ? [0.66, 0.71, 0.58] : sp.outline === 'round' ? [0.43, 0.31, 0.21] : p.GREEN);
  const nodes = Array.from({ length: n }, (_, j) => {
    const t = j / (n - 1), u = 0.14 + 0.86 * t;
    const yaw = a + j * (paired ? 1.571 : ['italian-ruscus', 'israeli-ruscus'].includes(sp.id) ? 3.04 : 2.39996) + 0.14 * Math.sin(j + k);
    return { pos: path[Math.trunc(count * u)], at: Math.trunc(count * u), rank: t, a: yaw, k: k + j * 79 };
  });
  const tip = winter && !curly ? [b.oval(path[count], 0.57, 0.69, [0.39, 0.22, 0.13], 7)] : [];
  const scales = curly ? nodes.filter((q) => q.rank < 1.0).map((q) => b.blade(q.pos, q.a, 7.5, 3.1, 1.03, 0.19, [0.33, 0.18, 0.079], [0.58, 0.34, 0.16])) : [];
  const leaves = [];
  if (!winter)
    for (const q of nodes)
      for (const z of paired ? [0, 1] : [0])
        if (s.preparation === 0 || minor || q.rank > 0.27) leaves.push(leaf(sp, s, q.pos, q.a + z * Math.PI, q.rank, q.k + z, minor));
  let fruiting = [];
  if (sp.id === 'italian-ruscus' && s.bloomStage != null && minor) fruiting = [fruit({ ...sp, id: 'hypericum', diameter: 12 }, s, path[count], a, k, 5)];
  else if (sp.id === 'hypericum') fruiting = [fruit(sp, s, path[count], a, k, sp.count)];
  else if (sp.id === 'seeded-eucalyptus' || (winter && !curly))
    nodes.forEach((q, j) => {
      if (q.rank > 0.27 && (sp.id !== 'seeded-eucalyptus' || j % 3 === 0))
        fruiting.push(winter ? winter_node(sp, s, path, q, radii[q.at], sp.id === 'pussy-willow' ? 1 : 2 + (j % 3)) : fruit(sp, s, q.pos, q.a, q.k, 7));
    });
  return {
    path, leaves, fruit: fruiting.flatMap((q) => q.sites),
    stems: [wood, ...tip, ...scales, ...leaves.map((q) => q.twig), ...fruiting.flatMap((q) => q.twigs)],
  };
}
function branch(sp, s, i) {
  const k = s.seed * 113 + i * 19;
  const a = 2.39996 * i;
  const height = s.height * (i === 0 ? 1.0 : 0.69 + 0.34 * g.random(k));
  const reach = s.spread * (i === 0 ? 0.09 : 0.71 + 0.36 * g.random(k + 1));
  const root = g.radial(a, s.preparation === 0 ? 0.13 * s.spread : sp.gauge * 2.3, 0);
  const palm = sp.id === 'monstera' && s.preparation !== 0;
  let axis;
  if (palm) {
    const item = leaf(sp, s, root, a, 0.47 + 0.26 * g.random(k), k, false);
    axis = { leaves: [item], stems: [item.twig], fruit: [], path: [] };
  } else axis = twig(sp, s, root, a, reach, height, s.leaves, k, false);
  const n = ['foliage', 'fruit'].includes(sp.layout) ? 0 : sp.count;
  const out = [axis];
  for (let j = 1; j <= max(1, n); j++) {
    const t = s.preparation === 0 ? 0.17 + (0.65 * j) / (n + 1) : 0.32 + (0.51 * j) / (n + 1);
    if (n > 0)
      out.push(twig(sp, s, axis.path[Math.trunc((axis.path.length - 1) * t)], a + 2.4 * j,
        s.spread * (0.52 + 0.41 * g.random(k + j)), height * (0.61 - 0.39 * t),
        max(3, Math.trunc(s.leaves * (0.74 - 0.42 * t))), k + 83 * j, true));
  }
  return out;
}
// A Ruscus flower sits on a flattened shoot. Carry its pose through
// the same leaf fit so the berry stays on the midrib when the blade turns.
function cladodes(sp, s, groups) {
  const bloom = s.bloomStage <= 100;
  const local = g.pose(blades.midrib(sp, s, 1), 0.0, 0.0, 6, 6, 6);
  if (!bloom && s.sex === 'male') return [];
  return groups.filter((part) => part.kind === ages.NAMES[1]).map((part) => ({
    ...p.group(bloom ? 'flower-cladode' : 'fruit-cladode', tissue(sp, s, 0), part.matrices.map((m) => tr.multiply(m, local))),
    parentHead: part.kind, localPoses: [local],
    role: bloom ? 'flower' : 'fruit', sex: s.sex, maturity: life.progress(s),
  }));
}
function spadix(s, shoots) {
  const path = shoots[0].path;
  const node = path[path.length - 6];
  const pose = g.pose(node, 0.4, -0.64);
  const tip = [0, 112, 0];
  const stalk = g.tube([p.ZERO, tip], [9, 6], 9, p.GREEN);
  const bloom = s.bloomStage <= 100;
  const scale = min(1.0, s.bloomStage * 0.01);
  let body;
  if (bloom) {
    const points = [];
    for (let j = 0; j <= 18; j++) for (let i = 0; i <= 16; i++) {
      const t = j / 18, v = i / 8 - 1;
      const a = v * (2.91 - 1.46 * scale * t), r = 8 + 51 * Math.sin(Math.PI * t) ** 0.68;
      points.push(g.vertex(add(tip, g.radial(a, r, 226 * t)), p.mix(p.GREEN, [0.99, 0.96, 0.79], t ** 0.33)));
    }
    body = g.merge([b.oval(add(tip, [0, 87, 0]), 19, 89, [0.93, 0.84, 0.46], 14), g.grid(18, 16, false, points)]);
  } else body = forms.mesh(life.profile('monstera'), s);
  const raised = { ...body, positions: tr.points(g.pose(tip, 0.0), body.positions) };
  return [{
    ...p.group(bloom ? 'flower-spadix' : 'fruit-monstera', g.merge([stalk, bloom ? body : raised]), [pose]),
    role: bloom ? 'flower' : 'fruit', sex: 'bisexual', maturity: life.progress(s),
  }];
}
const sortBy = (list, key) => list.map((x, i) => [key(x), i, x]).sort((p, q) => p[0] - q[0] || p[1] - q[1]).map((e) => e[2]);
function shrub(sp, s) {
  const shoots = Array.from({ length: s.stems }, (_, i) => branch(sp, s, i)).flat();
  const bloom = s.bloomStage != null && s.bloomStage <= 100;
  const fruits = s.sex === 'male' && !bloom ? [] : shoots.flatMap((q) => q.fruit);
  const leaves = shoots.flatMap((q) => q.leaves);
  const focus = fruits.length > 0 ? sortBy(fruits, (q) => 0 - q.pos[2] - 0.61 * q.pos[1])[0].pos
    : leaves.length > 0 ? sortBy(leaves, (q) => 0 - q.pos[2] - 0.69 * q.pos[1])[0].pos : shoots[0].path[53];
  const groups = [p.single('stem', g.merge(shoots.flatMap((q) => q.stems)))];
  ages.NAMES.forEach((name, i) => {
    const poses = leaves.filter((item) => item.age === i).map((item) => item.m);
    if (poses.length > 0) groups.push({ ...p.group(name, blades.sheet(sp, s, i), poses), roughness: sp.id === 'monstera' ? 0.36 : 0.67 });
  });
  for (let i = 0; i <= 2; i++) {
    const poses = fruits.filter((q) => q.index === i).map((q) => q.m);
    if (poses.length > 0)
      groups.push({
        ...p.group((bloom ? 'flower' : 'fruit') + String(i), sp.layout === 'winter' ? winter_fruit(sp, s, i) : tissue(sp, s, i), poses),
        ...(s.bloomStage == null ? {} : { role: bloom ? 'flower' : 'fruit', sex: s.sex || 'bisexual', maturity: life.progress(s) }),
        roughness: ['hypericum', 'winterberry'].includes(sp.id) ? 0.32 : 0.81,
      });
  }
  const extra = s.bloomStage == null ? [] : sp.id === 'israeli-ruscus' ? cladodes(sp, s, groups)
    : sp.id === 'monstera' && s.preparation === 0 ? spadix(s, shoots) : [];
  return {
    species: sp.latin, settings: s,
    heads: [{ pos: sp.id === 'monstera' && extra.length > 0 ? tr.point(extra[0].matrices[0], [0, 207, 0]) : focus }],
    diameter: sp.layout === 'fruit' || sp.layout === 'winter' ? max(77, sp.diameter) : sp.diameter * (sp.id === 'baby-blue' ? 1.49 : 1.16),
    groups: [...groups, ...extra],
  };
}
export const generate = (sp, s) => (sp.layout === 'frond' ? blades.fern(sp, s) : sp.id === 'ornamental-cabbage' ? blades.cabbage(sp, s) : shrub(sp, s));
