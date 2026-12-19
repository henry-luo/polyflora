// Port of home_flora/racemes.ls. Long axes carry individual flowers on
// short pedicels.
import * as fruit from './fruit.js';
import * as g from './geometry.js';
import * as bloom from './bloom_stage.js';
import * as p from './petals.js';
import * as f from './foliage.js';
import * as stages from './stages.js';
import { add, sub, mul, div, max, sum, idiv } from '../lambda/core.js';

const unscaled = (m) => [...mul(m.slice(0, 12), 0.01), ...m.slice(12, 16)];

// The oldest flowers are near the base. Adjacent axes reach anthesis
// at different times, with a little scatter between neighbouring sites.
function maturity(s, ax, t, k) {
  const age = g.random(ax.k + 67);
  const front = 0.36 + 0.44 * s.opening * 0.01 + 0.27 * (age - 0.5);
  const q = t + 0.063 * (g.random(k + 77) - 0.5);
  if (q > front + 0.11) return 'bud';
  if (q > front - 0.13) return 'half';
  if (q < 0.035 + 0.19 * age) return 'fading';
  return g.random(ax.k + 97) < 0.47 ? 'alternate' : 'open';
}

function bell(grape, v, u, a) {
  const wave = Math.cos(6.0 * a);
  const mouth = u ** 5.0;
  const bowl = grape ? 0.14 + 0.22 * Math.sin(3.28 * u) + 0.029 * mouth * wave : 0.084 + 0.2 * Math.sin(2.28 * u) + 0.075 * mouth;
  const r = bowl * (1.0 - 0.74 * (1 - u) ** 19.0);
  const height = grape ? u + 0.023 * mouth * wave : u + mouth * (0.09 * Math.cos(a) + 0.049 * Math.cos(5.0 * a));
  const spot = Math.sin(37.0 * u + Math.sin(4.0 * a)) * Math.cos(12.0 * a + 1.7 * Math.sin(19.0 * u));
  const pale = grape ? [0.67, 0.69, 1.0] : [1.0, 0.81, 0.88];
  const field = p.mix(v.tip, v.base, 0.19);
  const rgb = grape ? (u > 0.89 ? p.CREAM : p.mix(field, pale, 0.34 * (1.0 + wave) * u))
    : Math.cos(a) > 0.26 && u > 0.28 && u < 0.97 ? (spot > 0.64 ? [0.39, 0.04, 0.18] : pale)
    : p.mix(field, pale, 0.58 * mouth);
  const wilt = v.old ? u * u * (0.42 + 0.12 * Math.sin(9 * a + u * 5)) : 0.0;
  const radius = r * (1.0 - mouth * (1.0 - v.opening)) * (1.0 - wilt);
  return g.vertex(add(g.radial(-a, radius, height), [0.0, 0.0, grape ? 0.0 : -0.24 * u * u + wilt * 0.39]),
    mul(p.mix(rgb, [0.57, 0.34, 0.14], wilt), 0.87 + 0.12 * u));
}
export function bell_mesh(grape, v) {
  const bud = v.stage === 'bud';
  const points = [];
  let mesh;
  if (bud) {
    for (let i = 0; i <= 16; i++)
      for (let j = 0; j <= 23; j++) {
        const t = i / 16.0, a = (j * g.TAU) / 24, keel = Math.cos(a * (grape ? 6 : 5));
        const r = 0.009 + 0.032 * (1 - t) + Math.sin(t * Math.PI) ** 0.61 * (grape ? 0.29 : 0.164) * (1 + 0.067 * keel);
        const col = p.mix(grape ? [0.61, 0.69, 0.94] : [0.59, 0.54, 0.32], v.tip, t ** 0.68);
        points.push(g.vertex(g.radial(-a, r, t * (grape ? 0.69 : 0.61)), mul(col, 0.84 + 0.061 * keel + 0.08 * t)));
      }
    mesh = g.grid(16, 24, true, points);
  } else {
    for (let i = 0; i <= 36; i++) for (let j = 0; j <= 35; j++) points.push(bell(grape, v, i / 36.0, (g.TAU * j) / 36.0));
    mesh = g.grid(36, 36, true, points);
  }
  return mesh;
}

