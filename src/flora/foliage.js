// Port of flora/foliage.ls. Garden leaves, shoots and stems.
import * as bloom from './bloom_stage.js';
import * as growth from '../plant/clonal_growth.js';
import * as owners from '../botany/ownership.js';
import * as contact from './contact.js';
import * as layout from './placement.js';
import * as stages from './stages.js';
import * as ages from './leaf_stages.js';
import * as g from './geometry.js';
import * as necks from './pedicels.js';
import * as p from './petals.js';
import * as woodland from './woodland.js';
import { add, sub, mul, div, pow, max, min, sum, round, idiv, or, truthy } from '../lambda/core.js';

const norm2 = (v) => sum(mul(v, v));
const range = (a, b) => {
  const out = [];
  for (let i = a; i <= b; i++) out.push(i);
  return out;
};

// t travels along a midrib, d is the proportion of the half blade width.
function sample(sp, s, stage, t, v, phase) {
  const form = sp.outline;
  const d = Math.abs(v);
  const arc = max(0.0, Math.sin(Math.PI * t));
  const narrow = ['grass', 'sword', 'linear', 'strap'].includes(form);
  const lobe = form === 'split' ? 0.35 : form === 'lobed' ? 0.23 : 0.0;
  const teeth = sp.form === 'florist' && form !== 'lobed' ? 0.006 : ['rose', 'cherry', 'spoon'].includes(form) ? 0.066 : form === 'round' ? 0.071
    : ['ovate', 'heart', 'lobed', 'split'].includes(form) ? 0.043 : 0.009;
  const divided = ['bleeding-heart', 'dutchmans-breeches'].includes(sp.id);
  const lily = sp.genus === 'Lilium' || ['lily', 'lily-raceme', 'madonna-lily', 'tiger-lily'].includes(sp.id);
  const broad = form === 'paddle';
  const arcuate = form === 'arcuate';
  const rib = lily ? Math.cos(18.0 * v + 1.8 * t) : broad ? Math.cos(g.TAU * (29.0 * t - 1.48 * d - 0.37 * d * d))
    : Math.cos(g.TAU * (7.0 * t - 0.82 * d - 0.56 * d * d));
  const cleft = lobe * (1.0 + Math.sin(22.0 * t + 0.55 * v + phase)) ** 2.0 * 0.42;
  const margin = 1.0 + teeth * Math.sin(t * (form === 'round' ? 52.0 : 139.0) + v * 1.4);
  const taper = arcuate ? arc ** 0.66 * (1.41 - 0.80 * t)
    : form === 'paddle' ? arc ** 0.51 * (0.81 + 0.46 * t)
    : form === 'spoon' ? arc ** 0.52 * (0.26 + 1.13 * t)
    : form === 'tulip' ? (0.36 + 0.64 * arc ** 0.73) * (1.0 - t ** 4.0)
    : form === 'orchid' ? arc ** 0.41 * (0.71 + 0.46 * t)
    : form === 'arrow' ? arc ** 0.46 * (1.53 - 1.21 * t)
    : narrow ? (1.0 - t ** (form === 'sword' ? 2.4 : 6.0)) ** 0.73
    : ['heart', 'round'].includes(form) ? arc ** 0.52 * (1.27 - 0.57 * t)
    : form === 'lance' ? arc ** 0.82 * (1.25 - 0.49 * t)
    : arc ** 0.65 * (1.12 - 0.25 * t);
  const lobing = divided ? 0.41 * (0.5 + 0.5 * Math.cos(19 * t + 0.36 * v + 0.21 * phase)) ** 2.0 : cleft;
  const w = 0.005 + 0.5 * taper * (1.0 - lobing) * (divided ? 0.58 + 0.86 * t : 1.0) * margin;
  const scallop = divided ? 0.21 * d * arc * (0.46 - lobing) - 0.16 * d * d * t : lobe * 0.29 * d * (Math.sin(22.0 * t + 0.55 * v + phase - 1.05) - 0.55) * arc;
  const q = form === 'arrow' ? 0.46 * d * d * (1.0 - t) ** 3.0 * (1.0 - Math.exp(-27.0 * t))
    : form === 'heart' || form === 'round' ? 0.21 * d * d * (1.0 - t) ** 4.0 * (1.0 - Math.exp(-42.0 * t)) : 0.0;
  const curl = form === 'sword' ? 0.075 : narrow ? 0.215 : 0.24;
  const grain = Math.sin(39.0 * t + phase) * Math.cos(17.0 * v + t * 5.0);
  // On a broad trillium blade the two pairs of lateral veins start at the
  // heel, bow out beside the midrib and converge towards the tip.
  const vein = arcuate ? (0.5 + 0.5 * Math.cos(4.7 * Math.PI * d * (1.0 + 0.27 * t))) ** 8.0
    : narrow ? 0.0 : (0.5 + 0.5 * rib) ** 6.0;
  const relief = narrow ? 0.004 * d : 0.071 * d - 0.09 * d * d - 0.012 * vein + 0.009 * grain;
  const green = sp.green != null ? sp.green : sp.id === 'lisianthus' ? [0.35, 0.53, 0.45]
    : sp.layout === 'orchid' || sp.id === 'anthurium' ? [0.14, 0.37, 0.19]
    : ['king-protea', 'banksia', 'pincushion-protea'].includes(sp.id) ? [0.29, 0.44, 0.29]
    : divided ? [0.245, 0.47, 0.33] : lily ? [0.176, 0.417, 0.18]
    : sp.id === 'bird-of-paradise' ? [0.17, 0.385, 0.31]
    : sp.collection === 'singapore' || form === 'paddle' ? [0.14, 0.405, 0.175]
    : sp.id === 'lavender' ? [0.38, 0.51, 0.35]
    : form === 'tulip' || sp.id === 'allium' ? [0.26, 0.48, 0.31]
    : ['rose', 'orchid', 'arrow', 'cherry'].includes(form) ? [0.136, 0.375, 0.178]
    : form === 'gloss' ? [0.124, 0.33, 0.147] : narrow ? [0.26, 0.49, 0.275]
    : ['peony', 'bleeding-heart', 'anemone'].includes(sp.id) ? [0.225, 0.444, 0.219] : [0.285, 0.51, 0.14];
  const line = lily ? 0.14 : broad ? 0.34 : form === 'grass' ? 0.46 : narrow ? 0.07 : 0.23;
  const c = add(mul(green, 0.79 + 0.17 * t + 0.071 * grain + 0.09 * Math.sin(phase)), mul([0.91, 0.91, 0.56], line * (1.0 - d) ** 10.0 + 0.067 * vein));
  const ribHeight = narrow ? 0.004 * Math.cos(20 * v) : 0.029 * (1 - d) ** 9.0;
  const bladeY = lily ? 0.087 * arc - 0.31 * t * t + arc * (0.037 * d * d + 0.019 * v * Math.sin(4 * t + phase))
    : 0.044 * arc - (broad ? 0.132 : curl * 0.84) * t * t +
      arc * (ribHeight + 0.56 * relief + 0.043 * v * Math.sin(4 * t + phase) + 0.015 * d * d * Math.sin(14 * t + v * 3 + phase));
  const fork = 0.5 + 0.5 * Math.cos(82 * v + 15 * t + 1.5 * Math.sin(47 * t));
  const rgb = add(mul(c, 0.83 + 0.108 * arc + 0.037 * fork), mul([0.04, 0.04, 0.019], 0.55 * vein + fork ** 9.0));
  // Carry the petiole into the midrib. A shared leaflet node needs a
  // small radial clearance, whereas basal straps emerge at soil level.
  const basal = sp.habit === 'basal';
  const shared = ['palm', 'trifoliate', 'compound', 'feather'].includes(sp.habit) || divided;
  const r = min(1.0, t / (narrow ? 0.093 : 0.16));
  const neck = r * r * (3.0 - 2.0 * r);
  const foot = basal ? 0.0 : shared ? 0.0022 : 0.00065;
  const heel = basal ? min(sp.width * (narrow ? 0.23 : 0.095), (0.28 * s.spread) / s.leaves)
    : shared ? min(0.07 * sp.width, sp.blade * (0.0004 + 0.21 * t))
    : min(0.13 * sp.width, sp.blade * (0.0057 + 0.28 * t));
  const side = (w * v + 0.095 * arc * Math.sin(4.0 * t + phase)) * sp.width * neck + v * heel * (1 - neck);
  const ribY = bladeY * sp.blade * neck + heel * (1 - neck) * (basal ? 0.0 : 0.19 - 0.27 * d * d);
  const turn = sp.leafCurl != null ? sp.leafCurl * t ** 6.0 : 0.0;
  return ages.point(s, stage, t, d, sp.width, sp.blade,
    [side, ribY - turn * sp.blade, (t + (scallop - q) * neck + foot * (1 - t) - 0.85 * turn * t * t) * sp.blade], rgb);
}
function pad(sp, s, stage, u, v) {
  const lotus = sp.outline === 'shield';
  const a = v * (lotus ? 6.283185 : 5.86);
  const r = 0.002 + u * (0.5 + 0.017 * Math.sin(13 * a));
  const y = lotus ? 0.14 * u * u + 0.041 * u * Math.sin(6 * a) : 0.025 * u * Math.sin(3 * a);
  const vein = (0.5 + 0.5 * Math.cos(18 * a)) ** 10.0;
  const shade = mul([0.19, 0.46, 0.26], 0.84 + 0.12 * u + 0.18 * vein);
  const pos = g.radial(a, r * sp.width, y * sp.width);
  return ages.point(s, stage, u, 0.0, sp.width, sp.blade, pos, shade);
}
// The outer notch in a sorrel leaflet lies on the midrib. Both halves fold
// upward from that rib and meet at the same petiole tip.
function obcordate(sp, s, stage, t, v) {
  const d = Math.abs(v);
  const notch = 0.19 * Math.exp(-14 * d * d);
  const length = t * (1.0 - t ** 3.0 * (notch + 0.36 * d ** 4.0));
  const breadth = t ** 0.85 * (1.44 - 0.54 * t * t);
  const crease = (1 - d) ** 14.0;
  const vein = (0.5 + 0.5 * Math.cos(36 * t - 8 * d)) ** 5.0;
  const c = add(mul(sp.green, 0.89 + 0.08 * t + 0.082 * vein), mul([0.16, 0.17, 0.09], crease));
  const pt = [v * sp.width * (0.001 + 0.5 * breadth), sp.blade * t * (0.21 * d - 0.17 * t + 0.016 * vein), sp.blade * (0.003 + length)];
  return ages.point(s, stage, t, d, sp.width, sp.blade, pt, c);
}
export function sheet(sp, s, i, leaflet = false) {
  const herb = sp.collection === 'wildflowers' && sp.count >= 4;
  const rows = leaflet || herb ? 36 : 68;
  const cols = leaflet ? 10 : sp.outline === 'paddle' ? 32 : sp.width < 18 ? 6 : herb ? 12 : 22;
  const points = [];
  if (['floating', 'shield'].includes(sp.outline)) {
    for (let u = 0; u <= 24; u++) for (let v = 0; v <= 86; v++) points.push(pad(sp, s, i, u / 24.0, v / 86.0));
    return g.grid(24, 86, false, points);
  }
  if (sp.form === 'bloodroot') return woodland.bloodroot_leaf(sp, s);
  if (sp.outline === 'obcordate') {
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) points.push(obcordate(sp, s, i, r / rows, (2.0 * c) / cols - 1.0));
    return g.grid(rows, cols, false, points);
  }
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) points.push(sample(sp, s, i, r / rows, (2.0 * c) / cols - 1.0, 1.5 + i * 3.7));
  return g.grid(rows, cols, false, points);
}
export function axis(sp, s, i, phase = null) {
  const k = s.seed * 101 + i * 79;
  const a = sp.layout === 'orchid' ? (i % 2 === 0 ? -1.18 : 1.24) + 0.64 * Math.sin(i * 3.51)
    : sp.id === 'orchid' ? (i % 2 === 0 ? -1.35 : 1.36) + 0.8 * (g.random(k) - 0.5) + i * 0.31
    : sp.id === 'lily-raceme' ? (i === 0 ? -1.43 : 1.54 + (i - 1) * 2.4)
    : i === 0 ? 0.0
    : owners.preset(sp.id)?.owner === 'flora' ? growth.offset(s.seed, i, s.stems, s.stems - 1, 0.6, s.shapeVariation * 0.01)
    : ((i - 1) * g.TAU) / max(1, s.stems - 1) + 0.6 + 0.38 * g.random(k);
  const h = s.height * (i === 0 ? 1.0 : 0.68 + 0.28 * g.random(k + 1));
  const radial = s.spread * (sp.id === 'lily-raceme' && i === 0 && s.stems > 1 ? 0.67 : i === 0 && sp.id !== 'orchid' ? 0.075 : 0.77 + 0.34 * g.random(k + 2));
  const r = i === 0 || sp.form === 'spray' || (sp.layout != null && sp.layout !== 'solo') ? radial : layout.reach(radial, sp.diameter * s.size * 0.009);
  return {
    a, h, r, k, id: sp.id, curved: sp.mount === 'curved', twining: sp.twining, dry: bloom.season(s), uprightShoots: sp.uprightShoots,
    cut: sp.form === 'florist' && s.preparation !== 0,
    spray: sp.layout === 'orchid' ? (sp.id === 'oncidium' ? 0.4 : 0.24) : null,
    fan: (i === 0 ? 1.38 : Math.sin(a) > 0 ? 1.68 : -1.36) + 0.32 * Math.sin(2.7 * i) + 0.19 * (g.random(k + 6) - 0.5),
    archLength: (0.68 + 0.08 * g.random(k + 7)) * s.height,
    hook: ['iceland-poppy', 'blue-poppy'].includes(sp.id) && (phase || stages.stage(s.seed, i, s.stems)) === 'bud',
    tree: sp.layout === 'wood' || ['angel-trumpet', 'golden-chain', 'wisteria', 'frangipani', 'southern-magnolia', 'lilac'].includes(sp.id),
    base: s.height * 0.31,
  };
}
// A single path through the leafy part of the stem and the naked raceme.
// Match the first handle to the shoot below the bend.
function heart_axis(ax, t) {
  const d = g.radial(ax.a, ax.r * 0.85, ax.h * 0.84);
  const foot = g.radial(ax.a, ax.r * 0.11, 0.0);
  const shoulder = add(foot, d);
  const span = ax.archLength;
  const u = (t - 0.64) / 0.36;
  if (t <= 0.64) return add(add(foot, mul(d, t / 0.64)), g.radial(ax.a + 0.8, ax.h * 0.028 * Math.sin((Math.PI * t) / 0.64) ** 2.0, 0.0));
  return g.cubic(shoulder, add(shoulder, mul(d, 0.37)), add(shoulder, g.radial(ax.fan, span * 0.66, span * 0.37)),
    add(shoulder, g.radial(ax.fan, span, span * 0.11)), u);
}
function shoot(ax, t) {
  const arch = ax.id === 'orchid' || ax.id === 'bluebell';
  const bend = ax.id === 'orchid' ? 0.71 : 0.31;
  const reach = ax.cut === true ? ax.r * (0.061 + 0.939 * t * t) : ax.r * (0.14 + 0.86 * t + 0.10 * Math.sin(3.5 * t));
  // Keep the bases spread out when a colony has erect shoots.
  if (truthy(ax.raceme)) return g.radial(ax.a, ax.r * (0.12 * t + 0.88 * t ** 2.6), ax.h * (1.14 * t - 0.24 * t ** 6));
  if (truthy(ax.uprightShoots)) return add(g.radial(ax.a, ax.r * (0.89 + 0.11 * t), ax.h * t),
    g.radial(ax.a + 1.2, 0.022 * ax.h * Math.sin(Math.PI * t), 0));
  if (ax.twining) return add(g.radial(ax.a, reach, ax.h * t), g.radial(ax.a + t * 15.7, ax.h * 0.046 * Math.sin(1.57 * t), 0.0));
  if (ax.id === 'bleeding-heart') return heart_axis(ax, t);
  if (ax.id === 'snowdrop' || ax.id === 'iceland-poppy' || ax.id === 'blue-poppy' || ax.id === 'daffodil') {
    const hook = ax.id === 'snowdrop' ? 0.19 : ax.id === 'daffodil' ? 0.13 : ax.hook ? 0.14 : 0.0;
    const u = max(0.0, (t - 0.81) / 0.19);
    const turn = ax.id === 'daffodil' ? 1.74 : 2.98;
    return g.radial(ax.a, reach + ax.h * hook * (1 - Math.cos(u * turn)) * 0.5, ax.h * (t + hook * (Math.sin(u * turn) / turn - u)));
  }
  if (ax.spray != null) return g.radial(ax.a, reach + ax.h * ax.spray * t ** 3.4, ax.h * (1.08 * t - 0.11 * t ** 5.0));
  if (arch) return g.radial(ax.a, reach + ax.h * bend * t ** 3.0, ax.h * (1.31 * t - 0.42 * t ** 5.0));
  if (ax.id === 'cherry' || ax.tree)
    return add(add(g.radial(ax.a + 0.16 * Math.sin(6 * t), ax.r * t ** 0.79, ax.base + (ax.h - ax.base) * t), [0.0, 0.0, ax.base * 0.064]),
      g.radial(ax.a + 1.2, ax.h * 0.017 * Math.sin(t * 11), 0.0));
  return g.radial(ax.a + 0.16 * Math.sin(5.2 * t), reach, ax.h * t);
}
// The bend starts above the last fork and ends along the flower's +Y.
// For a pedicel, include some free stem below its old base in the curve.
// Map that base to a ring so leaves and bracts follow the new centreline.
function terminal(ax, t0, pos, dir, length = 0.0, gauge = null) {
  const base = shoot(ax, t0);
  const incoming = sub(base, shoot(ax, t0 - 0.002));
  const tangent = div(incoming, Math.sqrt(norm2(incoming)));
  const curve = ax.curved && gauge == null ? necks.arc(base, tangent, pos, dir) : g.terminal_curve(base, tangent, pos, dir);
  const run = Math.sqrt(sum(pow(sub(shoot(ax, 1.0), base), 2)));
  const steps = ax.curved ? (sum(mul(tangent, dir)) < -0.8 && gauge != null ? 72 : sum(mul(tangent, dir)) < 0.45 ? 40 : 24)
    : sum(mul(tangent, dir)) < (gauge == null ? 0.75 : 0.1) ? 36 : 20;
  const node = round((steps * run) / (run + length)) / steps;
  const tip = {
    t0, base, node, pos, axis: dir, r: gauge, steps,
    first: curve.first, last: curve.last,
    over: gauge == null ? 0.0 : min(0.065 * length, 0.83 * gauge),
  };
  return { ...ax, tip };
}
// Drooping starts below the flower. Integrate an arc of the free
// stem's length to find its endpoint, then use the same tangent and
// start ring in direct() so the flower stays seated on the curved neck.
export const neck_start = (wilt) => 0.87 - 0.093 * wilt;
export function neck(ax, yaw, pitch, wilt) {
  const t0 = neck_start(wilt);
  const tip = shoot(ax, 1.0);
  const base = shoot(ax, t0);
  const run = Math.sqrt(sum(pow(sub(tip, base), 2)));
  const end = add(base, g.radial(yaw, run * (1 - Math.cos(pitch)) / pitch, run * Math.sin(pitch) / pitch));
  return p.mix(tip, end, wilt);
}
export function curved_end(ax, start, yaw, pitch) {
  const base = shoot(ax, start);
  const incoming = necks.unit(sub(base, shoot(ax, start - 0.002)));
  const dir = g.radial(yaw, Math.sin(pitch), Math.cos(pitch));
  const delta = sub(shoot(ax, 1.0), base);
  return necks.arc_end(base, incoming, dir, Math.sqrt(sum(mul(delta, delta))));
}
export function direct(ax, m, t0 = 0.87) {
  const dir = m.slice(4, 7);
  return terminal(ax, t0, m.slice(12, 15), div(dir, Math.sqrt(norm2(dir))));
}
const tip_at = (tip, u) => g.cubic(tip.base, tip.first, tip.last, tip.pos, u);
export function at(ax, t) {
  const tip = ax.tip;
  if (tip == null || t <= tip.t0) return shoot(ax, t);
  return tip_at(tip, (tip.node * (t - tip.t0)) / (1.0 - tip.t0));
}
// Sites are ordered from base to apex on each axis. A shared apex (umbel,
// whorl) or a side shoot has no single continuation.
export function pedicels(axes, sites, color) {
  const n = idiv(sites.length, axes.length);
  const single = n > 1 && sites[n - 1].node === 1.0 && sites[n - 2].node < 1.0;
  const stems = !single ? axes : axes.map((ax, j) => {
    const k = (j + 1) * n - 1, q = sites[k];
    const length = Math.sqrt(sum(pow(sub(q.pos, q.root), 2)));
    const t0 = max(sites[k - 1].node, 1.0 - min(0.12, (0.85 * length) / ax.h));
    return terminal(ax, t0, q.pos, q.dir, length, q.gauge);
  });
  const wilt = axes[0].dry || 0.0;
  const pigment = p.mix(color, [0.54, 0.40, 0.142], wilt);
  const branches = [];
  sites.forEach((q, i) => {
    if (!single || i % n !== n - 1)
      branches.push(q.parentDir != null ? necks.lateral(q, pigment) : g.pedicel(q.root, q.pos, q.dir, q.gauge, pigment, q.steps, q.arch));
  });
  const bracts = sites[0].bract == null ? [] : [p.lily_bracts(sites.map((q, i) =>
    (single && i % n === n - 1 ? { ...q, bract: contact.moved(q.bract, at(stems[idiv(i, n)], 1.0)) } : q)), wilt)];
  return { axes: stems, branches, bracts };
}
export function stem(sp, ax) {
  const bark = ['peony', 'camellia', 'hibiscus', 'hydrangea'].includes(sp.id);
  const heart = sp.id === 'bleeding-heart';
  const steps = heart ? 75 : ['daffodil', 'snowdrop', 'blue-poppy', 'iceland-poppy'].includes(sp.id) ? 76 : ax.tree || sp.id === 'cherry' || sp.id === 'orchid' ? 44 : 28;
  const color = ax.tree || sp.id === 'cherry' ? [0.34, 0.19, 0.13] : bark ? [0.34, 0.33, 0.133] : [0.331, 0.483, 0.165];
  const fade = ax.dry || 0.0;
  const silver = sp.form === 'edelweiss' || truthy(sp.silverStem);
  const healthy = silver ? mul(sp.green, 0.83) : sp.form === 'crocus' ? [0.67, 0.71, 0.55] : heart ? [0.38, 0.48, 0.29] : mul(color, 0.81);
  const green = silver ? mul(sp.green, 1.15) : sp.form === 'crocus' ? sp.base : heart ? [0.61, 0.325, 0.254] : ax.tree || sp.id === 'cherry' ? [0.43, 0.284, 0.128] : [0.41, 0.552, 0.195];
  const base = p.mix(healthy, [0.36, 0.26, 0.10], fade);
  const pigment = p.mix(green, [0.62, 0.46, 0.17], fade);
  const tip = ax.tip;
  const stop = tip == null ? 1.0 : tip.t0;
  const gauge = ax.curved ? necks.gauge(sp) : sp.gauge;
  // Finish narrowing before the first lateral or the terminal arc.
  const high = ['spike', 'panicle', 'tiers', 'fork'].includes(sp.layout) ? or(sp.axisStart, 0.55) : stop;
  const radii = range(0, steps).map((j) => {
    const u = (stop * j) / steps, v = min(1.0, u / high);
    const width = gauge === sp.gauge ? gauge : p.mix(sp.gauge, gauge, v * v * (3 - 2 * v));
    return width * (heart ? 1.24 - 0.64 * u - 0.42 * u ** 6.0 : 1.19 - 0.52 * u - 0.13 * u * u);
  });
  const path = range(0, steps).map((j) => shoot(ax, (stop * j) / steps));
  if (tip == null && ax.curved && sp.layout === 'tiers') return necks.sweep(path, radii, 10, base, pigment, false, steps);
  if (tip == null) return g.stalk(path, radii, 10, base, pigment);
  // One sweep, with a short flared collar inside the receptacle when
  // the end flower has its own pedicel.
  // Direct mounts have no collar. Sample closer to the tip so the final
  // segment follows the head even for a flower facing sideways.
  const samples = range(0, tip.steps).map((i) => {
    const t = i / tip.steps;
    return tip.r == null && !ax.curved ? t * (1.6 - 0.6 * t) : t;
  });
  const curve = samples.map((u) => tip_at(tip, u));
  const limit = g.bend_radius(curve);
  const r0 = min(radii[steps], limit);
  const r = tip.r == null ? null : min(tip.r, limit / 1.17);
  const widths = samples.map((u) => (r == null ? p.mix(r0, min(0.54 * gauge, limit), u)
    : p.mix(r0, 0.63 * r, u * u * (3 - 2 * u)) + 0.51 * r * u ** 9.0));
  const points = [...path.slice(0, steps), ...curve, ...(r == null ? [] : [add(tip.pos, mul(tip.axis, tip.over))])];
  const sizes = [...radii.slice(0, steps), ...widths, ...(r == null ? [] : [1.17 * r])];
  return ax.curved ? necks.sweep(points, sizes, 10, base, pigment, r != null, r == null ? 0 : steps)
    : g.stalk(points, sizes, 10, base, pigment);
}
function unit(sp, s, a, pos, inclination, k, scale, rank, target = null) {
  const stage = rank >= 0.32 && rank <= 0.55 ? 0 : ages.phase(k, rank);
  const size = s.leafSize * 0.01 * scale * ages.scale(s, k, stage);
  const length = sp.blade * size;
  const feather = sp.habit === 'feather';
  const divided = ['bleeding-heart', 'dutchmans-breeches'].includes(sp.id);
  const compound = sp.habit === 'compound' || feather;
  const rose = compound && sp.outline === 'rose' && sp.id !== 'astilbe';
  const basal = sp.habit === 'basal';
  const petiole = sp.outline === 'arcuate' || truthy(sp.sessile) ? 0.028 : sp.outline === 'floating' ? 1.28 : sp.outline === 'shield' ? 1.66
    : sp.id === 'bird-of-paradise' || sp.habit === 'palm' ? 1.09
    : rose ? 1.37 : sp.id === 'wisteria' ? 1.72 : divided ? 1.14 : ['calla', 'anthurium'].includes(sp.id) ? 1.26
    : sp.form != null && ['tulip', 'lance', 'spoon'].includes(sp.outline) ? 0.027 : compound ? 0.83 : sp.habit === 'rosette' ? 0.39 : sp.habit === 'paired' ? 0.14 : 0.32;
  // Reserve ground clearance for the drooping tip of a low leaf. Estimate
  // the drop in blade lengths, including the age-dependent bend.
  const droop = ['lily', 'lily-raceme', 'tiger-lily', 'madonna-lily'].includes(sp.id) ? 0.31 : sp.outline === 'paddle' ? 0.132 : 0.204;
  const wilt = bloom.season(s);
  const sag = droop + 0.52 * wilt + (stage === 3 ? 0.087 * s.leafAge * 0.01 : 0.0);
  const floorAngle = wilt === 0 ? (sag + 0.029 - pos[1] / length) / (1 + petiole)
    : Math.atan2(sag + 0.048 - pos[1] / length, 1 + petiole - 0.58 * wilt);
  const angle = ['shield', 'floating'].includes(sp.outline) ? inclination : max(inclination - wilt * (0.15 + 0.74 * g.random(k + 215)), floorAngle);
  const reach = sp.id === 'banksia' ? 1.57 * sp.gauge : length * petiole;
  const end = target != null ? target : add(pos, g.radial(a, Math.cos(angle) * reach, Math.sin(angle) * reach));
  const r = sp.id === 'bird-of-paradise' ? 0.015 * length : min(2.25, length * 0.013);
  // Leaflets and petioles share the same centreline, including its bow.
  const bow = sp.outline === 'obcordate' ? -0.064 * end[1] : petiole < 0.1 ? 0.0 : length * petiole * 0.062;
  const path = range(0, 6).map((j) => {
    const u = j / 6.0;
    return add(p.mix(pos, end, u), [0.0, 4 * bow * u * (1 - u), 0.0]);
  });
  // Continue through the blade origin and round off the tip inside the
  // midrib so an open tube cannot show through after a leaf pivots.
  const axisDir = g.radial(a, Math.cos(angle), Math.sin(angle));
  const vein = basal ? [] : [g.stalk([...path, add(end, mul(axisDir, 0.54 * r)), add(end, mul(axisDir, 0.85 * r)), add(end, mul(axisDir, r))],
    [...range(0, 6).map((j) => r * (1.13 - 0.078 * j)), 0.56 * r, 0.35 * r, 0.015 * r], 8,
    p.mix([0.22, 0.358, 0.119], [0.41, 0.30, 0.096], wilt),
    p.mix(divided ? [0.41, 0.55, 0.322] : [0.381, 0.536, 0.205], [0.58, 0.43, 0.12], wilt),
    sp.batch === true && s.preparation !== 3 && sp.id !== 'banksia')];
  const n = feather ? 8 : rose ? 3 : sp.id === 'wisteria' ? 5 : 2;
  let side;
  if (divided) side = [-1, 1].map((direction) => {
    const factor = size * 0.89;
    return g.pose(path[4], a + direction * 0.98, angle * 0.61, factor, factor, factor);
  });
  else if (['palm', 'trifoliate'].includes(sp.habit)) {
    const angleStep = sp.habit === 'palm' ? 0.69813 : 2.0944;
    side = range(1, sp.habit === 'palm' ? 8 : 2).map((j) => g.pose(end, a + j * angleStep, 0.19 + 0.23 * Math.cos(j * angleStep), size, size, size));
  } else if (!compound) side = [];
  else {
    side = [];
    for (let j = 0; j <= n - 1; j++)
      for (const direction of [-1, 1]) {
        const f = (j + 0.45) / n, idx = Math.trunc(6 * f), base = p.mix(path[idx], path[idx + 1], 6 * f - idx);
        const factor = rose || sp.id === 'wisteria' ? 0.77 + 0.11 * f : 0.87 - 0.42 * f;
        side.push(g.pose(base, a + direction * (1.19 - 0.61 * f), angle * 0.68 + 0.11 * g.random(k + j), size * factor, size * factor, size * factor));
      }
  }
  return { stage, tubes: vein, poses: [g.pose(basal ? pos : end, a, ['floating', 'shield'].includes(sp.outline) ? 0.0 : angle, size, size, size), ...side] };
}
function leaves(sp, s, axes) {
  const basal = sp.habit === 'basal';
  const rosette = sp.habit === 'rosette';
  const oneNode = sp.whorl != null && sp.leafStart != null && sp.leafStart === sp.leafEnd;
  const paired = sp.habit === 'paired' || sp.id === 'banksia' || ['dahlia', 'cosmos', 'african-marigold'].includes(sp.id);
  // Reserve one sector for each basal leaf. Preserve the phyllotactic
  // order, with bounded jitter so two wide sheaths cannot start together.
  // The outer fruiting shoot on a multistem rosette can emerge right
  // inside a leaf sheath. Start the ring outside all the stem bases.
  const radius = basal && sp.form === 'florist' && axes.length > 1
    ? max(0.15 * s.spread, 2 * sp.gauge + max(axes.map((ax) => {
      const foot = at(ax, 0.0);
      return Math.sqrt(sum(mul(foot, foot)));
    })))
    : 0.15 * s.spread;
  const ring = basal ? range(0, s.leaves - 1).map((j) => [j, (2.39996 * j) % g.TAU]).sort((x, y) => x[1] - y[1]).map((x) => x[0]) : [];
  const top = sp.leafEnd != null ? sp.leafEnd : sp.twining ? 0.97 : sp.layout === 'orchid' ? 0.51 : sp.layout === 'cloud' ? 0.52 : sp.id === 'angel-trumpet' ? 1.01 : ['spike', 'spray', 'tiers', 'panicle'].includes(sp.layout) ? 0.57
    : ['astilbe', 'lavender', 'tulip'].includes(sp.id) ? 0.53
    : ['lily-raceme', 'campion', 'poppy'].includes(sp.id) ? 0.68
    : sp.id === 'bleeding-heart' ? 0.51 : sp.id === 'cosmos' ? 0.71 : 0.91;
  if (sp.form === 'bloodroot')
    return range(0, s.leaves - 1).map((j) => {
      const a = 2.67 + j * 2.4;
      const foot = g.radial(a, sp.gauge * 2.5, 0), tip = g.radial(a, 0.24 * sp.blade, s.height * 0.42);
      return unit(sp, s, a, foot, 0.55, s.seed + 31 * j, 1, 0.5, tip);
    });
  if (sp.outline === 'obcordate')
    return range(0, s.leaves - 1).map((j) => {
      const k = s.seed * 123 + j * 31;
      const a = j * 2.39996 + 0.27 * g.random(k), u = Math.sqrt((j + 0.5) / s.leaves);
      const foot = g.radial(a + 0.24, 0.64 * u * s.spread, 0);
      const tip = g.radial(a, u * s.spread, s.height * (0.66 + 0.24 * g.random(k + 1) - 0.35 * u));
      return unit(sp, s, a, foot, 0.14, k, 1.08 - 0.24 * u, 1.0 - u, tip);
    });
  if (sp.parent === 'orchid' && basal)
    return range(0, s.leaves - 1).map((j) => {
      const k = s.seed * 123 + j * 31;
      const f = j / (s.leaves - 1.0), a = (j % 2 === 0 ? 1.45 : -1.62) + 0.48 * Math.sin(j * 2.34);
      const pos = at(axes[0], (4 + 3 * j) / s.height);
      return unit(sp, s, a, pos, 0.36 + 0.55 * f + 0.12 * g.random(k), k, 1.06 - 0.23 * f, f);
    });
  if (basal || rosette)
    return range(0, s.leaves - 1).map((j) => {
      const k = s.seed * 123 + j * 31;
      const f = j / s.leaves;
      const a = basal ? (g.TAU * (ring.indexOf(j) + 0.21 * g.random(k))) / s.leaves : 2.39996 * j + g.random(k) * 0.38;
      const angle = sp.id === 'bird-of-paradise' ? 0.81 + 0.71 * f : sp.outline === 'shield' ? 0.55 + 0.69 * f : sp.outline === 'floating' ? 0.12 + 0.09 * f
        : sp.id === 'orchid' || sp.genus === 'Bletilla' ? 0.31 + 0.49 * f : ['calla', 'anthurium'].includes(sp.id) ? 0.72 + 0.68 * f
        : rosette && sp.leafLift != null ? sp.leafLift + 0.38 * f
        : sp.outline === 'spoon' ? 0.27 + 0.51 * f : basal ? 0.95 + 0.62 * f : 0.36 + 0.8 * f;
      return unit(sp, s, a, g.radial(a, radius, 0.0), angle, k, 1.0, j / (s.leaves - 1.0));
    });
  const out = [];
  for (const ax of axes)
    for (let j = 0; j <= s.leaves - 1; j++)
      for (const side of paired ? [0, 1] : [0]) {
        const k = ax.k + j * 23 + side;
        const f = sp.whorl != null ? Math.floor(j / sp.whorl) / (s.leaves / sp.whorl) : j / s.leaves;
        const a = sp.whorl != null ? ax.a + (g.TAU * j) / sp.whorl + 0.57 * Math.floor(j / sp.whorl) + 0.09 * g.random(k)
          : ax.a + j * (paired ? 1.571 : sp.layout === 'orchid' ? 3.14159 : 2.4) + side * Math.PI + 0.25 * g.random(k);
        const low = sp.leafStart != null ? sp.leafStart : ['frangipani', 'angel-trumpet', 'southern-magnolia'].includes(sp.id) ? 0.56 : 0.11;
        const t = oneNode ? low : min(1.0, low + (top - low) * f + 0.025 * g.random(k + 14 - side));
        out.push(unit(sp, s, a, at(ax, t), (sp.leafLift != null ? sp.leafLift : sp.id === 'tulip' ? 0.82 : sp.outline === 'paddle' ? 0.26 : 0.05) + 0.48 * f + 0.29 * g.random(k + 1),
          k, 1.12 - 0.32 * f, oneNode ? 0.5 : j / (s.leaves - 1.0)));
      }
  return out;
}
export function build(sp, s, axes, branches) {
  const cut = sp.form === 'florist' && s.preparation !== 0;
  const draft = truthy(sp.bareScape) || (cut && ['rosette', 'basal'].includes(sp.habit)) ? [] : leaves(sp, s, axes);
  let units = draft;
  if (['shield', 'floating'].includes(sp.outline)) {
    const sites = draft.map((q) => {
      const m = q.poses[0];
      return { pos: [m[12], m[13], m[14]], r: 0.49 * sp.width * m[5] };
    });
    const resolved = contact.sites(sites);
    units = draft.map((q, j) => {
      const k = s.seed * 123 + j * 31, a = 2.39996 * j + g.random(k) * 0.38;
      return unit(sp, s, a, g.radial(a, 0.15 * s.spread, 0.0), 0.0, k, 1.0, j / (s.leaves - 1.0), [resolved[j][0], sites[j].pos[1], resolved[j][2]]);
    });
  }
  // Foxglove has progressively smaller leaves up the flowering stems.
  let extra = [];
  if (sp.id === 'banksia')
    for (const ax of axes)
      for (let j = 0; j <= 6; j++) {
        const t = 0.38 + 0.082 * j, a = ax.a + 2.4 * j, start = at(ax, t);
        const path = range(0, 12).map((i) => {
          const u = i / 12;
          return add(start, g.radial(a, ax.h * 0.125 * u, ax.h * 0.15 * u * u));
        });
        const wood = g.stalk(path, range(0, 12).map((i) => 1.57 - i * 0.12), 6, [0.27, 0.19, 0.14], p.GREEN);
        const blades = [];
        for (let i = 1; i <= 12; i++) for (const sign of [-1, 1]) blades.push(unit(sp, s, a + sign * 1.16, path[i], 0.39 + 0.058 * i, ax.k + i + j * 17, 1.07, i / 12));
        blades.forEach((item, i) => extra.push(i === 0 ? { ...item, tubes: [wood, ...item.tubes] } : item));
      }
  else if (sp.id === 'foxglove')
    for (const ax of axes)
      for (let j = 0; j <= 9; j++) {
        const t = 0.12 + j * 0.055;
        extra.push(unit(sp, s, ax.a + j * 2.4, at(ax, t), 0.32 + 0.47 * t, ax.k + j, 0.63 - 0.055 * j, 0.24 + 0.078 * j));
      }
  const crown = [];
  if (sp.id === 'crown-imperial')
    for (const ax of axes)
      for (let i = 0; i <= 11; i++) crown.push(unit(sp, s, ax.a + i * 2.39996, at(ax, 1.0), 0.51 + 0.074 * i, ax.k + i, 0.71, 0.6 + 0.03 * i));
  const allLeaves = [...units.filter((item) => !cut || item.poses[0][13] > 0.33 * s.height), ...extra, ...crown];
  let wood = [];
  if (axes[0].tree || sp.id === 'cherry')
    wood = [g.stalk(range(0, 16).map((i) => {
      const t = i / 16.0;
      return [7.0 * Math.sin(Math.PI * t), s.height * 0.31 * t, s.height * 0.31 * 0.064 * t + 2.5 * Math.sin(6.28 * t) * t * (1 - t)];
    }), range(0, 16).map((i) => {
      const t = i / 16.0;
      return 13.5 + 4.5 * (1 - t) + 5.2 * (1 - t) ** 8.0;
    }), 14, [0.274, 0.173, 0.102], [0.34, 0.19, 0.13])];
  else if (sp.id === 'rose' || sp.form === 'rose' || sp.id === 'rugosa-rose')
    for (const ax of axes)
      for (let i = 1; i <= 8; i++) {
        const t = i * 0.095, a = 2.4 * i + ax.a, origin = at(ax, t);
        wood.push(g.tube([origin, add(origin, g.radial(a, 4.2, -0.7)), add(origin, g.radial(a, 6.4, -4.1))], [2.4, 1.6, 0.16], 6, [0.51, 0.19, 0.11]));
      }
  const support = g.stems([...wood, ...axes.map((ax) => stem(sp, ax))], allLeaves.flatMap((item) => item.tubes), branches);
  const groups = [];
  ages.NAMES.forEach((kind, i) => {
    const poses = allLeaves.filter((item) => item.stage === i).flatMap((item) => item.poses);
    if (poses.length > 0) groups.push(p.group(kind, sheet(sp, s, i), poses));
  });
  const supports = axes.flatMap((ax) => range(0, 7).map((i) => contact.segment(at(ax, i / 8.0), at(ax, (i + 1) / 8.0), sp.gauge * (1.1 - 0.07 * i))));
  const spec = {
    length: sp.blade, width: sp.width, stems: supports, rows: sp.form === 'bloodroot' ? 22 : 68, solid: false,
    cols: sp.form === 'bloodroot' ? 85 : sp.outline === 'paddle' ? 33 : sp.width < 18 ? 7 : 23,
    step: 0.154, flex: sp.width > sp.blade * 0.14,
  };
  const blades = groups.length === 0 || ['floating', 'shield'].includes(sp.outline) ? groups
    : contact.foliage(groups, spec, sp.batch === true && s.preparation !== 3 && sp.leafHairs == null);
  // Add hairs after blade flex so the strands follow the deformed surface.
  return [p.single('stem', support), ...(sp.leafHairs == null ? blades
    : blades.map((part) => ({ ...part, mesh: g.velvet(part.mesh, sp.leafHairs, 0.026 * sp.blade, 0.004 * sp.width) })))];
}
