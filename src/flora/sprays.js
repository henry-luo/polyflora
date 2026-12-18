// Port of home_flora/sprays.ls. Flowers borne along an axis. Each site
// carries its own short pedicel.
import * as contact from './contact.js';
import * as fruit from './fruit.js';
import * as g from './geometry.js';
import * as bloom from './bloom_stage.js';
import * as p from './petals.js';
import * as f from './foliage.js';
import * as stages from './stages.js';
import * as c from './corollas.js';
import * as buds from './buds.js';
import * as clusters from './clusters.js';
import { add, sub, mul, pow, sum, idiv, raise, error } from '../lambda/core.js';

function orchid(v) {
  const lift = 1.23 * (1 - v.opening);
  const petal = { base: v.base, tip: v.tip, old: v.old, point: 0.4, fold: 0.15, frill: 0.024 };
  const lip = { ...petal, base: [0.98, 0.64, 0.14], tip: [0.76, 0.044, 0.34], fold: 0.36, frill: 0.059 };
  return [p.ring('flower-back', { ...petal, point: 0.58, phase: Math.PI, flare: 0.21 }, [[3, 1, 0, 44, 24, 0.09 + lift]], v.key),
    p.group('flower-wings', p.blade({ ...petal, flare: 0.78, curl: 0.11 }, v.key),
      [-1, 1].map((side) => g.pose(p.ZERO, side * 1.88, 0.22 + lift, 48, 48, 48))),
    p.ring('flower-lip', { ...lip, curl: -0.57 }, [[1, 1, 4, 22, 26, 1.07 + lift * 0.4]], v.key),
    p.group('flower-cheeks', p.blade(lip), [-1, 1].map((side) => g.pose([0.0, 5.0, 4.0], side * 1.25, 0.95, 14, 16, 16))),
    p.bead('column', p.CREAM, 4.3, 9, 8), p.bead('pollen', p.GOLD, 2.3, 2, 17)];
}
function whorled(v) {
  const cherry = v.id === 'cherry';
  const female = v.variation.sex === 'female';
  const lift = 1.25 * (1 - v.opening);
  const profile = {
    mark: 'cleft', old: v.old, base: v.base, tip: v.tip, point: 0.41, flare: 0.91, fold: 0.1, frill: 0.029,
    notch: cherry ? 0.051 : 0.23,
  };
  const flower = [p.ring('flower', profile, [[5, 2, 0, 48, cherry ? 43 : 31, 0.18 + lift]], v.key),
    ...(female ? [p.group('styles', p.ball(p.CREAM, 6), [0, 1, 2, 3, 4].map((i) => {
      const a = i * g.TAU / 5;
      return g.pose(g.radial(a, 4.3, 11), a, -0.24, 1.1, 13, 1.1);
    }))] : p.stamens(cherry ? 23 : 10, cherry ? 18 : 9, 19, 0, p.GOLD, v.key)),
    ...(v.variation.sex === 'male' ? [] : [p.bead('pistil', [0.74, 0.83, 0.36], 2, 11, 9)])];
  if (cherry) return [p.sepals(v.key), ...flower];
  const points = [];
  for (let i = 0; i <= 11; i++)
    for (let j = 0; j <= 59; j++) {
      const u = i / 11.0, a = (g.TAU * j) / 60.0, rib = Math.cos((female ? 20 : 10) * a);
      points.push(g.vertex(g.radial(-a, 4 + (female ? 13 : 8) * Math.sin(u * 2.52) + 0.61 * rib, 39 * u), mul([0.59, 0.67, 0.26], 0.85 + 0.14 * rib)));
    }
  return [p.single('calyx', g.grid(11, 60, true, points)), ...p.place(flower, [g.pose([0.0, 39.0, 0.0], 0.0)])];
}
function bell(v, u, a) {
  const lavender = v.id === 'lavender';
  const rim = u ** 5.0;
  const wave = lavender ? Math.cos(5 * a) : Math.cos(6 * a);
  const wilt = v.old ? rim * (0.62 + 0.21 * Math.cos(13 * a)) : 0.0;
  const r = u === 0 ? 1.3 : lavender ? 6 + 6 * Math.sin(2.8 * u) + rim * v.opening * (16 + 5 * wave)
    : 8 + 13 * Math.sin(2.77 * u) + rim * v.opening * (19 + 4 * wave);
  const h = lavender ? 72 * u + rim * (6 * wave + 8 * Math.cos(a)) : 98 * u + rim * (7 * wave - 17 * v.opening);
  const col = lavender && u < 0.56 ? p.mix(v.base, p.GREEN, 0.25) : p.mix(v.base, v.tip, u * u);
  return g.vertex(g.radial(-a, r * (1.0 - wilt), h), mul(p.mix(col, [0.62, 0.35, 0.16], wilt), 0.92 + 0.073 * wave));
}
function blossom(v) {
  const spike = ['lavender', 'bluebell'].includes(v.id);
  const bud = v.stage === 'bud';
  if (v.id === 'lily-raceme') return c.build(v);
  if (v.id === 'astilbe') return bud ? [p.bead('bud', v.base, 0.37, 0.56, 0.47)] : [p.single('flower', clusters.star(v, 5))];
  if (bud) return buds.build(v);
  if (v.id === 'orchid') return orchid(v);
  if (spike) {
    const points = [];
    for (let i = 0; i <= 20; i++) for (let j = 0; j <= 35; j++) points.push(bell(v, i / 20.0, (g.TAU * j) / 36.0));
    return [p.single('bell', g.grid(20, 36, true, points)),
      p.bead('throat', v.base, 9, 6, 24),
      p.group('filament', p.ball(p.mix(v.tip, p.CREAM, 0.55), 6), [0, 1, 2, 3].map((i) => {
        const a = i * Math.PI * 0.5;
        return g.pose(g.radial(a, 4, 42), a, -0.086, 1.06, 20, 1.06);
      })),
      p.group('anther', p.ball(p.CREAM, 6), [0, 1, 2, 3].map((i) => p.scaled(g.radial(i * Math.PI * 0.5, 5.7, 62), 0.0, 0.0, 1.9)))];
  }
  return whorled(v);
}