function bells(grape, v, mats) {
  const bud = v.stage === 'bud';
  const mesh = bell_mesh(grape, v);
  const sepals = grape ? [] : [p.ring('calyx', {
    base: [0.246, 0.31, 0.123], tip: [0.48, 0.63, 0.24],
    point: 0.81, flare: -0.31, fold: 0.21, curl: 0.13,
  }, [[5, 0.019, -0.009, 0.29, 0.134, 0.81]], v.key)];
  return p.place([p.single(bud ? 'bud' : 'bell', mesh), ...sepals], mats);
}
function spike(sp, s, axes) {
  const grape = sp.id === 'grape-hyacinth';
  const n = grape ? 49 : 32;
  const unitSize = grape ? 7.2 : 55.0;
  const raw = [];
  for (const ax of axes)
    for (let i = 0; i <= n - 1; i++) {
      const t = i / n;
      const k = ax.k + 13 * i, a = grape ? i * 2.39996 : Math.sin(i * 2.4) * 1.07 + 0.26 * ax.a;
      const origin = f.at(ax, 1.0 - (grape ? 0.29 : 0.52) * (1.0 - t));
      const size = unitSize * s.size * 0.01 * (1.0 - 0.39 * t * t) * (0.94 + 0.14 * g.random(k));
      const pos = add(origin, g.radial(a, size * (grape ? 0.58 : 0.21), size * 0.092));
      const phase = maturity(s, ax, t, k);
      const tilt = grape ? 2.27 - 1.4 * t ** 4.0 : 1.89 + 0.34 * g.random(k + 8) - 1.56 * t ** 5.0;
      raw.push({
        origin, pos, phase, yaw: a, pitch: tilt, size,
        m: p.scaled(pos, a, -tilt - (phase === 'fading' ? 0.39 : 0.0), size * (phase === 'half' ? 0.82 : 1.0)),
      });
    }
  const sites = bloom.sites(s, raw).map((q, i) => {
    const w = bloom.depth(s, q.phase);
    if (w === 0) return q;
    const pos = sub(q.pos, [0.0, 0.17 * q.size * w, 0.0]);
    const pitch = p.mix(q.pitch, 2.71 + 0.33 * g.random(s.seed + i), w);
    return { ...q, pos, m: p.scaled(pos, q.yaw, -pitch, q.size) };
  });
  const stalks = sites.map((site) => {
    const m = site.m, axis = [m[4], m[5], m[6]];
    return g.pedicel(site.origin, site.pos, div(axis, Math.sqrt(sum(mul(axis, axis)))), grape ? 0.34 : 1.78, p.mix(p.GREEN, [0.46, 0.36, 0.131], bloom.season(s)), 6);
  });
  const parts = stages.NAMES.flatMap((phase) => {
    const mats = sites.filter((site) => site.phase === phase).map((site) => site.m);
    return mats.length > 0 ? stages.tag(phase, bells(grape, stages.profile(sp, s, phase), mats), s) : [];
  });
  return {
    focus: sites[idiv(n, 3)].pos, branches: stalks,
    groups: [...parts, ...fruit.groups(s, sites.filter((q) => q.phase === 'fruit').map((q) => unscaled(q.m)))],
  };
}

