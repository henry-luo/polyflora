// Port of garden/landscapes.ls: photo studies. Each station is
// [z, left edge, right edge] in metres. The right rail of the ribbon follows
// the fence. The two islands close at their ends. Use the very same
// interpolants for editor and mesh.
import * as plants from '../flora/bedding.js';
import * as g from '../flora/geometry.js';
import { add, sub, mul, max, min, or, range } from '../lambda/core.js';

const RIBBON = [[-4.4, -3.0, -0.656], [-3.34, -2.21, -0.243], [-2.04, -2.15, 0.264],
  [-1.1, -1.96, 0.631], [-0.32, -1.36, 0.935], [0.18, -0.91, 1.13], [0.53, -0.775, 1.267], [0.96, -0.831, 1.434], [1.54, -0.99, 1.661],
  [2.24, -0.94, 1.934], [2.82, -0.75, 2.16], [3.62, -0.31, 2.472], [4.4, 0.49, 2.776], [4.68, 0.84, 2.885]];
const WALK = [[-4.5, 1.51, 1.51], [-4.14, 0.52, 2.23], [-3.22, 0.22, 2.26], [-2.18, -0.07, 2.03],
  [-1.38, -0.4, 1.64], [-0.48, -1.08, 0.89], [0.2, -1.66, 0.66], [1.08, -1.96, 1.06],
  [2.13, -1.85, 1.16], [3.05, -1.39, 0.96], [3.78, -0.69, 0.74], [4.28, -0.06, 0.43], [4.5, 0.20, 0.20]];
function rail(stations) {
  const top = stations.length - 1;
  const out = [];
  for (let i = 0; i <= top - 1; i++)
    for (let j = 0; j <= 5; j++) {
      const t = j / 6.0;
      const a = stations[max(0, i - 1)], b = stations[i], c = stations[i + 1], d = stations[min(top, i + 2)];
      // b+((c-a)+((a*2-b*5+c*4-d)+(b*3-a-c*3+d)*t)*t)*(0.5*t)
      const second = sub(add(sub(mul(a, 2.0), mul(b, 5.0)), mul(c, 4.0)), d);
      const third = add(sub(sub(mul(b, 3.0), a), mul(c, 3.0)), d);
      out.push(add(b, mul(add(sub(c, a), mul(add(second, mul(third, t)), t)), 0.5 * t)));
    }
  return [...out, stations[top]];
}
const oval = () => range(0, 48).map((j) => {
  const a = (Math.PI * j) / 48.0, x = 2.68 * Math.sin(a);
  return [0.0 - 1.76 * Math.cos(a), 0.0 - x, x];
});
const palette = (ids) => [...ids.map((id) => plants.variety(id)), { id: 'stone', title: 'Stone', swatch: '#aea396', r: 0.14 }];
const camera = (fov, pitch, x, y, z, dist) =>
  ({ fov, yaw: 0.0, polar: Math.PI * 0.5 - pitch, dist, target: [x, y - dist * Math.sin(pitch), z - dist * Math.cos(pitch)] });
const CREDIT = 'Supplied photograph';
export const STUDIES = [
  { id: 'ribbon', name: 'Ribbon', site: 'Fence border', width: 6.0, depth: 9.36, light: 1, cover: 0,
    photo: 'ribbon-border', extension: '.png', credit: CREDIT, aspect: 896 / 1200, edge: rail(RIBBON),
    focus: camera(60, 0.46, 0.3, 1.5, 5.25, 3.0),
    palette: palette(['coneflower', 'salvia', 'stipa', 'rose', 'snow', 'lobelia', 'coral', 'hosta', 'spurge', 'susan', 'dahlia', 'lavender', 'white', 'maple', 'clematis']) },
  { id: 'island', name: 'Island', site: 'Sunny island', width: 5.36, depth: 3.52, light: 0, cover: 0,
    photo: 'driveway-island', extension: '.png', credit: CREDIT, aspect: 1365 / 768, edge: oval(),
    focus: camera(31, 0.18, 0.60, 1.0, 3.95, 3.72),
    palette: palette(['patriot', 'salvia', 'lavender', 'rosemary', 'orange', 'lemon', 'scarlet', 'velvet', 'snow']) },
  { id: 'walk', name: 'Rose walk', site: 'Curved island', width: 4.8, depth: 9.0, light: 0, cover: 0,
    photo: 'rose-walk', extension: '.png', credit: CREDIT, aspect: 478 / 641, edge: rail(WALK),
    focus: camera(57, 0.32, -0.30, 1.62, 6.0, 4.9),
    palette: palette(['standard', 'damask', 'blush', 'white', 'blue', 'lavender', 'salvia', 'susan', 'coneflower', 'orange', 'lemon', 'scarlet', 'velvet', 'pink', 'snow']) }];
