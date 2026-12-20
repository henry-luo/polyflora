// Port of flora/composite_head.ls: a capitulum in its own 100 mm
// frame. The involucre, disk and ligules travel as a unit in the contact
// solver. Each disk is shared across its cohort.
import * as life from '../botany/reproduction.js';
import * as g from './geometry.js';
import * as p from './petals.js';
import * as organic from './variation.js';
import * as bloom from './bloom_stage.js';
import { add, mul, max, min, range, or, round } from '../lambda/core.js';

// Chicory and hawkweeds have strap-shaped florets all the way to the
// centre. Each strap ends in five teeth and carries a forked style.
export function ligulate(v) {
  const ranks = or(v.rayRows, 1);
  const color = or(v.styleColour, p.CREAM);
  const neck = g.tube([[0, 0, 0], [0, 4, 0], [0, 10, 0], [0, 13, 0]], [3, 8, 11, 10], 14, v.green);
  const rays = range(0, ranks - 1).map((row) => {
    const u = row / ranks;
    const n = Math.trunc(round(v.petals * (1 - 0.68 * u))), r = 9.3 - 7 * u;
    const rise = 0.14 + 1.34 * u + (1 - v.opening) * (1.1 - 0.75 * u);
    const span = ((ranks === 1 ? 1.0 : 0.78) * Math.PI) / n, length = (50 - r) * (1 - 0.45 * u);
    const points = [];
    for (let i = 0; i <= 12; i++)
      for (let j = 0; j <= 10; j++) {
        const t = i / 12.0, d = j / 5.0 - 1, cut = j % 2 === 0 ? 0.044 : 0;
        const x = t - (cut + 0.048 * d * d) * t ** 8.0;
        const bend = rise - 0.18 * t + 0.77 * v.wilt * t;
        const y = x * length * Math.sin(bend) + 1.34 * t * (d * d + 0.16 * (j % 2) + 0.66 * d);
        const a = span * d * (0.68 + 0.25 * t + 0.14 * Math.sin(Math.PI * t));
        const pigment = mul(p.mix(v.base, v.tip, (1.0 - (1.0 - t) ** 3.0) * (1.0 - 0.54 * u)), 1 - 0.28 * u * (1 - t));
        points.push(g.vertex(g.radial(a, r + x * length * Math.cos(bend), y), mul(pigment, 0.935 + 0.06 * (j % 2))));
      }
    const blade = g.grid(12, 10, false, points);
    const poses = range(0, n - 1).map((j) => {
      const k = v.key + 37 * row + j, a = (g.TAU * (j + 0.062 * g.random(k + 8))) / n + row * 2.4;
      const scale = ranks === 1 ? 0.93 + 0.14 * g.random(k) : 0.86 + 0.26 * g.random(k);
      return g.pose([0, 12 + row * 0.68, 0], a, 0.22 * (g.random(k + 57) - 0.5), scale, 1, scale);
    });
    return p.group('flower-ray' + String(row), blade, poses);
  });
  const style = g.merge([g.tube([p.ZERO, [0, 6, 0], [0, 10, 1]], [1.06, 0.88, 0.56], 6, v.base),
    ...[-1, 1].map((side) => g.tube([[0, 9, 1], [side * 0.51, 12, 1], [side * 1.65, 13, 1.35], [side * 2, 12.7, 1.7]],
      [0.39, 0.43, 0.37, 0.19], 5, color))]);
  const tips = range(0, v.petals - 1).map((i) => {
    const a = 2.39996 * i, u = Math.sqrt((i + 0.5) / v.petals);
    return g.pose(g.radial(a, 7.9 * u, 12), a, -0.49 * u, 1, 0.71 + 0.39 * g.random(i + v.key), 1);
  });
  const bracts = v.longBracts == null ? [] : [
    p.ring('bract', { base: mul(v.green, 0.67), tip: v.green, point: 0.93, fold: 0.09, flare: -0.85, taperedRim: true },
      [[v.longBracts, 3, 1, 40, 8.2, 0.07 + 1.03 * (1 - v.opening)]], v.key)];
  return [p.single('calyx', neck), p.bead('receptacle', v.base, 10, 4, 12), ...bracts, ...rays, p.group('style', style, tips)];
}