// Pouched outer petals share a short pink neck. Their narrow ends turn
// outwards, revealing the two pale, folded inner petals.
function heart(side, u, a, v) {
  const bud = v.stage === 'bud';
  const unfold = bud ? 0.0 : v.old ? 0.32 : v.opening;
  const arc = max(0.0, Math.sin(Math.PI * u));
  const spread = bud ? 0.62 : 0.86 + 0.14 * unfold;
  const shoulder = Math.sin(Math.PI * u ** 0.79) ** 0.61;
  const r = 0.005 + 0.211 * shoulder * (1 - u ** 3.5) + 0.054 * unfold * u ** 6.0;
  const x = side * (0.018 + 0.174 * shoulder + 0.47 * u ** 8.0 * unfold) + r * Math.cos(a);
  const y = 0.185 * shoulder - 0.86 * u + 0.61 * u ** 7.0 * unfold + 0.19 * side * r * Math.cos(a);
  const pigment = p.mix(p.mix(v.base, v.tip, 0.72), p.mix(v.tip, p.CREAM, 0.48), u * u);
  const grain = 0.037 * Math.cos(11 * a + 2 * u) + 0.054 * Math.cos(4 * a);
  return g.vertex([x * spread, y * (bud ? 0.73 : 1.0), r * (0.86 + 1.25 * u ** 6.0) * Math.sin(a) * spread],
    mul(pigment, 0.90 + grain - 0.13 * arc * (1 - side * Math.cos(a))));
}
function inner(side, t, a) {
  const r = 0.009 + Math.sin(Math.PI * t) ** 0.66 * (0.034 + 0.106 * (0.5 + 0.5 * Math.sin(7 * t)) ** 2.0);
  const c = p.mix(p.CREAM, [0.74, 0.12, 0.31], 0.83 * t ** 12.0);
  return g.vertex([r * Math.cos(a), -0.29 - 0.657 * t, r * (0.34 * side + 0.58 * Math.sin(a))], mul(c, 0.91 + 0.08 * Math.cos(3 * a)));
}
function hearts(v, mats) {
  const shell = g.merge([-1, 1].map((side) => {
    const points = [];
    for (let i = 0; i <= 32; i++) for (let j = 0; j <= 21; j++) points.push(heart(side, i / 32.0, (-g.TAU * j) / 22.0, v));
    return g.grid(32, 22, true, points);
  }));
  const innerParts = v.stage === 'bud' ? [] : [p.single('drop', g.merge([-1, 1].map((side) => {
    const points = [];
    for (let i = 0; i <= 20; i++) for (let j = 0; j <= 15; j++) points.push(inner(side, i / 20.0, (-g.TAU * j) / 16));
    return g.grid(20, 16, true, points);
  })))];
  return p.place([p.single(v.stage === 'bud' ? 'bud' : 'flower', shell),
    p.bead('neck', p.mix(v.base, v.tip, 0.38), 0.042, 0.074, -0.054), ...innerParts], mats);
}
function bleeding(sp, s, axes) {
  // The last 27 rings of the continuous stem form the leafless arch.
  const raw = [];
  for (const ax of axes)
    for (let j = 0; j <= 8; j++) {
      const k = ax.k + j, a = ax.fan;
      const root = f.at(ax, (51 + 3 * j) / 75.0);
      const phase = maturity(s, ax, j / 8.0, k);
      const swing = 0.14 * (g.random(k + 12) - 0.5), yaw = a - 1.57 + 0.36 * Math.sin(j * 2.0 + ax.k);
      const dir = g.radial(yaw, Math.sin(swing), -Math.cos(swing));
      const pos = add(root, g.radial(a + 0.44 * Math.sin(j * 3.6), 3.0 + 3.0 * g.random(k + 2), -13.0 - 8 * g.random(k) + 0.71 * j));
      const scale = sp.diameter * 0.01 * s.size * (0.95 + 0.1 * g.random(k + 11) - 0.039 * j);
      raw.push({
        phase, m: p.scaled(pos, yaw, swing, scale), pos,
        bract: g.pose(root, a, 0.24 - j * 0.093, 3.7, 10.1 - j * 0.61, 10.1 - j * 0.61),
        stem: g.pedicel(root, pos, dir, 0.69 - 0.029 * j, [0.62, 0.255, 0.254], 9, 0.08),
      });
    }
  const sites = bloom.sites(s, raw);
  const parts = stages.NAMES.flatMap((phase) => {
    const mats = sites.filter((site) => site.phase === phase).map((site) => site.m);
    return mats.length > 0 ? stages.tag(phase, hearts(stages.profile(sp, s, phase), mats), s) : [];
  });
  return {
    focus: sites[2].pos, branches: sites.map((site) => site.stem),
    groups: [...fruit.groups(s, sites.filter((q) => q.phase === 'fruit').map((q) => unscaled(q.m))), p.group('bract', p.blade({ base: [0.49, 0.26, 0.19], tip: [0.62, 0.39, 0.27], point: 0.83, curl: -0.24 }),
      sites.map((site) => site.bract)), ...parts],
  };
}
export const build = (sp, s, axes) => (sp.id === 'bleeding-heart' ? bleeding(sp, s, axes) : spike(sp, s, axes));