function age(ax, t, k) {
  const progress = t + 0.13 * (g.random(ax.k + 82) - 0.5) + 0.054 * (g.random(k + 9) - 0.5);
  if (progress > 0.79) return 'bud';
  if (progress > 0.59) return 'half';
  if (progress < 0.12) return 'fading';
  return g.random(ax.k + 5) < 0.41 ? 'alternate' : 'open';
}
const site = (root, pos, a, pitch, size, phase, r) => ({
  pos, phase, m: p.scaled(pos, a, -pitch, size),
  root, yaw: a, size, dir: g.radial(a, Math.sin(pitch), Math.cos(pitch)), pitch, gauge: r,
  r: r < 0.4 ? size * 0.47 : size * (phase === 'bud' ? 14 : phase === 'half' ? 28 : 40),
});
function row(sp, s, ax, i) {
  const lav = sp.id === 'lavender', blue = sp.id === 'bluebell', orchid = sp.id === 'orchid';
  const n = lav ? 54 : blue ? 14 : orchid ? 8 : 7;
  const t = i / (n - 1.0), k = ax.k + i * 17;
  const phase = age(ax, t, k);
  const turn = i % 2 === 0 ? 1.0 : -1.0;
  const a = lav ? (g.TAU * (i % 6)) / 6 + 1.44 * idiv(i, 6)
    : blue ? ax.a + 1.1 * Math.sin(i * 2.4)
    : orchid ? ax.a + turn * 1.39 : i * 2.4 + 1.53 + 0.47 * ax.a;
  const lily = sp.id === 'lily-raceme';
  const terminal = lily && i === n - 1;
  const at = lav ? 0.76 + idiv(i, 6) * 0.029 : blue ? 0.63 + 0.37 * t : lily ? 0.61 + 0.39 * t : 0.55 + 0.45 * t;
  const root = f.at(ax, at);
  const reach = lav ? 2.3 : blue ? 18.0 - 9.0 * t : orchid ? 39 - 17 * t : (terminal ? 8 : 119 - 57 * t) * (0.89 + 0.18 * g.random(k + 4));
  const pos = orchid ? add(root, [6.0 * turn, turn * 22.0 + 12.0, reach + 12.0])
    : add(root, g.radial(a, reach, lav ? 1 : blue ? -5 : terminal ? 64 : reach * (0.49 + 0.58 * t)));
  const yaw = orchid ? 0.19 + 0.39 * turn : a;
  const tilt = blue ? 2.72 - 1.71 * t ** 5.0 : lav ? 1.15 - 0.68 * t ** 4.0
    : orchid ? 1.33 : terminal ? 0.16 : 1.12 - 0.61 * t + 0.14 * g.random(k + 14);
  const size = sp.diameter * s.size * 0.0001 * (lav ? 0.52 : orchid ? 0.92 : 1.0) * (1.04 - 0.25 * t) * (0.96 + 0.15 * g.random(k));
  const length = (0.82 - 0.37 * t) * sp.blade * s.leafSize * 0.01;
  const stalk = site(root, pos, yaw, tilt + (phase === 'fading' ? 0.24 : 0.0), size * (terminal ? 0.69 : 1.0), phase,
    lav ? 0.65 : blue ? 0.83 : lily ? 2.82 - 0.87 * t : 2.15);
  return { ...stalk, node: at, bract: lily ? g.pose(root, a + 0.19, 0.28 + 0.53 * t, 0.16 * length, length, length) : null };
}
// Pink plumes have progressively shorter branches and flower-bearing side twigs.
function plume(s, ax, j) {
  const t = j / 18.0;
  const a = ax.a + j * 2.39996;
  const root = f.at(ax, 0.58 + 0.42 * t);
  const length = (1.0 - 0.87 * t) * s.height * 0.144;
  const reach = g.radial(a, length * 0.75, length * 1.09);
  const branch = g.tube([root, add(root, reach)], [1.14 - 0.58 * t, 0.32], 5, [0.59, 0.22, 0.2]);
  const n = 24 - Math.trunc(16 * t);
  const sites = Array.from({ length: n }, (_, i) => {
    const u = (i + 0.7) / n, k = ax.k + j * 59 + i;
    const base = add(root, mul(reach, u)), yaw = i * 2.4 + a, r = 11 * (1.0 - u) + 3.5;
    const pos = add(base, g.radial(yaw, r, 0.86 * r));
    return site(base, pos, yaw, 0.79, 6.4 * s.size * 0.01 * (0.85 + 0.32 * g.random(k)), age(ax, t * 0.83 + u * 0.17, k), 0.32);
  });
  return { sites, branch };
}
// A cherry spur bears a fan of five flowers. Campion branches in pairs.
function fork(sp, s, ax, j) {
  const cherry = sp.id === 'cherry';
  const a = ax.a + j * 2.4;
  const root = f.at(ax, cherry ? 0.27 + 0.073 * j : 0.64 + 0.12 * j);
  const end = add(root, g.radial(a, cherry ? 43 + 54 * g.random(ax.k + j) : 41, cherry ? 24 + 48 * g.random(ax.k + j + 137) : 47));
  const branch = g.pedicel(root, end, g.radial(a, 0.68, 0.7332), cherry ? 1.92 : 1.29, cherry ? [0.36, 0.19, 0.13] : p.GREEN, 8);
  const sites = Array.from({ length: cherry ? 5 : 3 }, (_, i) => {
    const k = ax.k + j * 41 + i * 7;
    const yaw = a + i * (cherry ? 1.2566 : 2.094);
    const pos = add(end, g.radial(yaw, cherry ? 26 : 22, 13 + 24 * g.random(k)));
    const phase = age(ax, g.random(k + 29), k);
    return site(end, pos, yaw, 0.46 + 0.79 * g.random(k + 3), sp.diameter * s.size * 0.0001 * (0.83 + 0.22 * g.random(k + 8)), phase, 0.94);
  });
  return { sites, branch };
}
// One local flower, before placement on a stalk. Most spray flowers use a
// 100-unit design diameter. Astilbe's tiny star is built at unit scale.
export function flower(sp, s, phase) {
  if (sp.form !== 'spray' || !stages.NAMES.includes(phase)) raise(error('Expected a spray flower and a valid bloom stage'));
  const parts = blossom(stages.profile(sp, s, phase));
  return { role: 'flower', nominal_span: sp.id === 'astilbe' ? 1.0 : 100.0, groups: stages.tag(phase, parts, s) };
}