export function span(edge, z) {
  const i = range(1, edge.length - 1).filter((j) => z <= edge[j][0])[0];
  const a = edge[i - 1], b = edge[i];
  return add(a, mul(sub(b, a), (z - a[0]) / (b[0] - a[0])));
}
// A cross section of plantable soil. Allow for the paving stones and
// the broad gravel channel along the ribbon. Both ends may be pointed.
export function bounds(study, z) {
  const row = span(study.edge, z);
  return [row[1] + (study.id === 'ribbon' ? 0.285 : 0.10), row[2] - 0.062];
}
const clear = (x, z, p, r) => (p.x - x) ** 2 + (p.z - z) ** 2 >= (r + p.r) ** 2;
export function inside(doc, p) {
  const study = STUDIES[doc.study - 4];
  const rail = study.edge;
  return p.z - p.r >= rail[0][0] && p.z + p.r <= rail[rail.length - 1][0] &&
    range(-2, 2).every((i) => {
      const row = bounds(study, p.z + i * p.r * 0.5);
      const dx = p.r * Math.sqrt(1.0 - i * i * 0.25);
      return p.x - dx >= row[0] && p.x + dx <= row[1];
    }) &&
    (doc.study !== 4 || clear(0.69, 3.82, p, 0.114)) &&
    (doc.study !== 6 || (clear(-0.1, 3.79, p, 0.13) && clear(0.255, 4.02, p, 0.017) && clear(0.723, 3.35, p, 0.017)));
}
// Anchors describe the centres of drifts, with optional individual scale.
// The seed varies heading, shoot habit and height without scattering the
// colour blocks that give each planting its identity.
const BORDER = [
  ['hosta', 1.16, 3.58, 1.25], ['hosta', 1.44, 3.98], ['clematis', -2.34, -4.212, 1.02],
  ['coral', 0.65, 3.42, 1.18], ['lobelia', 0.32, 3.59, 1.16], ['lobelia', 0.94, 4.05, 1.24],
  ['lobelia', 1.27, 4.21], ['rose', 0.28, 2.96, 1.16], ['rose', 0.59, 2.99, 1.17], ['rose', 0.13, 3.18, 0.89],
  ['snow', -0.19, 3.01, 1.09], ['snow', -0.31, 2.80, 1.19], ['snow', -0.11, 2.74],
  ['lobelia', -0.41, 2.25, 1.2], ['lobelia', -0.32, 2.46], ['stipa', 0.29, 2.27, 1.25],
  ['spurge', 1.06, 2.85, 1.11], ['spurge', 1.39, 2.79], ['spurge', 1.34, 3.14, 1.17],
  ['susan', 0.81, 2.20], ['susan', 1.1, 2.37, 0.92], ['dahlia', 1.38, 2.30, 1.04],
  ['coneflower', 0.91, 1.47, 1.12], ['coneflower', 1.25, 1.18, 1.06], ['coneflower', 0.84, 0.87],
  ['salvia', 0.22, 1.13, 0.97], ['salvia', 0.44, 0.70, 1.05], ['salvia', 0.07, 0.63, 0.89],
  ['salvia', 0.41, 0.19, 0.92], ['susan', -0.25, 0.54, 0.68], ['susan', -0.17, 0.91, 0.64],
  ['snow', -0.29, 1.48, 1.17], ['snow', -0.4, 1.75, 1.12], ['rose', -0.06, 1.8, 0.86],
  ['hosta', 0.93, 0.31], ['coral', 1.45, 1.73], ['hosta', 1.92, 2.95], ['snow', 1.87, 3.53],
  ['maple', -0.31, -0.65], ['hosta', -0.14, -0.06, 1.26], ['lobelia', -0.598, 0.02],
  ['coral', -0.81, -0.37, 1.24], ['snow', -1.15, -0.7, 1.28], ['snow', -1.38, -0.97],
  ['lavender', -1.59, -1.41, 0.77], ['stipa', -1.01, -1.57, 1.22], ['susan', -1.59, -2.03],
  ['white', -1.04, -2.34, 1.31], ['white', -0.61, -2.26], ['spurge', -1.65, -2.62],
  ['lavender', -1.61, -3.11], ['white', -1.14, -3.48, 1.39], ['rose', -1.61, -3.88, 1.13],
  ['lavender', -2.13, -3.93], ['coral', -0.16, -1.76], ['spurge', 0.11, -1.1],
  ['hosta', 0.39, -0.61], ['lavender', 1.59, 3.48], ['stipa', 2.02, 3.92], ['rose', 0.37, 3.26, 0.86], ['snow', 0.016, 3.31, 0.77],
  ['spurge', 0.84, 2.79], ['hosta', 0.76, 2.50, 1.12], ['hosta', 0.04, 2.53], ['lobelia', -0.44, 1.99],
  ['susan', 1.31, 2.0], ['hosta', 1.66, 2.47], ['rose', 0.25, 1.71], ['hosta', 0.61, 1.88],
  ['coral', -0.72, -0.84], ['spurge', -0.39, -0.22], ['white', -0.5, -1.37], ['salvia', 0.64, -0.15],
  ['coral', 0.85, 3.55, 0.66], ['hosta', 1.09, 3.84, 0.88], ['lobelia', 0.134, 3.495, 0.64]];
