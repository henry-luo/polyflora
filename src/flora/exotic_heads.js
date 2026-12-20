// Port of flora/exotic_heads.ls. Solitary flowers and inflorescences use
// one local frame, including structures such as spathes and pedicels that
// are not petals.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as b from './exotic_surfaces.js';
import * as detail from './exotic_detail.js';
import * as bells from './exotic_bells.js';
import * as composites from './exotic_composites.js';
import * as spurs from './exotic_spurs.js';
import * as spathes from './exotic_spathes.js';
import * as fringe from './exotic_fringe.js';
import { add, sub, min, range } from '../lambda/core.js';

const flame = (v) => [
  ...b.ring(v, 6, 0.41, [2, 0, 16, 4, 25, -53], 8.2, { point: 0.86, twist: 0.45, wave: 1.85, mark: 'flame', rows: 38 }),
  ...range(0, 5).flatMap((i) => {
    const a = (i * g.TAU) / 6 + 0.96, end = g.radial(a, 49, 13 + 3 * Math.sin(i));
    return [b.wire(p.ZERO, g.radial(a, 28, 18), end, 0.84, 0.39, v.green, v.base),
      b.wire(sub(end, g.radial(a + 1.57, 6, 0)), add(end, [0, 0.6, 0]), add(end, g.radial(a + 1.57, 6, 0)), 1.14, 0.95, v.lip, v.base, 6)];
  }),
  b.wire(p.ZERO, [0, 16, 0], [-37, 16, 23], 1.1, 0.55, v.green, v.base)];
const aztec = (v) => [
  b.blade(v, 3.14, [1, 0, 20, 4, 53, -4], 8.2, { mark: 'quill', cup: 0.65 }),
  ...[-1, 1].flatMap((s) => [
    b.blade(v, s * 1.57, [1, 0, 36, -6, 47, 3], 5.6, { sway: 15 * s, turn: -13 * s, twist: 0.82 * s }),
    b.blade(v, s * 0.43, [1, 0, 17, 22, 51, 14], 7.8, { cup: 0.44, twist: s * 0.47 })]),
  b.blade(v, 0, [0, 0, 16, 17, 57, 25], 10, { cup: 0.58, mark: 'lines' }),
  ...range(0, 5).flatMap((i) => {
    const end = [1.42 * i - 3.3, 31, 31 + 2 * Math.cos(i)];
    return [b.wire(p.ZERO, [i - 3, 28, 7], end, 0.65, 0.39, v.tip, p.CREAM), b.globe(end, [0.7, 0.8, 2.1], v.ink, 8)];
  })];
function frill(v) {
  const petals = b.ring(v, 3, 3.14, [0, 1, 32, 7, 34, 28], 23, { point: 0.42, cup: 0.4, mark: 'ink' });
  const hairs = [];
  // Anchor hairs on sampled tepal vertices, including the raised margins.
  for (let i = 0; i <= 2; i++)
    for (let j = 1; j <= 105; j++) {
      const f = 6 + ((j * 7) % 17), a = 3.14 + (i * g.TAU) / 3;
      const index = 3 * (f * 19 + 1 + ((j * 13) % 16)), root = petals[i].positions.slice(index, index + 3);
      const c = p.mix(v.ink, v.tip, min(1.0, (f - 4) / 10)), h = 3.2 + 1.5 * Math.sin(j);
      const end = add(root, g.radial(a + 0.52 * Math.sin(13 * j), -2.4, h));
      hairs.push(b.wire(sub(root, [0, 0.5, 0]), add(root, [0.73 * Math.sin(j), 3, 0]), end, 0.35, 0.052, c, v.tip, 3, 4));
    }
  return [...b.ring(v, 3, 0, [2, 0, 27, -5, 43, 19], 10.3, { tip: v.ink, point: 0.97 }),
    ...petals, ...hairs, ...b.stamens(v, 6, 8, 13, 2.1)];
}
const crown = (v) => [
  b.wire(p.ZERO, [0, 9, 0], [0, 18, 0], 3.5, 1.7, v.green, v.green),
  ...b.ring(v, 8, 0, [0, 15, 10, 38, 29, 44], 4.6, { tip: v.green, base: v.green, point: 0.87, rows: 15, cols: 8 }),
  ...range(0, 4).flatMap((i) => {
    const a = (i * g.TAU) / 5, root = g.radial(a, 27, 4 + Math.sin(i) * 2);
    return [b.wire([0, 13, 0], g.radial(a, 25, 20), root, 1.55, 1.04, v.green, v.base),
      ...b.ring(v, 6, a, [0, 0, 13, -6, 14, -27], 7.5, { point: 0.54, shift: root, rows: 15, cols: 9, twist: -0.18 }),
      ...b.stamens(v, 4, 4, -23, 1.0, root)];
  })];