function ray(v, i) {
  const k = v.key + 137 * i;
  const angle = g.TAU * (i + 0.12 * g.random(k)) / v.rays;
  const ring = v.rays > 32 ? i % 3 : i % 2;
  const delta = organic.petal(v.variation, k, angle, v.old);
  const radius = v.disk * 0.89;
  const run = (50 - radius) * (1 + delta.reach - 0.05 * ring);
  const pitch = (v.rays > 32 ? 0.22 * Math.sin(3.61 * i + k) : 0.0) + v.dip * v.opening - 1.52 * (1 - v.opening) + 0.084 * ring + delta.curl * 2.2;
  const width = v.rayWidth * (0.92 + 0.14 * g.random(k + 1)) * (1 - 0.42 * v.wilt);
  return ligule(v, k, delta, angle, ring, radius, run, pitch, width);
}
export function ligule(v, k, delta, angle, ring, radius, run, pitch, width) {
  const a = angle + Math.PI * 0.5;
  const tangent = g.radial(a, 1.0, 0.0);
  const fine = v.rays > 34;
  const n = fine ? 12 : 19;
  // Three-lobed tips need enough samples to round each lobe and a narrow
  // incision between them. Vary their inclination independently on each ray.
  const split = ['cleft', 'trident'].includes(v.end);
  const m = split ? 36 : fine ? 6 : 12;
  const points = [];
  for (let row = 0; row <= n; row++)
    for (let j = 0; j <= m; j++) {
      const t = row / n, x = 2 * j / m - 1, d = Math.abs(x);
      const arc = max(0.0, Math.sin(Math.PI * t));
      const fan = v.end === 'point' ? arc ** 0.72 * (1.23 - 0.53 * t)
        : v.end === 'round' ? arc ** 0.44 * (0.63 + 0.68 * t)
        : v.end === 'blunt' ? max(0.0, 1 - (1 - 1.885 * t) ** 2) ** 0.61 * (0.73 + 0.51 * t)
        : v.end === 'oval' ? arc ** 0.32 * (0.63 + 0.53 * t) + 0.39 * t ** 10
        : v.end === 'thread' ? arc ** 0.28
        : (0.21 + 0.82 * t ** 0.64) * (1 - 0.13 * t ** 9);
      const notch = v.end === 'trident' ? 0.59 : v.end === 'cleft' ? 0.115 : v.end === 'tooth' ? 0.055 : 0.012;
      const phase = split ? x + 0.033 * Math.sin(5 * x + k) : x;
      const gap = 0.5 - 0.5 * Math.cos(3 * Math.PI * phase);
      const cut = split ? (0.84 + 0.16 * Math.cos(6 * x + k)) * gap ** (v.end === 'trident' ? 2.4 : 1.38) : gap;
      const edge = v.end === 'blunt' ? (0.058 * d * d + 0.008 * cut) * t ** 8
        : (0.096 * d * d * min(1.0, fan * 2) + notch * cut) * t ** 8;
      const u = t + 0.44 * organic.margin(delta, t, x) - edge;
      const side = width * (x * (0.012 + fan) + 0.119 * arc * Math.sin(k + 4 * t) + delta.skew * t * t);
      const bend = pitch + (0.23 + 0.18 * Math.sin(k)) * t - 0.09 + v.wilt * t;
      const fold = width * (fan * (0.16 * d * d + 0.034 * Math.cos(11 * x)) + t * x * (0.19 * Math.sin(5 * t + k) + 0.15) + 0.056 * t * t * Math.sin(7 * x + k));
      const y = 6.5 - 0.57 * ring + fold - u * run * Math.sin(bend);
      const r = radius + run * u * Math.cos(bend);
      const mark = v.eye == null ? (1 - t) ** 2 : min(1.0, max(0.0, 14 * (v.eye - t + 0.051 * Math.cos(7 * x + k))));
      const ink = p.mix(v.tip, v.base, mark);
      const grain = 0.921 + 0.00037 * v.variation.color * Math.sin(k + 3 * t) + 0.039 * Math.cos(14 * x + t) + 0.024 * Math.sin(22 * x + 5 * t + k) - 0.21 * (1 - t) ** 5;
      const color = organic.pigment(delta, mul(ink, grain), t, x);
      const pigment = bloom.faded(color, v.wilt, d * d);
      // Grain can lift the brightest ray creases past the sRGB limit.
      points.push(g.vertex(add(g.radial(angle, r, y), mul(tangent, side)), pigment.map((c) => min(1.0, max(0.0, c)))));
    }
  return g.grid(n, m, false, points);
}