const ISLAND = [
  ['patriot', -0.92, -0.28, 1.24], ['patriot', 1.45, -0.13, 1.04], ['rosemary', 0.29, -0.75, 1.02],
  ['rosemary', 0.64, -0.57, 0.98], ['rosemary', -0.12, -0.60], ['rosemary', -0.04, 0.38, 0.49],
  ['salvia', -0.62, 0.40, 0.66], ['salvia', -0.38, 0.54, 0.63], ['salvia', 0.57, 0.36, 0.69], ['salvia', 0.85, 0.35, 0.63],
  ['lavender', -0.22, -0.08, 1.54], ['lavender', 1.08, -0.71, 1.55], ['lavender', 1.63, -0.84, 1.37],
  ['lavender', 1.99, -0.14], ['lavender', -1.57, -0.24], ['orange', 0.37, 1.04, 1.11],
  ['orange', 0.12, 0.94, 0.91], ['orange', -0.62, 1.0], ['orange', 1.29, 0.56], ['orange', 1.89, 0.17],
  ['orange', 2.23, 0.13], ['orange', 2.28, -0.37], ['orange', 0.87, -0.28, 1.48], ['orange', -1.06, 0.72],
  ['lemon', 1.58, 0.78, 1.12], ['lemon', 1.38, 1.04], ['lemon', -0.99, 0.45, 1.28],
  ['scarlet', -0.28, 1.02, 1.14], ['scarlet', 0.84, 0.98, 1.19], ['scarlet', 1.11, 0.79, 1.24],
  ['velvet', 1.11, 1.29, 1.09], ['velvet', -0.3, 1.35, 1.09], ['velvet', 2.0, -0.52], ['velvet', -1.06, 1.05],
  ['snow', -0.76, 1.39], ['snow', -0.97, 1.29], ['snow', 0.02, 1.49], ['snow', 0.28, 1.49], ['snow', 0.53, 1.48],
  ['snow', 0.79, 1.42], ['snow', 0.64, 1.26], ['snow', 0.14, 1.30], ['snow', 1.65, 1.04], ['snow', 1.9, 0.82],
  ['snow', 2.08, 0.63], ['snow', 2.29, 0.38], ['snow', 2.45, 0.03], ['snow', 2.49, -0.26],
  ['patriot', -1.64, 0.39, 0.84], ['salvia', -1.42, 0.92, 0.7], ['orange', -1.76, 0.82],
  ['lemon', -1.92, 0.25], ['velvet', -2.2, 0.38], ['orange', -2.21, -0.12], ['lavender', -1.27, -0.83],
  ['salvia', -0.63, -1.11], ['orange', 0.05, -1.24], ['scarlet', 0.66, -1.28], ['velvet', 1.21, -1.12], ['lemon', 1.75, 0.51], ['snow', 1.45, 1.19, 0.84],
  ['velvet', 1.29, 1.26, 0.74], ['scarlet', 0.61, 0.90, 1.05], ['orange', -0.54, 1.24],
  ['rosemary', -0.03, 0.64, 0.52], ['snow', -0.13, 1.56, 0.84]];