function lilies(v) {
  const f = v.genus;
  if (f === 'Gloriosa') return flame(v);
  if (f === 'Sprekelia') return aztec(v);
  if (f === 'Tigridia') return [
    ...b.ring(v, 3, 0, [2, 1, 20, 25, 53, 3], 17.4, { point: 0.62, mark: 'eye', cup: 0.53 }),
    ...b.ring(v, 3, Math.PI, [1, 2, 18, 23, 25, 17], 9, { point: 0.44, mark: 'eye', tip: v.base, cup: 0.66 }),
    b.wire(p.ZERO, [0, 12, 0], [0, 24, 0], 3, 1.3, v.tip, v.lip), ...b.stamens(v, 3, 4, 9, 1.67, [0, 23, 0])];
  if (f === 'Calochortus') return frill(v);
  if (f === 'Ferraria') return [
    ...b.ring(v, 3, 0, [1, 0, 23, 21, 54, 7], 15.7, { point: 0.89, mark: 'flag', wave: 2.06, cup: 0.39, rows: 38, cols: 26 }),
    ...b.ring(v, 3, Math.PI, [2, 2, 21, 23, 38, 8], 13, { mark: 'flag', wave: 1.8, rows: 35 }),
    ...b.stamens({ ...v, lip: v.ink }, 6, 7, 15, 2.7)];
  if (f === 'Pancratium') return [
    ...b.ring(v, 6, 0.6, [1, 0, 23, 31, 51, -2], 5.8, { twist: 0.44 }),
    b.bell(v, 0, 25, 3, 11, 17, 12, 6, 0.04),
    ...b.stamens(v, 6, 19, 35, 1.1), b.wire(p.ZERO, [0, 21, 0], [1, 38, 0], 1.2, 0.54, v.green, v.tip)];
  if (f === 'Tricyrtis') return [
    ...b.ring(v, 3, 0, [1, 0, 27, 22, 49, 13], 11, { mark: 'spot', cup: 0.58 }),
    ...b.ring(v, 3, Math.PI, [1, 1, 24, 38, 41, 24], 6.9, { mark: 'spot', twist: 0.66 }),
    b.wire(p.ZERO, [0, 16, 0], [0, 33, 0], 3.1, 2.2, v.base, v.tip),
    ...b.ring(v, 6, 0.4, [0, 30, 12, 40, 17, 24], 3.4, { mark: 'spot', notch: 0.19, tipWidth: 0.4, rows: 15, cols: 10 }),
    ...b.stamens(v, 6, 11, 30, 1.31)];
  if (f === 'Iris') return [
    ...b.ring(v, 3, 0.19, [1, 1, 41, 25, 47, -17], 20, { mark: 'iris', flare: 1.12, wave: 0.86, tipWidth: 0.24, point: 0.52 }),
    ...b.ring(v, 3, 3.33, [0, 1, 4, 25, 19, 34], 6.9, { cup: 0.62, wave: 0.85, twist: 0.87 }),
    ...b.ring(v, 3, 0.19, [1, 2, 14, 24, 24, 17], 7.4, { tipWidth: 0.76, notch: 0.23, wave: 0.8, base: v.lip })];
  if (f === 'Narcissus') return [
    b.bell(v, 0, 52, 4, 7, 39, 9, 2.3, 0.031),
    ...b.ring(v, 6, 0.56, [4, 0, 13, 5, 47, 26], 2.6, { point: 0.93 }),
    ...b.stamens(v, 6, 8, 53, 1.2), b.wire(p.ZERO, [2, 32, 5], [3, 57, 8], 0.96, 0.68, v.lip, v.base)];
  return crown(v);
}

const FRINGE = ['Passiflora', 'Tacca', 'Hibiscus', 'Dianthus', 'Silene', 'Parnassia', 'Gentianopsis', 'Nymphoides', 'Leucospermum', 'Allium'];
const SPATHES = ['Arisaema', 'Zantedeschia', 'Aristolochia', 'Ceropegia', 'Calceolaria', 'Telopea', 'Sarracenia', 'Amorphophallus', 'Trillium', 'Stapelia'];
const SPURS = ['Aquilegia', 'Epimedium', 'Tropaeolum', 'Dicentra', 'Impatiens', 'Clianthus', 'Lotus', 'Utricularia', 'Viola', 'Schizanthus'];
const COMPOSITES = ['Haemanthus', 'Scadoxus', 'Protea', 'Banksia', 'Echinops', 'Helenium', 'Rudbeckia', 'Centaurea', 'Carlina', 'Gorteria'];
const BELLS = ['Anigozanthos', 'Lachenalia', 'Canna', 'Nerine', 'Lapageria', 'Primula', 'Pavonia', 'Dichelostemma', 'Eranthis', 'Clematis'];

export function flower(v) {
  const bud = v.stage === 'bud';
  const parts = bud ? b.ring({ ...v, opening: 1.0 }, 6, 0, [1, 0, 23, 21, 0.65, 43], 8.3,
    { base: v.green, tip: p.mix(v.green, v.tip, 0.75), cup: 0.34, twist: 0.4 })
    : FRINGE.includes(v.genus) ? fringe.parts(v)
    : SPATHES.includes(v.genus) ? spathes.parts(v)
    : SPURS.includes(v.genus) ? spurs.parts(v)
    : COMPOSITES.includes(v.genus) ? composites.parts(v)
    : BELLS.includes(v.genus) ? bells.parts(v)
    : lilies(v);
  const core = v.genus === 'Aristolochia' ? b.globe([0, 0, 0], [7, 4, 7], v.ink, 20)
    : ['Arisaema', 'Amorphophallus', 'Zantedeschia'].includes(v.genus)
      ? b.globe([0, 1, 0], v.genus === 'Amorphophallus' ? [18, 6, 18] : v.genus === 'Arisaema' ? [13, 6, 13] : [7, 4, 7], v.green, 22)
      : b.hub(v, 4.3, 6);
  const mesh = g.merge([core, ...parts]);
  return { ...mesh, samples: detail.bloom(v.genus) };
}