// The depth of the growing surface controls both the silhouette and the
// inclination of each tubular floret. Prairie coneflowers have a tall column.
function cap(v, u) {
  const tall = v.cone > v.disk * 1.55;
  const f = tall ? 0.32 : 0.51;
  return [v.disk * (0.001 + max(0.0, 1 - u * u) ** f), 6 + v.cone * u];
}
function core(v) {
  const points = [];
  for (let i = 0; i <= 15; i++)
    for (let j = 0; j <= 31; j++) {
      const u = i / 15, q = cap(v, u);
      points.push(g.vertex(g.radial(-g.TAU * j / 32, q[0], q[1]), mul(v.center, 0.48 + 0.22 * u)));
    }
  return g.grid(15, 32, true, points);
}
function scales(v, bud) {
  const wide = v.id === 'berlandiera-lyrata';
  const n = wide ? 8 : bud ? 16 : 13;
  const r = v.disk * (bud ? 0.91 : wide ? 1.52 : 1.09);
  const h = bud ? r * 1.83 : 6.7;
  const green = p.mix(bud && v.id === 'coreopsis-tinctoria' ? [0.56, 0.204, 0.088] : v.green, [0.42, 0.26, 0.09], v.wilt);
  return g.merge(range(0, n - 1).map((i) => {
    const k = v.key + 79 * i, a = g.TAU * i / n;
    const reach = 0.95 + 0.11 * g.random(k);
    const points = [];
    for (let j = 0; j <= 10; j++)
      for (let l = 0; l <= 6; l++) {
        const t = j / 10, x = l / 3 - 1;
        const width = wide ? 0.63 * (1 - 0.78 * t ** 7) : 0.44 * (1 - 0.97 * t ** 4);
        const y = h * (t - 0.15 * x * x * t - 0.11 * (i % 2) * t * t);
        const dist = bud ? r * (0.08 + Math.sin(t * 3.13) ** 0.77) : r * (0.035 + t + 0.23 * Math.sin(t * 3.14));
        const tone = mul(green, 0.59 + 0.36 * t + 0.17 * (1 - Math.abs(x)) ** 3);
        points.push(g.vertex(g.radial(a + x * width + 0.13 * t, dist * reach, y), tone));
      }
    return g.grid(10, 6, false, points);
  }));
}
// A flared, five-toothed tube surrounds a projecting pollen column.
const frame = (m, a, r, y) =>
  add(add(add(m.slice(12, 15), mul(m.slice(0, 3), r * Math.sin(a))), mul(m.slice(4, 7), y)), mul(m.slice(8, 11), r * Math.cos(a)));
