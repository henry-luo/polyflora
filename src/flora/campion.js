// Port of flora/campion.ls. A Silene petal has a narrow claw inside the
// calyx and a spreading blade. The two or four lobes share the blade up to
// the incision.
import * as g from './geometry.js';
import * as p from './petals.js';
import { mul, max, min, or, truthy, range } from '../lambda/core.js';

function lobe(v, i, t, d) {
  const ragged = v.lobes === 4;
  const centre = (2 * i + 1.0) / v.lobes - 1.0;
  const u = max(0.0, (t - v.splitAt) / (1.0 - v.splitAt));
  const delta = centre + d / v.lobes;
  const w = 0.31 + 0.68 * t + 0.19 * Math.sin(Math.PI * t);
  const tip = ragged ? 1.0 - 0.71 * u ** 7.0 : Math.sqrt(1.0 - 0.99 * u * u);
  const width = p.mix(1.0, (ragged ? 0.64 : 0.91) * tip, min(1.0, u * 4));
  const edge = centre + (width * d) / v.lobes;
  const a = (ragged ? 0.51 : v.lobes === 1 ? 0.67 : 0.59) * w * edge + 0.051 * u * Math.sin(i * 7.0 + u * 5);
  const x = t - u * (ragged ? 0.32 * Math.abs(centre) + 0.03 * d * d : 0.09 * d * d * (1 - u));
  const pitch = (1 - v.opening) * 1.17 + 0.29 - 0.31 * x + 0.06 * Math.sin(centre * 6) * u;
  const radius = 5 + 48 * x * Math.cos(pitch);
  const height = 48 * x * Math.sin(pitch) + t * delta * delta * 3.4 + u * (1.3 * Math.sin(11 * u + i) + 1.9 * d);
  const tone = mul(p.mix(v.base, v.tip, min(1.0, t * 4.3)), 0.95 + 0.05 * Math.cos(13 * delta + 1.6 * t));
  return g.vertex(g.radial(a, radius, height), tone);
}

function calyx(v) {
  const points = [];
  if (truthy(v.inflated)) {
    for (let i = 0; i <= 24; i++)
      for (let j = 0; j <= 59; j++) {
        const u = i / 24.0, a = (j * g.TAU) / 60, rib = 0.5 + 0.5 * Math.cos(20 * a);
        const cross = 0.5 + 0.5 * Math.cos(26 * u + 2 * Math.cos(10 * a));
        const r = 3.7 + 5.2 * u + v.calyxWidth * max(0, Math.sin(Math.PI * u)) ** 0.58 - 0.42 * rib;
        const y = u * v.calyxLength + 2.2 * u ** 6.0 * Math.cos(5 * a);
        const color = p.mix(v.calyxColour, v.green, 0.23 * rib + 0.14 * cross ** 5.0);
        points.push(g.vertex(g.radial(-a, r, y), p.mix(color, v.base, 0.76 * u ** 4.0)));
      }
    return g.grid(24, 60, true, points);
  }
  for (let i = 0; i <= 15; i++)
    for (let j = 0; j <= 39; j++) {
      const u = i / 15.0, a = (j * g.TAU) / 40, rib = 0.5 + 0.5 * Math.cos(10 * a);
      const r = 3.5 + 3.7 * u + v.calyxWidth * Math.sin(Math.PI * u) + 0.68 * rib;
      const y = u * v.calyxLength + 3.7 * u ** 6.0 * Math.cos(5 * a);
      const color = p.mix(v.green, v.calyxColour, 0.19 + 0.75 * rib);
      points.push(g.vertex(g.radial(-a, r, y), mul(color, 0.8 + 0.19 * u)));
    }
  return g.grid(15, 40, true, points);
}

export function build(v) {
  const h = v.calyxLength;
  const steps = v.lobes === 1 ? 12 : 6;
  const blade = g.merge(range(0, v.lobes - 1).map((i) => {
    const points = [];
    for (let u = 0; u <= 18; u++) for (let j = 0; j <= steps; j++) points.push(lobe(v, i, u / 18.0, (2.0 * j) / steps - 1));
    return g.grid(18, steps, false, points);
  }));
  const petals = range(0, 4).map((i) => {
    const a = (i * g.TAU) / 5 + 0.043 * g.random(v.key + i), size = 0.94 + 0.1 * g.random(v.key + i + 9);
    return g.pose([0, h, 0], a, 0.19 * (g.random(v.key + i + 18) - 0.5), size, size, size);
  });
  const throat = p.ring('corona', { base: v.tip, tip: p.CREAM, fold: 0.12, point: 0.75, taperedRim: true },
    [[10, 5.6, h, 12, 2.4, 0.82]], v.key);
  return [p.single('calyx', calyx(v)), p.bead('ovary', p.mix(v.base, p.GOLD, 0.41), 6.6, 6, h - 2),
    p.group('flower', blade, petals), throat, ...p.stamens(10, 5, 13, h, or(v.pollen, p.CREAM), v.key)];
}
