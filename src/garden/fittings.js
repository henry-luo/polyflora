// Port of garden/fittings.ls: small features of the reference beds.
// Profiles are [height, radius, value] in millimetres, traced back down the
// inside for a hollow vessel.
import * as bedding from '../flora/bedding.js';
import * as g from '../flora/geometry.js';
import * as p from '../flora/petals.js';
import * as tr from '../lambda/scene/transform.js';
import * as s from '../lambda/scene.js';
import { add, sub, mul, max, range } from '../lambda/core.js';

const TERRACOTTA = [0.7, 0.398, 0.245];
const COPPER = [0.66, 0.43, 0.33];
const WOOD = [0.46, 0.345, 0.252];
const solid = (id, m) =>
  s.element('mesh', { id, 'cast-shadow': true, 'receive-shadow': true }, [
    s.geometry(m.positions, { normals: m.normals, colors: m.colors, indices: m.indices }),
    s.material('standard', { color: '#ffffff', side: 'double', roughness: 0.83 })]);
function thrown(profile, col, pose, relief = false) {
  const points = [];
  profile.forEach((q, i) => {
    for (let j = 0; j <= 71; j++) {
      const a = 0.0 - (g.TAU * j) / 72.0;
      const u = relief && [9, 10, 11, 12].includes(i) ? Math.sin(a * 18.0) : 0.0;
      const pos = g.radial(a, q[1] * (1.0 + u * 0.041), q[0]);
      points.push(g.vertex(tr.point(pose, pos), mul(col, q[2] * (0.91 + 0.15 * g.random(i * 61 + j) + 0.077 * u))));
    }
  });
  return g.grid(profile.length - 1, 72, true, points);
}
function fallen() {
  const points = [];
  for (let i = 0; i <= 4; i++)
    for (let j = 0; j <= 4; j++) {
      const t = i * 0.25, x = (j - 2.0) * 0.5;
      const w = 2.0 + 13.0 * Math.sin(2.68 * t);
      points.push(g.vertex([x * w, 3.6 * t * t + 3.0 * x * x, 26.0 * t - 4.0 * x * x], mul([0.94, 0.293, 0.45], 0.68 + t * 0.38)));
    }
  const m = g.grid(4, 4, false, points);
  return s.element('mesh', { id: 'fallen', 'cast-shadow': true, 'receive-shadow': true,
    instances: range(0, 27).map((i) => {
      const t = g.random(i + 8);
      const q = i < 15 ? [465.0 + 131.0 * t, 2.0, 3815.0 + 108.0 * g.random(i)] : [-40.0 + t * 185.0, 2.0, 3320.0 + 105.0 * g.random(i)];
      return p.scaled(q, i * 4.1, 0.21 * t, 0.7 + 0.55 * t);
    }) }, [
    s.geometry(m.positions, { normals: m.normals, colors: m.colors, indices: m.indices }),
    s.material('standard', { color: '#ffffff', roughness: 0.94, side: 'double' })]);
}
const tipped = () =>
  solid('pot', thrown([[0, 2, 0.5], [0, 82, 0.69], [8, 85, 0.76], [125, 108, 0.91],
    [128, 117, 0.68], [165, 117, 1.06], [168, 114, 1.07], [168, 101, 1.0], [155, 98, 0.73],
    [14, 74, 0.23], [13, 2, 0.12]], TERRACOTTA, g.pose([753, 86, 3756], -0.76, -1.4)));
