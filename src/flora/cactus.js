// Port of home_flora/cactus.ls. The same rib coordinates drive skin,
// areoles, spines and flower tubes. Local +Y points out of an areole. All
// offsets reuse the adult geometry.
import * as organic from './variation.js';
import * as camera from '../lambda/scene/camera.js';
import * as layout from './placement.js';
import * as g from './geometry.js';
import * as p from './petals.js';
import * as tr from '../lambda/scene/transform.js';
import * as bloom from './succulent_bloom.js';
import { add, sub, mul, max, min, range } from '../lambda/core.js';

// Store one growth field per body type. All dependent geometry samples it.
function body(sp, s, i) {
  const k = organic.key(s) + i * 179;
  const pad = sp.habit === 'pad';
  const h = s.height * (1.0 + (i === 0 || pad ? 0.0 : s.shapeVariation * 0.00152 * organic.signed(k)));
  const gain = sp.hook ? 0.39 : pad ? 0.52 : 1.0;
  return {
    ...s, height: h, phase: k * 0.27,
    girth: 1.0 + s.shapeVariation * 0.00123 * organic.signed(k + 1) * gain,
    lean: g.radial(k * 0.71, sp.radius * s.asymmetry * 0.00245 * gain, 0.0),
    organic: gain, scar: g.random(k + 4) < s.imperfections * 0.013,
  };
}
const blemish = (s, t, a) => (!s.scar ? 0.0 : organic.spot((t - 0.35 - 0.17 * Math.cos(s.phase)) * 11) * organic.spot(5.5 * Math.sin(a - s.phase)));
function profile(sp, s, t) {
  const pad = sp.habit === 'pad';
  const angle = pad ? 3.14 * t - 1.57 : 2.47 * t - 0.9;
  const u = Math.sin(angle);
  const equator = Math.cos(angle);
  const column = pad ? 0.0 : min(0.84, max(0.0, 1.0 - (sp.radius * 1.92) / s.height));
  const y = pad ? (u + 1.0) * 0.5 : (u + 0.783327) / 1.783327;
  // Close the growing point even on tall columns with nearly vertical flanks.
  // Serrated, flattened phylloclades attach tip to tip on epiphytic cacti.
  const radius = sp.hanging ? equator ** 0.68 * (0.92 + 0.22 * u + 0.13 * Math.cos(8 * Math.PI * y)) : pad ? equator * (1.0 + 0.19 * u) : equator ** (1.0 - 0.79 * column) * min(1.0, 0.0002 + 52 * (1 - t));
  const h = pad ? y : p.mix(y, t, column * 0.78) - 0.034 * t ** 16.0;
  return [radius * sp.radius * s.leafSize * 0.01 * s.girth * (1.0 + s.organic * s.deformation * 0.0011 * Math.sin(5 * t + s.phase)), s.height * h];
}
function point(sp, s, t, a) {
  const dim = profile(sp, s, t);
  const pad = sp.habit === 'pad';
  const ridge = 0.5 + 0.5 * Math.cos(a * s.ribs);
  const fold = pad || sp.habit === 'nipple' ? 1.0
    : 1.0 - sp.furrow * (1.0 - ridge ** (s.ribs <= 8 ? 1.23 : 0.65)) + 0.011 * ridge * Math.cos(t * sp.rows * g.TAU);
  const phase = s.phase;
  const yaw = a + t * sp.twist + s.organic * s.deformation * 0.0007 * t * Math.sin(5 * t + phase);
  const oval = Math.sin(2 * a + phase) + 0.43 * Math.cos(3 * a - phase + 1.6 * t);
  const ripple = Math.sin(5 * a + 6 * t + phase) + 0.5 * Math.cos(3 * a - 13 * t + phase);
  const r = dim[0] * fold * (1.0 + s.organic * (s.asymmetry * 0.00079 * oval + s.irregularity * 0.00041 * ripple - s.imperfections * 0.00051 * blemish(s, t, a)));
  const drift = mul(s.lean, t * t + 0.27 * Math.sin(5 * t) * t);
  return add(drift, [Math.sin(yaw) * r, dim[1], Math.cos(yaw) * r * (pad ? 0.19 : 1.0)]);
}
// Estimate a local frame on the deformed ridge, including lateral lean.
function frame(sp, s, t, a) {
  // A long hook follows the rib over a row interval. A differential at just
  // one point would follow every bump under the cushion.
  const dt = sp.hook ? 0.5 / sp.rows : 0.0005;
  const up = sub(point(sp, s, t + dt, a), point(sp, s, t - dt, a));
  const across = sub(point(sp, s, t, a + 0.0005), point(sp, s, t, a - 0.0005));
  const normal = camera.unit(camera.cross(across, up));
  return [Math.atan2(normal[0], normal[2]), -Math.acos(min(1.0, max(-1.0, normal[1])))];
}
function skin(sp, s) {
  const rows = sp.id === 'sand-dollar' ? 92 : max(48, sp.rows * 3);
  const cols = sp.id === 'sand-dollar' ? 216 : max(sp.flakes != null ? 136 : 64, s.ribs * 6);
  const points = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols - 1; j++) {
      const t = i / rows, a = (-g.TAU * j) / cols, k = i * cols + j + s.seed;
      const q = point(sp, s, t, a), rand = g.random(k);
      const light = sp.habit === 'barrel' ? 0.13 * Math.cos(a * s.ribs) : 0.0;
      const fade = (1 - t) ** 7.0 * (0.48 + 0.47 * rand) * s.leafAge * 0.01;
      const stain = blemish(s, t, a) * s.imperfections * 0.009 + s.weathering * 0.004 * (1 - t) ** 4.0 * (0.62 + 0.38 * Math.sin(7 * a + s.phase));
      const base = p.mix(sp.skin, [0.56, 0.4, 0.23], min(0.94, fade + stain));
      const vein = sp.flakes == null ? 0.0
        : sp.id === 'sand-dollar' ? (rand > 0.9 && Math.cos(a * s.ribs) < 0.95 ? 0.96 : 0.045 * rand)
        : sp.id === 'bishops-cap' ? 0.43 * rand
        : rand > 0.87 && Math.sin(t * 41.0 + a * 4) > 0.02 ? 0.64 : 0.0;
      const color = p.mix(base, [0.96, 0.95, 0.87], vein * s.leafColor * 0.01);
      const shade = 0.76 + 0.115 * t + light + 0.075 * (rand - 0.5) * s.leafColor * 0.01;
      points.push(g.vertex(q, mul(color, shade)));
    }
  const mesh = g.grid(rows, cols, true, points);
  return { kind: 'succulent-stem', mesh: cols === 6 * s.ribs && sp.habit === 'barrel' ? { ...mesh, ribs: s.ribs } : mesh, roughness: 0.59 };
}
// F. latispinus has one broad lower spine per cushion. Sweep an oval
// perpendicular to the Bezier tangent, with local +Z running down the rib.
function tongue(sp, variant) {
  const f = variant / 3.0;
  const a = 0.17 * Math.sin(variant * 2.37 + 0.5);
  const side = g.radial(a + Math.PI * 0.5, 1.0, 0.0);
  const root = [0.0, sp.radius * 0.031, sp.radius * 0.014];
  const b = mul(g.radial(a, 0.19, 0.62), sp.length);
  const c = mul(g.radial(a, 0.54, 0.93 + 0.1 * f), sp.length);
  const end = mul(g.radial(a, 0.81 + 0.075 * f, 0.57 - 0.21 * f), sp.length);
  const amber = p.mix(sp.rim, [0.77, 0.48, 0.24], 0.14 + 0.71 * f);
  const rings = range(0, 24).map((i) => {
    const t = i / 24.0, u = 1.0 - t;
    const center = g.cubic(root, b, c, end, t);
    const tangent = add(add(mul(sub(b, root), u * u), mul(sub(c, b), 2 * u * t)), mul(sub(end, c), t * t));
    const slope = Math.atan2(tangent[2] * Math.cos(a) + tangent[0] * Math.sin(a), tangent[1]);
    const normal = g.radial(a, Math.cos(slope), -Math.sin(slope));
    const width = sp.length * (0.115 + 0.015 * f) * (1.0 - 0.28 * u ** 6.0 - 0.993 * t ** 3.5);
    const tone = p.mix(amber, mul(sp.rim, 0.52), 0.52 * u ** 5.0 + 0.83 * t ** 6.0);
    const stripe = i % 2 === 0 ? 0.94 : 1.0;
    return { p: center, w: width, n: normal, col: mul(tone, stripe) };
  });
  const points = [];
  for (const row of rings)
    for (let j = 0; j <= 9; j++) {
      const angle = (g.TAU * j) / 10, x = Math.cos(angle), y = Math.sin(angle);
      points.push(g.vertex(add(row.p, mul(add(mul(side, x), mul(row.n, 0.31 * y)), row.w)), p.mix(row.col, [0.94, 0.7, 0.41], 0.31 * x ** 4.0)));
    }
  return g.grid(24, 10, true, points);
}
// Pale hairlike radials lie close to the skin. Three stouter wine-red
// spines emerge above them, leaving room below for the tongue.
function fan(sp, r) {
  const rays = range(0, sp.needles - 1).map((i) => {
    const a = 0.87 + (4.76 * i) / (sp.needles - 1) + 0.09 * g.random(i);
    const length = sp.length * (0.48 + 0.22 * g.random(i + 5));
    const tint = p.mix([0.97, 0.85, 0.54], sp.rim, 0.48 * g.random(i + 9));
    return g.stalk([g.radial(a, 0.84 * r, 0.57 * r), g.radial(a, length, r + length * 0.18)], [0.56, 0.025], 5, mul(tint, 0.81), tint);
  });
  const thick = range(0, 2).map((j) => {
    const a = Math.PI + (j === 1 ? -0.54 : (j - 1) * 1.35);
    const length = sp.length * (j === 1 ? 0.68 : 0.64);
    const root = [(1 - j) * r * 0.55, r * 0.79, r * (j === 1 ? -0.59 : -0.18)];
    const tip = g.radial(a, length, r + length * 0.7);
    const color = p.mix(sp.rim, [0.51, 0.13, 0.27], 0.51 + 0.14 * j);
    return g.stalk([root, p.mix(root, tip, 0.53), tip], [1.22, 0.81, 0.034], 6, mul(color, 0.89), p.mix(color, p.CREAM, 0.37));
  });
  return [...rays, ...thick];
}
// A fan of radials, with stiff central spines or a recurved central hook.
function tuft(sp, s, v) {
  const seed = organic.key(s) + v * 317;
  const pad = sp.habit === 'pad';
  const nipple = sp.habit === 'nipple';
  const r = pad ? sp.radius * (sp.id === 'beavertail' ? 0.031 : 0.048)
    : sp.id === 'red-headed' ? sp.radius * 0.026
    : nipple ? sp.radius * 0.056
    : sp.needles === 0 ? sp.radius * 0.067 : sp.radius * (sp.ribs >= 20 ? 0.031 : 0.043);
  const wool = pad || sp.needles === 0 ? sp.rim : [0.88, 0.79, 0.61];
  const basePoints = [];
  for (let i = 0; i <= 6; i++)
    for (let j = 0; j <= 8; j++) {
      const a = 3.13 * (i / 6.0 - 0.5);
      basePoints.push(g.vertex(g.radial((-g.TAU * j) / 9, r * Math.cos(a), r * (0.38 + 0.85 * Math.sin(a))), mul(wool, 0.6 + 0.058 * i)));
    }
  const base = g.grid(6, 9, true, basePoints);
  const amount = sp.hanging ? 0 : pad ? 23 : sp.needles;
  const needles = sp.hook ? fan(sp, r) : amount === 0 ? []
    : range(0, amount - 1).map((i) => {
        const k = seed + i;
        const a = (g.TAU * i) / amount + 0.23 * g.random(i) + 0.0011 * s.asymmetry * organic.signed(k);
        const snapped = v === 2 && g.random(k + 39) < s.imperfections * 0.0035;
        const full = pad ? r * (0.6 + 0.68 * g.random(i + 8)) : sp.length * (0.61 + 0.43 * g.random(i + 8));
        const reach = full * (1.0 + s.shapeVariation * 0.0025 * organic.signed(k + 42)) * (snapped ? 0.38 : 1.0);
        const thin = pad ? 0.088 * r : sp.id === 'red-headed' ? full * 0.016 : full * (amount >= 12 ? 0.022 : 0.044);
        const out = pad ? 0.71 * r : sp.wool != null ? reach * 0.74 : reach;
        const y = pad ? reach : sp.id === 'red-headed' ? reach * 0.54 : reach * ((nipple || amount > 10 ? 0.15 : 0.36) + 0.26 * g.random(i + 6));
        return g.stalk([g.radial(a, r * 0.29, r * 0.34), g.radial(a + 0.06, out * 0.56, y * 0.72 + r * 0.5), g.radial(a, out, y + r * 0.44)],
          [thin, thin * 0.68, thin * (snapped ? 0.48 : 0.043)], 3, mul(sp.rim, 0.69),
          sp.id === 'red-headed' ? [0.94, 0.77, 0.48] : mul(p.mix(sp.rim, p.CREAM, 0.35), 0.96));
      });
  const central = sp.id === 'red-headed'
    ? range(0, 6).map((j) => {
        const a = j * 2.4, l = sp.length * (0.81 + 0.44 * g.random(j + 18));
        const col = j % 3 === 0 ? sp.rim : [0.96, 0.75, 0.43];
        return g.stalk([p.ZERO, g.radial(a, l * 0.44, l * 0.72), g.radial(a, l * 0.7, l)], [0.47, 0.24, 0.01], 3, mul(col, 0.51), col);
      })
    : sp.hook || sp.needles === 0 || nipple || sp.id === 'lace-cactus' ? []
    : range(0, 2).map((j) => {
        const a = j * 2.4, l = sp.length * (1.04 + 0.15 * j);
        const w = l * (amount > 10 ? 0.016 : 0.042);
        return g.stalk([p.ZERO, g.radial(a, l * 0.26, l * 0.57), g.radial(a, l * 0.41, l * 0.88), g.radial(a, l * 0.54, l * 1.12)],
          [w, w * 0.96, w * 0.56, w * 0.013], 5, mul(sp.rim, 0.57), sp.rim);
      });
  return g.merge([amount === 0 || pad ? g.velvet(base, 58, r * 0.41, r * 0.034) : base, ...needles, ...central]);
}
// Fit the fan between ribs and leave clearance for the next cushion
// downhill. Use the same jittered row spacing as the surface placements.
function fan_scale(sp, s, t, a, k, scale) {
  const here = profile(sp, s, t);
  const across = 2.0 * here[0] * Math.sin(Math.PI / s.ribs);
  const step = (0.89 * (1.0 + 0.14 * (g.random(k) - g.random(k - s.ribs)))) / (sp.rows + 0.35);
  const delta = sub(point(sp, s, t, a), point(sp, s, t - step, a));
  const along = Math.sqrt(delta[0] * delta[0] + delta[1] * delta[1] + delta[2] * delta[2]);
  return min(scale * 0.95, min(across / 1.37, along / 1.14) / sp.length);
}
function spots(sp, s) {
  const nipple = sp.habit === 'nipple';
  const pad = sp.habit === 'pad';
  const out = [];
  if (sp.hanging) {
    for (let i = 1; i <= 3; i++) for (const side of [-1, 1]) {
      const a = (Math.PI * side) / 2;
      const q = point(sp, s, i / 5.0 + 0.13, a);
      out.push({ m: p.scaled(q, a, -1.57, 0.62), base: p.scaled(q, a, -1.57, 0.62) });
    }
    return out;
  }
  for (let i = 0; i <= sp.rows - 1; i++)
    for (let j = 0; j <= s.ribs - 1; j++)
      for (let side = 0; side <= (pad ? 1 : 0); side++) {
        const k = i * s.ribs + j + s.seed;
        const u = (i + 0.79 + 0.14 * g.random(k)) / (sp.rows + 0.35);
        const t = pad ? 0.12 + 0.79 * u : nipple || sp.id === 'golden-tower' ? 0.032 + 0.963 * u : 0.035 + 0.89 * u;
        const a = pad ? side * Math.PI + Math.asin(1.88 * ((j + 0.26 + 0.48 * (i % 2)) / s.ribs - 0.5)) : (g.TAU * (j + (nipple ? i * 0.57 : 0.0))) / s.ribs;
        const q = point(sp, s, t, a);
        const angles = pad ? [0.0, 0.0] : frame(sp, s, t, a);
        const pitch = pad ? -1.57 : angles[1];
        const yaw = pad ? side * Math.PI + 0.21 * (a - side * Math.PI) : angles[0];
        const scale = (0.85 + 0.27 * g.random(k + 5)) * (1.0 - 0.49 * u ** 6.0);
        const f = sp.hook ? fan_scale(sp, s, t, a, k, scale) : scale;
        const dir = g.radial(yaw, -Math.sin(pitch), Math.cos(pitch));
        // Seat the spine cushion just under the top of the fleshy tubercle.
        const end = nipple ? add(q, mul(dir, sp.radius * (sp.id === 'red-headed' ? 0.207 : 0.194) * f)) : q;
        out.push({ m: p.scaled(end, yaw, pitch, f), base: p.scaled(q, yaw, pitch, f) });
      }
  return out;
}
function cluster(sp, s) {
  const pad = sp.habit === 'pad';
  return range(0, s.stems - 1).map((i) => {
    const k = s.seed + i * 173;
    const a = sp.hanging ? (g.TAU * (i + 0.14 * g.random(k))) / s.stems : i === 0 ? 0.0 : pad ? i * 2.4 + 0.36 * g.random(k) : layout.offset(s, i);
    const f = i === 0 ? 1.0 : (sp.habit === 'nipple' || pad ? 0.79 : 0.59) + s.leafVariation * 0.005 * (g.random(k + 3) - 0.49);
    const r = i === 0 ? 0.0 : s.spread * (0.88 + 0.23 * g.random(k + 7)) * (i > 6 ? 1.46 : 1.0);
    const tilt = sp.hanging ? -0.21 - 0.25 * g.random(k + 11) : i === 0 ? -0.015 : -(0.035 + g.random(k + 11) * (pad ? 0.46 : 0.17));
    return p.scaled(g.radial(a, sp.hanging ? s.spread * 0.72 : pad ? r * 0.29 : layout.reach(r * 0.91, sp.radius * s.leafSize * 0.01 * (1 + f) * (i > 6 ? 1.57 : 1.0)), 0.0), a, tilt, f);
  });
}
function children(sp, s, parents, forms) {
  const out = [];
  parents.forEach((base, i) => {
    for (let j = 0; j <= (i % 2 === 0 ? 1 : 0); j++) {
      const a = j === 0 ? 1.57 : -1.57;
      const k = s.seed + i * 87 + j;
      const q = mul(point(sp, forms[i % forms.length], 0.744 + 0.058 * g.random(k), a), 0.975);
      const tilt = j === 0 ? -0.49 : -0.53;
      const branch = p.scaled(q, a, tilt - 0.23 * g.random(k + 2), 0.59 + 0.31 * g.random(k + 7));
      out.push(tr.multiply(base, tr.multiply(branch, g.pose(p.ZERO, -a + 0.56 * (g.random(k + 9) - 0.5)))));
    }
  });
  return out;
}
// Echinopsis tubes arch out through the spines, then turn up into the flower.
// Pick scale bases from the swept tube itself to keep the fine hairs attached.
function long_tube(sp, q, pos, dir, a, r) {
  const pts = range(0, 16).map((j) => g.cubic(sub(q, g.radial(a, 0.6 * r, 0.0)), add(q, g.radial(a, 5 * r, 0.73 * r)), sub(pos, mul(dir, 5 * r)), pos, j / 16.0));
  const skin = g.stalk([...pts, add(pos, mul(dir, r * 0.54))],
    range(0, 17).map((j) => {
      const t = j / 17.0;
      return r * (0.68 + 0.29 * (1 - t) ** 4.0 + 0.94 * t ** 5.0);
    }), 14, sp.skin, p.mix(sp.skin, sp.flower, 0.61));
  const scales = [];
  for (let i = 1; i <= 15; i++)
    for (let j = 0; j <= 2; j++) {
      const k = (15 * i + ((i * 5 + j * 4) % 14)) * 3;
      const root = [0, 1, 2].map((c) => skin.positions[k + c]);
      const normal = [0, 1, 2].map((c) => skin.normals[k + c]);
      const axis = sub(pts[i + 1], pts[i]);
      const end = add(add(root, mul(normal, r * 0.56)), mul(axis, 1.31));
      scales.push(g.stalk([sub(root, mul(normal, r * 0.08)), add(p.mix(root, end, 0.54), mul(normal, r * 0.11)), end], [r * 0.16, r * 0.12, r * 0.012], 5, sp.skin, [0.55, 0.26, 0.19]));
    }
  return g.merge([g.velvet(skin, 740, r * 0.42, r * 0.009), ...scales]);
}
// The prickly pear pericarpel is swollen and bears tiny bristled areoles.
function ovary(sp, q, pos, dir, r) {
  const path = range(0, 10).map((i) => p.mix(sub(q, mul(dir, 0.76 * r)), add(pos, mul(mul(dir, 0.32), r)), i * 0.1));
  const fruit = g.stalk(path, range(0, 10).map((i) => r * (0.72 + 0.98 * Math.sin(i * 0.1 * 2.8))), 12, mul(sp.skin, 0.74), p.mix(sp.skin, sp.flower, 0.22));
  const dots = [];
  for (let i = 2; i <= 8; i++)
    for (let j = 0; j <= 3; j++) {
      const k = 3 * (i * 13 + ((i * 5 + j * 3) % 12));
      const pt = [0, 1, 2].map((c) => fruit.positions[k + c]);
      const n = [0, 1, 2].map((c) => fruit.normals[k + c]);
      dots.push(g.stalk([sub(pt, mul(n, 0.056 * r)), add(pt, mul(n, 0.12 * r)), add(add(pt, mul(n, 0.23 * r)), mul(dir, 0.27 * r))],
        [0.17 * r, 0.11 * r, 0.012 * r], 6, mul(sp.rim, 0.72), mul(sp.rim, 0.96)));
    }
  return g.merge([fruit, ...dots]);
}
function flowers(sp, s, parents, forms, offset) {
  const pad = sp.habit === 'pad';
  const ring = sp.habit === 'nipple' || sp.wool != null;
  const n = sp.hanging ? min(4, parents.length) : sp.genus === 'Ariocarpus' ? 1 : ring ? 8 : sp.tube != null || ['sand-dollar', 'bishops-cap', 'monks-hood'].includes(sp.id) ? 2 : 4;
  const items = range(0, n - 1).map((i) => {
    const k = s.seed + i * 89;
    const a = pad ? (i % 2 === 0 ? -1.57 : 1.57) : (sp.tube != null ? 1.32 : 0.36) + i * 2.4;
    const idx = pad ? i % parents.length : i === 0 || ring ? 0 : i % parents.length;
    const t = sp.wool != null ? 0.846 : sp.tube != null ? 0.68 : pad ? 0.919 : ring ? 0.77 : 0.82 + 0.085 * g.random(k);
    const q = point(sp, forms[(idx + offset) % forms.length], t, a);
    const stage = i === 0 || i === 4 || i === 6 ? 0 : i === 1 || i === 5 ? 2 : i === 2 || i === 7 ? 1 : 3;
    const lenScale = stage === 2 ? 0.44 : stage === 1 ? 0.77 : 1.0;
    const diameter = sp.bloom * s.size * 0.01 * lenScale;
    const tilt = sp.hanging ? 0.19 : sp.tube != null ? 0.58 : pad ? 0.5 : 0.16 + 0.41 * g.random(k + 8);
    const dir = g.radial(a, Math.sin(tilt), Math.cos(tilt));
    const reach = sp.tube != null ? sp.tube * lenScale : diameter * (pad ? 0.3 : sp.wool != null ? 0.65 : ring ? 0.82 : 0.14);
    const pos = sp.tube != null ? add(q, g.radial(a, 0.85 * reach, 0.56 * reach)) : add(q, mul(dir, reach));
    const m = p.scaled(pos, a, -tilt, diameter * 0.01);
    const r = diameter * (pad ? 0.135 : 0.09);
    const tube = pad ? ovary(sp, q, pos, dir, r)
      : sp.tube != null ? long_tube(sp, q, pos, dir, a, r)
      : g.stalk([sub(q, mul(dir, 0.51 * r)), p.mix(q, pos, 0.51), pos, add(pos, mul(dir, 0.36 * r))], [1.22 * r, r * 0.78, r * 1.18, r * 1.1], 9, sp.skin, p.mix(sp.skin, sp.flower, 0.29));
    return { stage, m: tr.multiply(parents[idx], m), tube: p.group('floral-tube-' + String(i), tube, [parents[idx]]) };
  });
  return [...items.map((item) => item.tube), ...bloom.groups(sp, s, items)];
}
// Each new joint grows from the shoulder of a specific parent segment.
// Reuse the parent skin profile to keep the insertion attached as girth changes.
function forks(sp, s, parents, forms, offset, depth) {
  const out = [];
  parents.forEach((base, i) => {
    const last = depth === 1 || g.random(s.seed + 83 * i + 541 * depth) < 0.58 ? 1 : 0;
    for (let j = 0; j <= last; j++) {
      const k = s.seed + 83 * i + 541 * depth, a = i * 2.4 + j * 3.14 + 0.49 * g.random(k + j + 7);
      const q = point(sp, forms[(i + offset) % forms.length], 0.76 + 0.14 * g.random(k + j + 11), a);
      const angle = j === 0 ? -0.21 : -0.87 + 0.26 * g.random(k + 5);
      const scale = 0.78 + 0.23 * g.random(k + j + 28);
      out.push(tr.multiply(base, p.scaled(mul(q, 0.98), a, angle, scale)));
    }
  });
  return out;
}
const hanging_joints = (sp, s, parents, forms, offset) => parents.map((base, i) => {
  const k = s.seed + offset * 71 + i * 97;
  const q = point(sp, forms[(i + offset) % forms.length], 0.954, 0.0);
  const joint = p.scaled(q, 0.54 * g.random(k) - 0.27, -0.54 - 0.15 * g.random(k + 2), 0.84 + 0.16 * g.random(k + 7));
  return tr.multiply(base, joint);
});
export function build(sp, s) {
  const roots = cluster(sp, s);
  const pad = sp.habit === 'pad';
  const n = organic.active(s) ? min(4, roots.length + (pad ? 2 : 0)) : 1;
  const forms = range(0, n - 1).map((i) => body(sp, s, i));
  const first = sp.hanging ? hanging_joints(sp, s, roots, forms, 0) : sp.jointed ? forks(sp, s, roots, forms, 0, 1) : [];
  const second = sp.jointed ? forks(sp, s, first, forms, roots.length, 2) : [];
  const main = [...roots, ...first, ...second];
  const joints = sp.hanging ? hanging_joints(sp, s, first, forms, roots.length) : pad ? children(sp, s, roots, forms)
    : sp.jointed ? forks(sp, s, second, forms, roots.length + first.length, 3) : [];
  const bodies = [...main, ...joints];
  const skins = forms.map((form, i) => ({
    ...skin(sp, form), kind: organic.variant('succulent-stem', i), organ: 'succulent-stem',
    matrices: bodies.filter((b, j) => j % n === i),
  }));
  const sites = forms.map((form) => spots(sp, form));
  const cushions = bodies.flatMap((b, i) => sites[i % n].map((item) => tr.multiply(b, item.m)));
  const fans = sp.hook || (sp.needles === 0 && !pad) || !organic.active(s) ? 1 : 3;
  const tufts = [];
  for (let i = 0; i <= fans - 1; i++) {
    const poses = cushions.filter((m, k) => Math.trunc(g.random(k + s.seed) * fans) === i);
    if (poses.length > 0) tufts.push({ kind: organic.variant('areole', i), organ: 'areole', mesh: tuft(sp, s, i), matrices: poses });
  }
  const hooks = sp.hook
    ? range(0, 3).map((v) => p.group('spine-hook-' + String(v), tongue(sp, v), cushions.filter((m, k) => Math.trunc(g.random(k + s.seed + 71) * 4) === v)))
    : [];
  const r0 = sp.radius * 0.158;
  const tubercles = sp.habit === 'nipple'
    ? [p.group('tubercle', p.ball(sp.skin, 8), bodies.flatMap((b, i) => sites[i % n].map((item) => tr.multiply(b, tr.multiply(item.base, g.pose(p.ZERO, 0.0, 0.0, r0, r0 * 1.37, r0))))))]
    : [];
  const summit = sp.wool == null && sp.habit !== 'nipple' && sp.id !== 'golden-tower' ? []
    : [p.group('crown-wool', g.velvet(p.ball(sp.wool != null ? [0.82, 0.68, 0.39] : mul(sp.rim, 0.84), 18), 1300, 0.44, 0.015),
        bodies.map((b, i) => tr.multiply(b, g.pose(point(sp, forms[i % n], 1.0, 0.0), 0.0, 0.0, sp.radius * 0.31, sp.radius * 0.063, sp.radius * 0.31))))];
  const flower = s.opening > 0 ? flowers(sp, s, pad || sp.jointed ? joints : roots, forms, pad || sp.jointed ? main.length : 0) : [];
  const focus = pad ? tr.point(joints[0], [0.0, 0.77 * s.height, 0.0]) : [0.0, s.height * 0.85, sp.radius * 0.29];
  return { groups: [...skins, ...tubercles, ...summit, ...tufts, ...hooks, ...flower], diameter: sp.radius * 1.32 * s.leafSize * 0.01, focus };
}