const WALKING = [
  ['standard', -0.76, 0.0, 0.91], ['standard', 1.03, -2.55, 0.85],
  ['orange', 0.15, 4.09, 0.77], ['scarlet', 0.39, 3.75, 1.22], ['velvet', -0.08, 3.29, 1.32],
  ['lavender', -0.75, 3.38, 0.93], ['lavender', -0.92, 3.13, 0.87],
  ['snow', -1.084, 3.16, 0.60], ['lemon', -1.20, 2.965, 0.93], ['pink', -1.37, 2.68],
  ['pink', -1.53, 2.36], ['orange', -1.55, 2.05], ['lemon', -1.41, 1.84],
  ['white', -0.79, 2.62, 0.91], ['white', -0.57, 2.31], ['blue', -1.0, 2.0, 1.1], ['blue', -1.28, 2.15],
  ['salvia', -0.29, 2.66, 0.51], ['salvia', 0.02, 2.37, 0.58], ['coneflower', 0.65, 3.07, 0.47],
  ['coneflower', 0.82, 2.75, 0.49], ['susan', 0.34, 2.75], ['susan', 0.65, 2.41],
  ['susan', 0.31, 2.17], ['susan', 0.66, 1.93], ['susan', 0.35, 1.62, 0.86], ['susan', 0.07, 1.90, 0.95],
  ['damask', -0.4, 1.77], ['blush', -0.11, 1.54], ['damask', -0.18, 1.17], ['blush', 0.08, 0.85],
  ['blush', -0.72, 1.16], ['damask', -0.55, 0.66], ['damask', -0.23, 0.42], ['lemon', -0.51, 0.13],
  ['lavender', -1.28, 1.35], ['lavender', -1.22, 0.83], ['pink', -1.54, 1.53],
  ['velvet', 0.36, 1.21], ['lavender', 0.31, 0.44], ['lavender', 0.43, -0.11], ['scarlet', 0.51, -0.51],
  ['lavender', 0.89, -0.97], ['lavender', 1.36, -1.6], ['lavender', 1.7, -1.92],
  ['orange', 1.71, -2.45], ['orange', 1.36, -2.29], ['susan', 1.77, -2.91, 0.78], ['susan', 1.4, -2.86],
  ['damask', 1.4, -3.46], ['blush', 0.94, -3.73], ['pink', 0.57, -2.97], ['pink', 0.41, -2.32],
  ['scarlet', 0.19, -1.85], ['orange', 0.15, -1.37], ['blue', 0.62, -1.8], ['white', 0.73, -2.2],
  ['lemon', 0.07, -0.77], ['damask', -0.24, -0.34], ['blush', -0.01, 0.01], ['pink', 0.36, -1.04],
  ['lavender', 0.11, -0.4], ['susan', 1.74, -3.76], ['white', -0.94, 1.59], ['coneflower', 0.52, 3.34, 0.53], ['susan', 0.14, 3.04, 0.94],
  ['susan', 0.46, 2.96, 0.88], ['susan', 0.06, 2.64, 0.94], ['susan', 0.48, 1.75, 0.76],
  ['salvia', -0.42, 2.91, 0.55], ['velvet', -0.23, 3.02], ['scarlet', 0.43, 3.48], ['velvet', 0.13, 3.36],
  ['white', -0.93, 2.83], ['blush', -0.27, 2.08], ['pink', 0.12, -2.08], ['damask', 0.91, -3.17],
  ['orange', 1.93, -2.73], ['lavender', 1.43, -1.98], ['pink', 0.67, -3.49]];
export function trials(doc) {
  const sites = [BORDER, ISLAND, WALKING][doc.study - 4];
  return sites.map((t, i) => {
    const id = t[0], k = 79 * i + doc.seed;
    const size = or(t[3], 1.0) * (0.96 + 0.08 * g.random(k));
    return { key: id + '-' + String(i), id, x: t[1], z: t[2], r: plants.variety(id).r * size,
      yaw: id === 'clematis' ? 0.0 : g.TAU * g.random(k + 15), size, pinned: false };
  });
}