export function build(sp, s, axes) {
  const branched = ['astilbe', 'cherry', 'campion'].includes(sp.id);
  const n = sp.id === 'astilbe' ? 19 : sp.id === 'cherry' ? 11 : 4;
  const nodes = [];
  if (branched) for (const ax of axes) for (let j = 0; j <= n - 1; j++) nodes.push(sp.id === 'astilbe' ? plume(s, ax, j) : fork(sp, s, ax, j));
  const amount = sp.id === 'bluebell' ? 14 : sp.id === 'lavender' ? 54 : sp.id === 'orchid' ? 8 : 7;
  const original = [];
  if (branched) for (const node of nodes) original.push(...node.sites);
  else for (const ax of axes) for (let i = 0; i <= amount - 1; i++) original.push(row(sp, s, ax, i));
  const raw = bloom.sites(s, original).map((q, i) => {
    const w = bloom.depth(s, q.phase);
    if (w === 0) return q;
    const pitch = p.mix(q.pitch, 2.45 + 0.51 * g.random(s.seed + i), w);
    const pos = sub(q.pos, [0.0, 0.49 * w * Math.sqrt(sum(pow(sub(q.pos, q.root), 2))), 0.0]);
    return { ...q, ...site(q.root, pos, q.yaw, pitch, q.size, q.phase, q.gauge) };
  });
  const positions = contact.sites(raw);
  const sites = raw.map((q, i) => {
    const pos = positions[i], r = q.gauge;
    return { ...q, pos, m: contact.moved(q.m, pos), steps: r < 0.4 ? 3 : r < 0.75 ? 5 : 12, arch: q.pitch > 1.94 ? 0.36 : 0.145 };
  });
  const support = f.pedicels(axes, sites, p.GREEN);
  const parts = stages.NAMES.flatMap((phase) => {
    const mats = sites.filter((item) => item.phase === phase).map((item) => item.m);
    return mats.length > 0 ? p.place(flower(sp, s, phase).groups, mats) : [];
  });
  const focus = sp.id === 'bluebell' ? add(sites[4].pos, [0.0, -0.19 * s.size, 0.07 * s.size])
    : branched ? nodes[idiv(n, 2)].sites[1].pos : sp.id === 'lily-raceme' ? sites[2].pos : sites[idiv(amount, 3)].pos;
  return { focus, axes: support.axes, branches: [...nodes.map((node) => node.branch), ...support.branches], groups: [...support.bracts, ...parts, ...fruit.groups(s, sites.filter((q) => q.phase === 'fruit').map((q) => q.m))] };
}
