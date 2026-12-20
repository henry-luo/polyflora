// Port of flora/moth_hybrids.ls. The resupinate flower faces local +Y. -Z
// is the dorsal sepal, +Z the lip.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as organic from './variation.js';
import * as bloom from './bloom_stage.js';
import { add, mul, max, min, range } from '../lambda/core.js';

const clamp = (t) => min(1.0, max(0.0, t));
function pigment(v, i, t, x) {
  const kind = v.pattern;
  const d = Math.abs(x);
  const vein = Math.cos((26 + 4 * Math.sin(3 * t)) * x + 0.34 * Math.sin(7 * t + 3 * x) + 0.08 * i);
  const edge = max(d, t ** 3);
  const flesh = p.mix(v.base, v.tip, clamp(1.3 * t + 0.22 * d));
  const wash = kind === 'ring' ? p.mix(flesh, p.CREAM, clamp(2.4 - 4.3 * t))
    : kind === 'splinter' ? p.mix(flesh, p.CREAM, clamp(6 * (t - 0.77)))
    : flesh;
  const stroke = clamp((vein - 0.28 + 0.17 * Math.sin(19 * t + 7 * x)) * 1.7);
  const ink = kind === 'filament' ? stroke * 0.37 * Math.sin(Math.PI * t)
    : kind === 'freckle' && [1, 2].includes(i) ? 0.93 * edge ** 7
    : kind === 'splinter' ? clamp(10 * (t - 0.965 + 0.21 * stroke) + d ** 9 + 0.33 * vein)
    : kind === 'flush' && i < 3 ? 0.72 * t
    : kind === 'piping' ? (v.diameter === 40 ? edge ** 8 : edge ** 18 * 0.53) : 0;
  return mul(p.mix(wash, v.ink, clamp(ink)), 0.994 + 0.006 * vein);
}
// Separate dorsal and lateral sepals, wings and lip. The parameter t runs
// from the column to the tip. Keep the two halves botanically mirrored
// before the seed adds small imperfections to individual margins.
function blade(v, i, a, t, x, variety) {
  const wing = i > 2;
  const side = i === 1 || i === 2;
  const hand = i === 1 || i === 3 ? -1.0 : i === 0 ? 0.0 : 1.0;
  const span = wing ? v.wingSpan : side ? v.skirt : v.dorsal;
  const breadth = wing ? v.wing : side ? v.sepal : v.sepal * 0.92;
  const arc = max(0.0, Math.sin(Math.PI * t));
  const u = t + organic.margin(variety, t, x) * 0.36 * (0.05 + arc);
  const flap = wing && v.lipShape === 'peloric';
  const spoon = wing && v.bloomForm === 'Spoon wings';
  const hood = wing && v.lipShape === 'hood';
  const crest = wing && v.lipShape === 'crest';
  const pointed = v.lipShape === 'keel' || v.bloomForm === 'Harlequin star';
  const flank = spoon ? 0.2 + 0.97 * organic.spot((t - 0.74) * 2.2)
    : flap ? 0.94 + 0.36 * Math.cos(4 * Math.PI * t)
    : hood ? 0.94 - 0.43 * organic.spot((t - 0.58) * 3.25)
    : wing ? 0.64 + 0.63 * t + 0.17 * hand * x * arc
    : side ? 0.75 + 0.46 * t + 0.22 * x * hand : 0.99;
  const margin = Math.sin(18 * t + 2 * x + variety.phase) + 0.49 * Math.sin(32 * t - 4 * x);
  const w = (0.013 + arc ** (pointed && !wing ? 0.83 : v.point)) * flank;
  const lateral = x * w * breadth * (1 - 0.51 * v.wilt) * (1 + 0.023 * v.fold * margin * x * x);
  const bend = wing ? v.sweep : side ? v.sweep * -0.34 : 0;
  const shift = hand * bend * (arc * 0.64 - t * t * 0.57);
  const cup = flap ? 14 : hood || v.bloomForm === 'Waxy cups' ? 12 : wing ? 6 : 4;
  const pleat = crest ? 9 * organic.spot(4 * x) * arc : flap ? 4 * Math.sin(9 * x) * arc : 0;
  const notch = flap || crest ? 7 * organic.spot(x * 2.3) * t ** 5 : 0;
  const run = (span * (u - 0.079 * x * x * arc) - notch) * (0.38 + 0.62 * v.opening);
  const twist = wing ? hand * x * v.sweep * 0.68 : -hand * x * 3.8;
  const edge = v.fold * (margin * x * x * arc + Math.sin(10 * x + v.key + i) * t ** 3 * arc ** 0.5);
  const y = (wing ? 1.1 : -0.7) + u * (3 + 26 * (1 - v.opening)) +
    cup * w * x * x + arc * ((wing ? 4.1 : -4.7) + twist) + edge + pleat +
    (flap || hood ? 13 * t * t : side ? -8 * t ** 3 : -4.2 * t ** 4);
  const pos = add(g.radial(a, run, y), g.radial(a + Math.PI / 2, lateral + shift, 0));
  const tint = flap || crest ? p.mix(pigment(v, i, t, x), v.lip, arc * (1 - x * x)) : pigment(v, i, t, x);
  const rgb = organic.pigment(variety, tint, t, x);
  return g.vertex(pos, bloom.faded(rgb, v.wilt, t ** 4));
}
// A big-lip flower opens out into a petal-like fan. A typical lip has
// raised lateral lobes, a narrow isthmus and two projecting cirri.
function tongue(v, t, x) {
  const fan = ['fan', 'skirt'].includes(v.lipShape);
  const split = v.lipShape === 'fork';
  const narrow = v.lipShape === 'keel';
  const arch = Math.sin(Math.PI * t);
  const wing = Math.exp(-65 * (t - 0.29) ** 2);
  const lobe = Math.exp(-27 * (t - 0.76) ** 2);
  const edge = Math.sin(12 * x + 3 * t) + 0.43 * Math.sin(23 * x);
  const flute = fan ? 1.8 : 0.46;
  const fanWidth = 0.07 + 14.6 * arch ** 0.56 * t ** 0.98 * (1.56 + 0.17 * edge);
  const centre = fan ? fanWidth : (narrow ? 5.0 : 10.2) * lobe;
  const width = (2.2 + 7.4 * wing + v.apron * centre) * (1 - 0.97 * t ** 14);
  const fold = x * x * ((fan ? 3.7 : 8.4) * wing + 1.2 * lobe);
  const notch = (split ? 11 : fan ? 4.1 : 1.4) * organic.spot(x * 2) * t ** 4;
  const z = (fan ? 38 : split ? 35 : narrow ? 21 : 28) * t;
  const y = 3 + (fan ? 16 : 18) * Math.sin((narrow ? 2.65 : 1.97) * t) + (fan ? 7 : 3) * arch * x * x;
  const pos = [x * width, y + flute * edge * lobe, 2 + z - fold - notch + flute * lobe * edge];
  const c = mul(p.mix(p.CREAM, v.lip, clamp(0.1 + 2.1 * t - 0.64 * x * x)), 0.91 + 0.09 * Math.cos(13 * x));
  const stripe = clamp((Math.cos(x * 13) - 0.61) * 3) * wing;
  return g.vertex(pos, bloom.faded(p.mix(c, [0.51, 0.049, 0.12], stripe), v.wilt, t));
}
function cirrus(v, side) {
  const split = v.lipShape === 'fork';
  const start = split ? 29 : 26;
  return g.stalk(range(0, 8).map((i) => {
    const t = i / 8;
    return [side * (3 + 9 * Math.sin(2.43 * t)), 20 + 4 * Math.sin(3 * t) - 9 * t * t, start + 12 * t - 2 * t ** 3];
  }), [1.46, 1.39, 1.31, 1.2, 1.02, 0.8, 0.64, 0.42, 0.08], 6, v.lip, p.CREAM);
}
function ear(v, side, t, x) {
  const f = Math.sin(Math.PI * t);
  const rise = v.lipShape === 'keel' ? 7 : v.lipShape === 'hood' ? 12 : 9;
  const curve = side * (3.1 + rise * Math.sin(2.48 * t) - 2.8 * x * f);
  const pos = [curve, 6 + 11 * t + 4.3 * x * f, 7 - rise * t + 6.4 * x * (0.03 + f ** 0.54)];
  const rim = Math.abs(x) ** 6;
  const area = p.mix(v.lip, [0.35, 0.027, 0.11], 0.41 + 0.26 * Math.cos(x * 16 + 1.8 * t));
  const col = p.mix(area, p.CREAM, (v.apron > 1.2 ? 0.15 : 0.67) * rim);
  return g.vertex(pos, bloom.faded(col, v.wilt, t));
}
export function centre(v) {
  const cream = p.mix(p.CREAM, v.base, 0.21);
  const gold = p.mix(p.GOLD, [0.49, 0.27, 0.13], v.wilt);
  const ears = [-1, 1].map((side) => {
    const points = [];
    for (let i = 0; i <= 14; i++) for (let j = -6; j <= 6; j++) points.push(ear(v, side, i / 14, j / 6));
    return g.grid(14, 12, false, points);
  });
  const lip = [];
  for (let i = 0; i <= 22; i++) for (let j = -9; j <= 9; j++) lip.push(tongue(v, i / 22, j / 9));
  return g.merge([...ears, g.grid(22, 18, false, lip),
    ...(['fork', 'spade', 'hood', 'crest'].includes(v.lipShape) ? [-1, 1].map((side) => cirrus(v, side)) : []),
    g.stalk([[0, 0, -1], [0, 5, -3.7], [0, 11, -3.2], [0, 15, -1.8], [0, 16, -0.7], [0, 16.4, 0]],
      [2.7, 3.8, 4.2, 3.3, 2, 0.15], 12, v.base, cream),
    ...[-1, 1].map((side) => g.tube([[0, 10, 7], [side * 1.8, 16, 8], [side * 2.3, 19, 9], [side * 1.3, 20, 10]],
      [1.4, 1.8, 1.6, 0.38], 7, gold))]);
}
export function flower(v) {
  if (v.stage === 'bud') {
    const points = [];
    for (let i = 0; i <= 17; i++)
      for (let j = 0; j <= 15; j++) {
        const t = i / 17, a = (Math.PI * j) / 8;
        const w = 0.09 + 12 * Math.sin(Math.PI * t) ** 0.6 * (1 + 0.08 * Math.cos(3 * a + 2 * t));
        points.push(g.vertex(g.radial(-a, w, t * 32), p.mix([0.41, 0.56, 0.16], v.tip, 0.86 * t)));
      }
    return g.grid(17, 16, true, points);
  }
  const panels = [Math.PI, -v.splay, v.splay, -Math.PI + v.angle, Math.PI - v.angle].map((a, i) => {
    const variation = organic.petal(v.variation, v.key + i, a, v.old);
    const points = [];
    for (let j = 0; j <= 28; j++)
      for (let k = -16; k <= 16; k++) points.push(blade(v, i, a, 0.5 - 0.5 * Math.cos((Math.PI * j) / 28), k / 16, variation));
    return g.grid(28, 32, false, points);
  });
  return g.merge(panels);
}
export const style = (sp) =>
  sp.id === 'orchid-escapades' ? 'moth-spots'
    : sp.id === 'orchid-magic-art' ? 'moth-splash'
    : sp.id === 'orchid-heroes' ? 'moth-lace'
    : sp.id === 'orchid-honeydew' ? 'moth-honey'
    : ['blotch', 'ring', 'freckle', 'stripe', 'tiger'].includes(sp.pattern) ? 'moth-' + sp.pattern
    : 'fan';
