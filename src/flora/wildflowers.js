// Port of home_flora/wildflowers.ls: flowering shoots and lateral branches
// of the daisy family.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as leaf from './foliage.js';
import * as ages from './leaf_stages.js';
import * as stages from './stages.js';
import * as bloom from './bloom_stage.js';
import * as heads from './composite_head.js';
import WILDFLOWERS from '../../data/flora/wildflowers.json' with { type: 'json' };
import { add, sub, mul, min, or, range } from '../lambda/core.js';

export const DATA = WILDFLOWERS;

// Leaves insert on a segment of the same polyline that is swept for the
// stem. Its final handle is parallel to the receptacle's local Y axis.
function at(path, t) {
  const u = (path.length - 1) * t;
  const i = min(path.length - 2, Math.trunc(u));
  return p.mix(path[i], path[i + 1], u - i);
}
function shoot(sp, s, i, j, parent) {
  const k = 137 * s.seed + 41 * i + 97 * j;
  const main = j === 0;
  const first = main && i === 0;
  const a = main ? 2.39996 * i + 0.57 * g.random(k) : parent.a + 2.39996 * j + 0.42 * g.random(k);
  const r = (first ? 0.038 : Math.sqrt((i + 0.6) / s.stems)) * s.spread * (0.83 + 0.29 * g.random(k + 1));
  const height = first ? s.height : s.height * (0.76 + 0.23 * g.random(k + 2));
  const d = sp.diameter * s.size * 0.01;
  const u = main ? 0.0 : (j - 0.45) / (sp.count - 1);
  const root = main ? g.radial(a, r * sp.foot, 0.0) : at(parent.path, sp.fork + (0.89 - sp.fork) * u);
  const reach = main ? r : (0.73 + 0.42 * g.random(k + 3)) * sp.reach * (1.13 - 0.59 * u);
  const y = main ? height : root[1] + (parent.pos[1] - root[1]) * (sp.rise + 0.19 * g.random(k + 4));
  const pos = main ? g.radial(a, r, y) : add(root, g.radial(a, reach, y - root[1]));
  const yaw = first ? 0.23 : a + 0.63 * Math.sin(k);
  const tilt = first ? sp.tilt : sp.tilt * (0.37 + 1.43 * g.random(k + 5)) + 0.39 * bloom.season(s);
  const dir = g.radial(yaw, Math.sin(tilt), Math.cos(tilt));
  const span = y - root[1];
  const shoulder = main && sp.id === 'sanvitalia-procumbens' ? add(root, g.radial(a + 0.37, reach, 0.0))
    : main ? add(root, g.radial(a + 0.32, reach * 0.91, span * 0.39))
    : add(root, g.radial(a, reach * 0.67, span * 0.21));
  const tip = sub(pos, mul(dir, min(span * 0.32, d * 0.83)));
  const steps = main ? 22 : 10;
  const path = range(0, steps).map((l) => {
    const t = l / steps;
    return add(g.cubic(root, shoulder, tip, pos, t), g.radial(a + 1.42, 0.016 * span * Math.sin(Math.PI * t) ** 2 * Math.sin(7 * t + k), 0));
  });
  const size = d * 0.01 * (first ? 1.0 : (0.8 + 0.25 * g.random(k + 6)) * (main ? 1.0 : 0.91));
  const base = sp.gauge * (main ? 1.0 : 0.51);
  const green = p.mix(sp.green, [0.49, 0.35, 0.14], bloom.season(s));
  const stem = g.stalk(path, range(0, steps).map((l) => {
    const t = l / steps;
    return base * (1.04 - 0.68 * t + 0.11 * t ** 7);
  }), 8, mul(green, 0.82), mul(green, 1.26));
  return {
    a, k, path, stem, pos, dir, main, scale: size,
    matrix: p.scaled(pos, yaw, -tilt, size),
    phase: !first && g.random(k + 17) < 0.146 ? 'bud'
      : sp.lateDisk != null && !first && g.random(k + 11) < 0.45 ? 'alternate' : 'open',
  };
}
// Each opposite leaf pair shares a perfoliate cup. The rim climbs toward
// the two midribs and dips on the open sides.
function cup(sp, pos, a, scale) {
  const w = scale * sp.width * 0.17;
  const points = [];
  for (let i = 0; i <= 8; i++)
    for (let j = 0; j <= 21; j++) {
      const u = i / 8, q = g.TAU * j / 22;
      const f = Math.cos(q) ** 2, r = sp.gauge * 0.45 + w * (u + 0.41 * u * f);
      points.push(g.vertex(add(pos, g.radial(a - q, r, w * (u ** 1.4 - 0.32 * u * f))), mul(sp.green, 0.62 + 0.31 * u)));
    }
  return g.grid(8, 22, true, points);
}
function leaves(sp, s, ax) {
  const n = ax.main ? s.leaves : sp.twig;
  const paired = ['cup', 'paired', 'feather', 'forked'].includes(sp.habit);
  const divisions = sp.habit === 'feather' ? 4 : sp.habit === 'forked' || (sp.habit === 'trifid' && ax.main) ? 1 : 0;
  if (n === 0) return [];
  const out = [];
  for (const i of range(0, n - 1))
    for (const side of paired ? [0, 1] : [0]) {
      const u = (i + 0.27) / n, k = ax.k + 37 * i + side;
      const t = ax.main ? 0.052 + sp.limit * u ** 1.21 : 0.11 + 0.68 * u;
      const pos = at(ax.path, t);
      const a = ax.a + side * Math.PI + i * (paired ? 1.571 : 2.39996) + 0.28 * g.random(k);
      const stage = ages.phase(k, ax.main ? u : 0.49 + 0.45 * u);
      const sideScale = sp.count >= 4 ? 0.77 - 0.38 * u : 0.52 - 0.27 * u;
      const scale = ages.scale(s, k, stage) * s.leafSize * 0.01 * (ax.main ? 1.18 - 0.58 * u : sideScale * or(sp.twigSize, 1.0));
      const angle = 0.32 + 0.22 * u + 0.53 * g.random(k + 7);
      const length = sp.blade * scale * (divisions === 0 ? 0.15 : divisions === 1 ? 0.38 : 1.21);
      const offset = g.radial(a, length * Math.cos(angle), length * Math.sin(angle));
      const joint = add(pos, offset);
      const radius = min(sp.gauge * 0.48, 0.042 * sp.width) * scale;
      const petiole = g.stalk([pos, joint], [radius, radius * 0.62], 5, mul(sp.green, 0.68), sp.green);
      const sides = [];
      for (const l of divisions === 0 ? [] : range(0, divisions - 1))
        for (const sign of [-1, 1]) {
          const f = (l + 0.65) / divisions, size = scale * (0.97 - 0.36 * f);
          sides.push(g.pose(add(pos, mul(offset, f)), a + sign * (1.08 - 0.43 * f), angle * 0.67, size, size, size));
        }
      out.push({
        stage,
        stem: sp.habit === 'cup' && side === 0 && ax.main ? g.merge([cup(sp, pos, a, scale), petiole]) : petiole,
        poses: [g.pose(joint, a, angle, scale, scale, scale), ...sides],
      });
    }
  return out;
}
export function grow(sp, s) {
  const shoots = range(0, s.stems - 1).flatMap((i) => {
    const main = shoot(sp, s, i, 0, null);
    return [main, ...(sp.count === 1 ? [] : range(1, sp.count - 1).map((j) => shoot(sp, s, i, j, main)))];
  });
  const nodes = shoots.flatMap((ax) => leaves(sp, s, ax));
  const sites = bloom.sites({ ...s, seedHead: true }, shoots);
  const seeds = sites.filter((q) => q.phase === 'fruit').map((q) => q.matrix);
  const fruits = seeds.length === 0 ? [] : heads.seeds(stages.profile(sp, s, 'open'), seeds);
  const blooms = stages.NAMES.flatMap((phase) => {
    const poses = sites.filter((q) => q.phase === phase).map((q) => q.matrix);
    if (poses.length === 0) return [];
    return heads.build(stages.profile(phase === 'alternate' ? { ...sp, center: sp.lateDisk, pollen: sp.lateDisk } : sp, s, phase), poses);
  });
  const blades = ages.NAMES.flatMap((kind, i) => {
    const poses = nodes.filter((q) => q.stage === i).flatMap((q) => q.poses);
    return poses.length > 0 ? [p.group(kind, leaf.sheet(sp, s, i), poses)] : [];
  });
  const stems = g.merge([...shoots.map((ax) => ax.stem), ...nodes.map((q) => q.stem)]);
  return {
    species: sp.latin, settings: s, diameter: sp.diameter * s.size * 0.01, rayHead: true,
    heads: sites.map((q) => ({
      pos: add(q.pos, mul(q.dir, (6 + 0.42 * sp.cone) * q.scale)), stage: q.phase,
      matrix: q.matrix, diameter: q.scale * 100, axis: sp.cone > 1.5 * sp.disk ? [0.53, 0.52, 1.0] : add(q.dir, [0.18, 0.11, 0.24]),
    })),
    groups: [p.single('stem', ['erigeron-pulchellus', 'chrysogonum-virginianum'].includes(sp.id) ? g.velvet(stems, 3200, 1.35, 0.069) : stems),
      ...blades, ...blooms, ...fruits],
  };
}
