// Port of home_flora/leaf.ls. Normalised length t, signed distance across
// each half u. Pull the shoulders behind the petiole attachment to make the
// heart-shaped basal notch.
import * as ages from './leaf_stages.js';
import * as g from './geometry.js';
import { add, mul } from '../lambda/core.js';

function blade(t, u, k, basal, s, stage) {
  const d = Math.abs(u);
  const wave = Math.sin(132.0 * t + u * 3.0 + k);
  const edge = 1.0 + d ** 5 * (0.015 * wave + 0.03 * Math.sin(39.0 * t + u + k));
  const width = basal ? 68.0 : 51.0;
  const shoulder = basal ? 54.0 : 14.0;
  const f = Math.sin(Math.PI * t);
  const w = 0.3 + width * f ** 0.54 * (1.27 - 0.67 * t) * edge;
  const x = w * u + f * 7.0 * Math.sin(5.0 * t + k);
  const z = 190.0 * t - shoulder * d * d * (1.0 - t) ** 4.0 * (1.0 - Math.exp(-35.0 * t));
  const rib = Math.cos(g.TAU * (7.0 * t - d * (0.65 + 0.7 * t) - 0.5 * d * d));
  const curl = basal ? 54.0 + 14.0 * Math.cos(k) : 83.0;
  const y = 39.0 * f - curl * t * t + w * (0.23 * d - 0.32 * u * u + 0.16 * u * Math.sin(4.0 * t + k)) +
    f * (d * d * (5.4 * Math.sin(22.0 * t + u * 2.0 + k) + wave) - 1.8 * rib * d - 1.8 * (1.0 - d) ** 14.0);
  const grain = Math.sin(x * 0.46 + Math.sin(z * 0.21)) * Math.sin(z * 0.56);
  const value = 0.83 + 0.10 * t + 0.05 * grain + 0.06 * wave * d * d + 0.04 * (1.0 - rib * 0.75) + 0.09 * Math.cos(k);
  const color = basal ? [0.42, 0.56, 0.16] : [0.53, 0.62, 0.19];
  return ages.point(s, stage, t, d, width * 2, 190.0, [x, y + 0.42 * grain * f, z], add(mul(color, value), mul([0.14, 0.12, 0.06], (1.0 - d) ** 12.0)));
}
function vein(k, basal, i, side, s, stage) {
  const t0 = 0.033 + i * 0.117;
  const points = [], radii = [];
  const r = side === 0 ? 1.45 : 0.58;
  for (let j = 0; j <= 14; j++) {
    const d = j / 14.0;
    const t = side === 0 ? 0.985 * d : t0 + (0.09 + t0 * 0.09) * d + 0.077 * d * d;
    points.push(add(blade(t, d * side * 0.94, k, basal, s, stage).p, [0.0, 0.48, 0.0]));
    radii.push(r * (1.0 - j / 15.0));
  }
  return g.tube(points, radii, 5, [0.59, 0.66, 0.25]);
}
export function leaf(k, basal, s, stage) {
  const points = [];
  for (let i = 0; i <= 80; i++) for (let j = 0; j <= 24; j++) points.push(blade(i / 80.0, j / 12.0 - 1.0, k, basal, s, stage));
  const sheet = g.grid(80, 24, false, points);
  const veins = [];
  for (let i = 0; i <= 6; i++) for (const side of [-1, 1]) veins.push(vein(k, basal, i, side, s, stage));
  return g.merge([sheet, vein(k, basal, 0, 0, s, stage), ...veins]);
}
