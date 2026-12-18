// Port of plant2/nature_surface.ls: TreeGen nature/texture.js. Stem,
// lamina, petal and fruit share four relief tiles. Each surface takes its
// pigment from the vertex stream.
import * as bark from './bark.js';
import * as mat from './materials.js';

function sample(p, data, tile, u, v) {
  const q = Math.abs(u - 0.5) * 2;
  const grain = bark.noise(data, u, v, 89, 101) - 0.5;
  const warp = bark.noise(data, u, v, 6, 9) - 0.5;
  const cloud = bark.noise(data, u, v, 12, 19) - 0.5;
  const elevation = 0.49 + 0.083 * grain + 0.15 * cloud + 0.23 * warp;
  const tone = 0.943 + 0.087 * cloud + 0.072 * grain + 0.096 * warp;
  let delta;
  if (tile === 0) {
    const fibre = bark.noise(data, u + 0.017 * warp, v, 43, 5);
    const crack = Math.max(0.0, 0.35 - fibre);
    delta = [0.24 * fibre - 0.36 * crack, 0.11 * (fibre - 0.55) - crack * 0.3];
  } else if (tile === 1) {
    const coord = p.parallel ? u * 18 + 0.13 * Math.sin(7 * v) : v * p.ribs - q * 0.98 - q * q * 0.42;
    const rib = Math.exp(-q * 58) + Math.max(0.0, Math.cos(2 * Math.PI * coord)) ** 12 * 0.54;
    const network = Math.exp(-bark.cells(data, u, v, 27, 33) * 16);
    delta = [0.74 * (0.26 * rib + 0.108 * network), p.veins * (0.124 * rib + 0.047 * network - 0.032)];
  } else if (tile === 2) {
    const pleat = Math.sin(u * 95 + 5 * v + warp);
    const fleck = p.spots ? Math.max(0.0, bark.noise(data, u, v, 34, 31) - 0.61) * (1 - v) ** 2 : 0.0;
    delta = [pleat * 0.097 + grain * 0.07, 0.045 * pleat - 0.048 * (1 - v) ** 3 - fleck * 1.27];
  } else delta = [0.22 * grain, 0.11 * grain];
  const h = Math.fround(mat.clamp(0.5 + (elevation + delta[0] - 0.5) * (p.veins / 0.74)));
  const shade = tone + delta[1];
  return { r: shade, g: shade + 0.015 * cloud, b: shade - 0.02 * warp, h, ao: (205 + h * 55) / 255, rough: p.roughness + 0.082 * grain + 0.11 * cloud };
}
export const settings = (recipe, sp) => ({
  ...recipe, ribs: 6 + (recipe.seed % 8), spots: sp.specimen.collection === 'epiphytes',
  parallel: ['bamboo', 'marine', 'succulent', 'epiphyte', 'marsh'].includes(sp.kind) ||
    ['banana', 'ti', 'cane', 'tulip', 'cattail', 'espeletia'].includes(sp.specimen.form),
});
export function maps(recipe, sp) {
  const data = bark.lattice(recipe.seed), n = mat.size(recipe, 'leaf');
  const half = Math.trunc(n / 2);
  const p = settings(recipe, sp);
  const rows = [];
  for (let j = 0; j <= n - 1; j++) {
    const y = ((j % half) + 0.5) / half, layer = Math.trunc(j / half) * 2, samples = [];
    for (let i = 0; i <= n - 1; i++) samples.push(sample(p, data, layer + Math.trunc(i / half), ((i % half) + 0.5) / half, y));
    rows.push(mat.row(samples));
  }
  return mat.foliage(rows, n, recipe.shader);
}