function planter() {
  const origin = [-100.0, 0.0, 3790.0];
  const profile = [[0, 128, 0.58], [12, 130, 0.93], [30, 114, 1.05], [33, 94, 0.79],
    [52, 90, 0.93], [74, 68, 0.96], [100, 58, 0.83], [116, 63, 0.96], [125, 58, 0.72],
    [137, 83, 0.73], [161, 105, 0.89], [212, 133, 0.97], [267, 138, 1.0],
    [298, 127, 0.79], [311, 130, 0.83], [318, 137, 0.98], [334, 137, 0.91],
    [341, 124, 0.71], [362, 117, 0.84], [384, 137, 0.99], [399, 166, 0.91],
    [411, 186, 1.01], [432, 191, 1.0], [443, 185, 1.07], [445, 165, 1.03], [407, 147, 0.71], [401, 1, 0.37]];
  const flowers = bedding.groups(bedding.variety('velvet'), 14);
  const points = [];
  for (let i = 0; i <= 5; i++)
    for (let j = 0; j <= 6; j++) {
      const t = i / 5.0, b = (j - 3.0) / 3.0;
      const w = (0.03 + max(0.0, Math.sin(t * 3.14)) ** 0.69) * (1.25 - 0.72 * t);
      points.push(g.vertex([w * b * 19.0, t * (1.0 - t) * 21.0, 42.0 * t - 9.0 * w * b * b],
        j === 0 || j === 6 ? [0.77, 0.78, 0.56] : mul([0.24, 0.41, 0.18], 0.86 + 0.19 * b)));
    }
  const vine = g.grid(5, 6, false, points);
  const stems = range(0, 13).map((i) => {
    const a = i * 2.4, drop = 151.0 + 168.0 * g.random(i);
    return range(0, 19).map((j) => {
      const t = j / 19.0;
      return add(origin, g.radial(a + 0.065 * Math.sin(i + t * 8.0), 22.0 + 184.0 * (1.0 - (1.0 - t) ** 4.0), 425 + 195.0 * t - (drop + 195) * t * t));
    });
  });
  const ivy = [];
  stems.forEach((path, i) => path.forEach((q, j) =>
    ivy.push(p.scaled(q, i * 2.4 + 1.3 * Math.cos(j * 3.14), 0.43 - j * 0.072, 0.85 + 0.55 * g.random(i * 7 + j)))));
  return s.element('group', {}, [
    solid('urn', thrown(profile, TERRACOTTA, g.pose(origin, 0.0), true)),
    solid('vines', g.merge(stems.map((path) => g.tube(path, path.map(() => 1.54), 4, p.GREEN)))),
    s.element('group', { id: 'urn-flowers', position: add(origin, [0, 407, 0]), scale: [0.83, 0.71, 0.83] },
      flowers.map((part) => {
        const m = part.mesh;
        return s.element('mesh', { instances: part.matrices, 'cast-shadow': true, 'receive-shadow': true }, [
          s.geometry(m.positions, { normals: m.normals, colors: m.colors, indices: m.indices }),
          s.material('standard', { side: 'double', color: '#f1ebff', roughness: 0.86 })]);
      })),
    s.element('mesh', { id: 'ivy', 'cast-shadow': true, 'receive-shadow': true, instances: ivy }, [
      s.geometry(vine.positions, { normals: vine.normals, colors: vine.colors, indices: vine.indices }),
      s.material('standard', { color: '#ffffff', side: 'double', roughness: 0.82 })])]);
}
const lights = () =>
  solid('lamps', g.merge([[245, 0, 4030], [708, 0, 3350]].map((q) =>
    thrown([[0, 9, 0.46], [273, 9, 0.61], [277, 23, 0.73], [297, 34, 0.71], [324, 35, 0.86],
      [328, 74, 0.75], [336, 74, 1.0], [347, 43, 1.04], [363, 24, 1.0], [375, 16, 0.96], [377, 2, 1.08]],
    COPPER, g.pose(q, 0.0)))));
function board(startPoint, endPoint, i) {
  const h = 1700.0 + 28.0 * g.random(i);
  const corners = [0.01, 0.034, 0.97, 0.989];
  const tint = mul([0.53, 0.512, 0.478], 0.76 + 0.28 * g.random(i * 43));
  const points = [];
  for (let j = 0; j <= 20; j++)
    for (let k = 0; k <= 12; k++) {
      const u = j / 20.0;
      const t = k < 2 ? corners[k] : k > 10 ? corners[k - 9] : (k - 1) * 0.1;
      const line = g.random(i * 37 + k), grain = g.random(i * 31 + k + j * 0.21);
      const edge = k === 0 || k === 12;
      const pos = add(p.mix(startPoint, endPoint, t), [edge ? 4.0 : 0.0, h * u, edge ? -3.0 : 0.0]);
      points.push(g.vertex(pos, mul(tint, (edge ? 0.53 : 0.85 + 0.19 * line + 0.106 * grain) * (0.6 + 0.4 * Math.sqrt(u)))));
    }
  return g.grid(20, 12, false, points);
}
function fence() {
  const corner = [-656.0, 0.0, -4400.0];
  const slats = range(-37, 51).map((i) => {
    const step = i < 0 ? [168.0, 0.0, 0.0] : [66.3, 0.0, 170.0];
    return board(add(corner, mul(step, i)), add(corner, mul(step, i + 1)), i);
  });
  const rails = range(0, 4).map((i) => {
    const at = [-2470.0 + 209.0 * i, 0.0, -4338.0];
    return g.tube([at, add(at, [0.0, 1530.0, 0.0])], [14.0, 14.0], 5, WOOD);
  });
  const crossed = [];
  for (let i = 0; i <= 3; i++)
    for (let j = 0; j <= 4; j++)
      for (const d of [-1, 1]) {
        const q = [-2365.0 + 209.0 * i, 150.0 + 306 * j, -4323.0], delta = [104.0 * d, 153.0, 0.0];
        crossed.push(g.tube([sub(q, delta), add(q, delta)], [8.0, 8.0], 4, WOOD));
      }
  return solid('timber', g.merge([...slats, ...rails, ...crossed]));
}
export const build = (id) =>
  s.element('group', { scale: [0.001, 0.001, 0.001] }, [
    id === 'ribbon' ? fence() : null,
    id === 'ribbon' ? tipped() : null,
    id === 'ribbon' ? fallen() : null,
    id === 'walk' ? planter() : null,
    id === 'walk' ? lights() : null]);