export function floret(m, col, pollen, spiny, thorn) {
  const tubePoints = [];
  for (let i = 0; i <= 4; i++)
    for (let j = 0; j <= 9; j++) {
      const r = [0.44, 0.69, 0.72, 0.91, spiny ? 0.26 : 1.04][i];
      const y = [-0.54, 0.13, 0.59, 0.86, 1.04 + 0.21 * (j % 2)][i];
      tubePoints.push(g.vertex(frame(m, -g.TAU * j / 10, r, y), p.mix(mul(col, 0.49), col, i / 4)));
    }
  const tube = g.grid(4, 10, true, tubePoints);
  const antherPoints = [];
  for (let i = 0; i <= 4; i++)
    for (let j = 0; j <= 4; j++)
      antherPoints.push(g.vertex(frame(m, -g.TAU * j / 5, (thorn ? [0.55, 0.43, 0.28, 0.15, 0.01] : [0.21, 0.19, 0.47, 0.42, 0.02])[i],
        0.65 + i * (thorn ? 0.29 : 0.21)), mul(pollen, 0.75 + 0.06 * i)));
  const anther = g.grid(4, 5, true, antherPoints);
  return g.merge([tube, anther]);
}
function florets(v) {
  const thorn = v.id.startsWith('echinacea-') || v.id === 'gaillardia-aestivalis';
  const tall = v.cone / v.disk;
  const n = v.id === 'matricaria-chamomilla' ? 284 : v.id === 'engelmannia-peristenia' ? 13
    : v.id === 'silphium-integrifolium' ? 53 : v.diameter < 35 ? 68
    : tall > 1.6 ? 248 : 156;
  const size = v.disk * Math.sqrt((1 + 1.18 * tall) / n);
  const sites = range(0, n - 1).map((i) => {
    const k = v.key + 31 * i;
    const f = (i + 0.5) / n, u = tall > 0.85 ? f : f ** 0.69;
    const q = cap(v, u), after = cap(v, u + 0.001);
    const a = i * 2.399963 + 0.032 * g.random(k);
    const tilt = Math.atan2(after[1] - q[1], q[0] - after[0]);
    const w = size * (0.86 + 0.21 * g.random(k + 7));
    const outer = u + 0.12 * g.random(k + 9) < v.rim;
    const tone = outer ? v.pollen : v.center;
    const tip = outer && ['silphium-integrifolium', 'engelmannia-peristenia'].includes(v.id) ? [0.28, 0.16, 0.05]
      : thorn || outer ? v.pollen : p.mix(v.center, v.pollen, 0.13);
    const pose = g.pose(g.radial(a, q[0], q[1]), a, -tilt, w, w * ((thorn ? 1.75 : 1.04) + 0.69 * g.random(k + 1)), w);
    return floret(pose, bloom.faded(tone, v.wilt, 0.7), bloom.faded(tip, v.wilt, 0.3), tall > 0.75, thorn);
  });
  return g.merge(sites);
}
// Cypselae stay on the receptacle after the ligules drop. Some genera
// have functionally male disks and carry their fruits only on the rim.
export function seeds(v, poses) {
  const rim = ['silphium-perfoliatum', 'silphium-integrifolium', 'chrysogonum-virginianum',
    'berlandiera-lyrata', 'engelmannia-peristenia', 'melampodium-divaricatum'].includes(v.id);
  const s = v.variation;
  const n = rim ? v.rays : v.cone > 1.5 * v.disk ? 126 : 72;
  const w = rim ? min(v.disk * 0.25, 2.65 * v.disk / n) : v.disk * Math.sqrt((1 + v.cone / v.disk) / n);
  const color = life.color(s, [0.52, 0.53, 0.18], [0.28, 0.17, 0.082], [0.56, 0.416, 0.21]);
  const size = life.scale(s);
  const fruits = range(0, n - 1).map((i) => {
    const u = rim ? 0.031 : (i + 0.47) / n;
    const q = cap(v, u), a = rim ? g.TAU * i / n : i * 2.399963;
    const tilt = rim ? 0.42 : u - 1.32;
    const m = g.pose(g.radial(a, q[0], q[1]), a, tilt, w * size, w * (1.33 + 0.7 * g.random(i)) * size, w * size);
    const points = [];
    for (let k = 0; k <= 5; k++)
      for (let j = 0; j <= 5; j++) {
        const y = k / 5;
        points.push(g.vertex(frame(m, -g.TAU * j / 6, 0.017 + 0.69 * Math.sin(y * Math.PI) ** 0.45, y - 0.11), mul(color, 0.67 + 0.47 * y + 0.094 * (j % 2))));
      }
    return g.grid(5, 6, true, points);
  });
  const body = g.merge([scales(v, false), core({ ...v, center: color }), ...fruits]);
  return [{ ...p.group('fruit-cypsela', body, poses), role: 'fruit', origin: 'flower', maturity: life.progress(s),
    sex: rim ? 'female' : 'bisexual', location: rim ? 'ray' : 'disk' }];
}
export function build(v, poses) {
  const bud = v.stage === 'bud';
  const head = bud ? scales(v, true) : g.merge([scales(v, false), core(v), ...range(0, v.rays - 1).map((i) => ray(v, i))]);
  const suffix = v.stage === 'open' ? '' : '-' + v.stage;
  const key = bud ? 'bud' : 'flower-head' + suffix;
  return [p.group(key, head, poses), ...(bud ? [] : [
    { ...p.group('disk' + suffix, florets(v), poses), parentHead: key, localPoses: [g.pose(p.ZERO, 0)] }])];
}
