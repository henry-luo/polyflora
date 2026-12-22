// Port of garden/site.ls: the fixed parts of a landscape are built
// separately from the edited crowns.
import * as g from '../flora/geometry.js';
import * as p from '../flora/petals.js';
import * as s from '../lambda/scene.js';
import * as fittings from './fittings.js';
import * as land from './landscapes.js';
import * as v from '../lambda/scene/camera.js';
import { add, sub, mul, div, min, range, idiv } from '../lambda/core.js';

const SHADOW = { 'cast-shadow': true, 'receive-shadow': true };
function mesh(id, m, tint) {
  const uvs = [];
  for (let i = 0; i <= idiv(m.positions.length, 3) - 1; i++) {
    const j = i * 3;
    uvs.push(m.positions[j] * 2.3, m.positions[j + 2] * 2.3);
  }
  return s.element('mesh', { id, ...SHADOW }, [
    s.geometry(m.positions, { normals: m.normals, colors: m.colors, indices: m.indices, uvs }),
    s.material('standard', { 'normal-texture': 'stonenormal', color: tint, side: 'double', roughness: 0.93 })]);
}

function floor_strip(study, asphalt) {
  const rail = study.edge;
  const rows = rail.length - 1;
  const pts = rail.flatMap((q) => [1, 2].map((i) => [q[i], 0.0, q[0]]));
  return s.element('mesh', { id: 'mulch', 'receive-shadow': true }, [
    s.geometry(pts.flat(), { normals: pts.flatMap(() => [0.0, 1.0, 0.0]),
      uvs: pts.flatMap((q) => [q[0] * 2.1, q[2] * 2.1]),
      indices: range(0, rows - 1).flatMap((i) => { const j = i * 2; return [j, j + 2, j + 1, j + 1, j + 2, j + 3]; }) }),
    s.material('standard', { color: asphalt ? '#502f22' : '#493428', texture: 'soilalbedo',
      'normal-texture': 'soilnormal', roughness: 1.0, side: 'double' })]);
}
const point = (row, j) => [row[j], 0.0, row[0]];
function perimeter(study) {
  const rows = study.edge;
  const n = rows.length;
  const path = [...rows.map((q) => point(q, 1)),
    ...(study.id === 'ribbon' ? [] : range(2, n).map((i) => point(rows[n - i], 2)))];
  const arc = path.slice(1).reduce((out, x) => {
    const a = out[out.length - 1];
    const d = sub(x, a.p);
    return [...out, { p: x, u: a.u + Math.sqrt(v.dot(d, d)) }];
  }, [{ p: path[0], u: 0.0 }]);
  const total = arc[arc.length - 1].u;
  const count = Math.trunc(total / (study.id === 'ribbon' ? 0.258 : 0.221));
  const samples = range(0, count).map((j) => {
    const u = (total * j) / count;
    const i = range(1, arc.length - 1).filter((k) => arc[k].u >= u - 1e-7)[0];
    const a = arc[i - 1], b = arc[i];
    return p.mix(a.p, b.p, (u - a.u) / (b.u - a.u));
  });
  return samples.map((x, i) => {
    const d = sub(samples[i === count ? (study.id === 'ribbon' ? count : 1) : i + 1],
      samples[i === 0 ? (study.id === 'ribbon' ? 0 : count - 1) : i - 1]);
    return { p: x, n: div([d[2], 0.0, 0.0 - d[0]], Math.sqrt(v.dot(d, d))) };
  });
}
function paving(path, width, offset, tint) {
  const corners = [[0.013, -1.0], [0.013, 1.0], [0.987, 1.0], [0.987, -1.0]];
  return g.merge(range(1, path.length - 1).map((i) => {
    const a = path[i - 1], b = path[i];
    const col = mul(tint, 0.76 + 0.229 * g.random(i));
    const top = 0.012 + 0.004 * g.random(i + 33);
    const points = [];
    for (let j = 0; j <= 3; j++)
      for (const c of corners) {
        const u = j === 3 ? 0.499 + 0.002 * c[0] : j === 2 ? 0.011 + 0.978 * c[0] : c[0];
        const w = offset + width * c[1] * (j === 3 ? 0.001 : j === 2 ? 0.46 : 0.50);
        const pos = p.mix(add(a.p, mul(w, a.n)), add(b.p, mul(w, b.n)), u);
        points.push(g.vertex(add(pos, [0.0, j === 0 ? -0.02 : j === 1 ? top - 0.004 : top, 0.0]),
          mul(col, j === 0 ? 0.57 : j === 1 ? 0.84 : 1.0)));
      }
    return g.grid(3, 4, true, points);
  }));
}
function gravel(path, ribbon) {
  const points = [];
  if (ribbon) {
    for (let i = 1; i <= path.length - 1; i++)
      for (let j = 0; j <= 5; j++)
        for (let k = 0; k <= 4; k++) {
          const key = i * 36 + j * 6 + k;
          const a = path[i - 1], b = path[i], u = (j + 0.96 * g.random(key)) / 6.0;
          const d = 0.084 + 0.041 * k + 0.033 * g.random(key + 1);
          points.push(p.mix(add(a.p, mul(d, a.n)), add(b.p, mul(d, b.n)), u));
        }
  } else {
    for (let i = 0; i <= 51; i++)
      for (let j = 0; j <= 42; j++) {
        const key = i * 54 + j, z = 2.63 + i * 0.036 + 0.012 * g.random(key);
        const x = 0.09 - j * 0.032 + 0.016 * g.random(key + 11), row = land.span(land.STUDIES[2].edge, z);
        if (x > row[1] + 0.145 && x < 0.047 + 0.18 * Math.sin(z * 3.1) && z > 3.11 + 0.38 * x) points.push([x, 0.0, z]);
      }
  }
  return s.element('group', { id: 'gravel', scale: [0.001, 0.001, 0.001] }, range(0, 3).map((j) => {
    const pebble = [];
    for (let i = 0; i <= 5; i++)
      for (let k = 0; k <= 6; k++) {
        const t = 3.136 * (i * 0.2 - 0.5);
        const c = 0.81 + 0.186 * g.random(i * 7 + k + j);
        pebble.push(g.vertex(g.radial(0.0 - (g.TAU * k) / 7, c * Math.cos(t), Math.sin(t)), mul([c, c, c], 0.83 + 0.17 * Math.sin(t))));
      }
    const m = g.grid(5, 7, true, pebble);
    const instances = [];
    points.forEach((q, i) => {
      if (i % 4 !== j) return;
      instances.push(g.pose(add(mul(q, 1000.0), [0.0, 6.0 + 7.0 * g.random(i), 0.0]), i * 7.1, 0.48 * Math.sin(i * 35),
        24.0 + 9.0 * g.random(i + 2), 13.0 + 7.0 * g.random(i + 4), 25.0 + 14.0 * g.random(i + 6)));
    });
    return s.element('mesh', { ...SHADOW, instances }, [
      s.geometry(m.positions, { normals: m.normals, colors: m.colors, indices: m.indices }),
      s.material('standard', { side: 'double', roughness: 0.89, color: ribbon
        ? ['#f1e1c8', '#fffcf4', '#d2bfa8', '#afa08f'][j] : ['#fafafa', '#dbe3f7', '#e9f3ff', '#ffffff'][j] })]);
  }));
}
// Place Plant's horizon trees beyond the planting. A second, lower belt
// hides the distant ground plane. Leave a break over the lawn at left.
function trees(study) {
  const park = study.id === 'walk';
  const island = study.id === 'island';
  return s.element('group', { id: 'grove' }, range(0, 3).map((j) =>
    s.element('mesh', { instances: range(0, 15).map((i) => {
      const k = i + 72 * j, x = (i - 7.5) * (j === 0 ? 3.4 : 2.53) + 1.5 * g.random(k);
      const gap = park && x < -3.52, low = j >= 2;
      const z = low ? (island ? -6.6 : -14.8) - g.random(k + 9) * 4.0 : -13.5 - 10.2 * g.random(k + 120);
      const size = low ? 2.2 + 1.6 * g.random(k) : gap ? 1.34 + g.random(k) * 0.67
        : park ? 3.35 + 1.95 * g.random(k) : 4.0 + g.random(k) * 5.0;
      const h = low ? (gap ? 1.48 : island ? 1.46 : 2.15) : size;
      return g.pose([x, h - size, z], 0.24 * Math.sin(i), 0.0, size * (i % 2 === 1 ? -1.0 : 1.0), size, 1.0);
    }) }, [
      s.geometry([-0.5, 0.0, 0.0, 0.5, 0.0, 0.0, 0.5, 1.0, 0.0, -0.5, 1.0, 0.0],
        { normals: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], uvs: [0, 0, 1, 0, 1, 1, 0, 1], indices: [0, 1, 2, 0, 2, 3] }),
      s.material('standard', { texture: 'grove' + String(j === 3 ? 2 : j % 3), color: island && j === 1 ? '#ab3948'
        : j === 2 ? '#5e762d' : j === 3 ? '#8b9e3d' : '#a0b886',
      roughness: 1.0, side: 'double', 'alpha-mode': 'mask', 'alpha-cutoff': 0.41 })])));
}
// Broad, alternating passes in the turf, receding towards the tree line.
// Keep the soil at zero so the original marker coordinates stay planar.
export function lawn() {
  const bands = 52;
  const span = 0.85;
  const points = [];
  for (let i = 0; i <= bands; i++)
    for (let j = 0; j <= 1; j++) {
      const z = 16.0 - i * span, x = (j - 0.5) * 64.0, shade = i % 2 === 1 ? 0.88 : 1.0;
      points.push({ p: [x, -0.008, z], uv: [x * 0.43, z * 0.43], c: mul([0.648, 0.789, 0.458], shade) });
    }
  return s.element('mesh', { id: 'lawn', 'receive-shadow': true }, [
    s.geometry(points.flatMap((q) => q.p), { normals: points.flatMap(() => [0.0, 1.0, 0.0]),
      uvs: points.flatMap((q) => q.uv), colors: points.flatMap((q) => q.c),
      indices: range(0, bands - 1).flatMap((i) => { const j = i * 2; return [j, j + 1, j + 2, j + 1, j + 3, j + 2]; }) }),
    s.material('standard', { color: '#ffffff', texture: 'lawnalbedo', 'normal-texture': 'lawnnormal',
      'metal-rough-texture': 'lawnroughness', metalness: 0.0, roughness: 1.0 })]);
}
function green(study) {
  const raised = study.id === 'island';
  const edge = raised ? -4.3 : -5.1;
  const points = [];
  for (let i = 0; i <= 20; i++)
    for (let j = 0; j <= 44; j++) {
      const x = j * 1.5 - 33.0, d = i * 1.45;
      const h = raised ? 0.08 : 0.023 * d + (0.23 * Math.sin(x * 0.34 + d * 0.28) + 0.23 * Math.cos(x * 0.51 - d * 0.32)) * min(1.0, d / 10.0);
      points.push(g.vertex([x, h, edge - d], mul([0.74, 0.94, 0.53], 0.93 + 0.063 * Math.sin(i * 0.3 + j * 0.39))));
    }
  const surface = g.grid(20, 44, false, points);
  const uvs = [];
  for (let i = 0; i <= 20; i++) for (let j = 0; j <= 44; j++) uvs.push(j * 0.75, i * 0.73);
  return s.element('group', {}, [
    s.element('mesh', { id: 'turf' }, [
      s.geometry(surface.positions, { normals: surface.normals, colors: surface.colors, indices: surface.indices, uvs }),
      s.material('standard', { side: 'double', texture: 'lawnalbedo', color: raised ? '#73874e' : '#f2ffc2', roughness: 0.99 })]),
    raised ? s.element('mesh', {}, [
      s.geometry([-32, 0.08, edge, 32, 0.08, edge, -32, -0.01, edge, 32, -0.01, edge],
        { normals: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], indices: [0, 2, 1, 1, 2, 3] }),
      s.material('standard', { color: '#86847a', roughness: 0.97, side: 'double' })]) : null]);
}
export const resources = (root) =>
  ['235-white-oak', '48-sweetgum', '2-red-maple'].map((name, j) => s.texture(root + '/horizon/' + name + '.png',
    { id: 'grove' + String(j), 'min-filter': 9987, 'color-space': 'srgb' }));
export function build(study) {
  const path = perimeter(study);
  const ribbon = study.id === 'ribbon';
  const island = study.id === 'island';
  return s.element('group', { id: 'site' }, [
    floor_strip(study, island),
    mesh('edging', paving(path, ribbon ? 0.127 : 0.158, 0.0, ribbon ? [0.97, 0.965, 0.94] : [0.776, 0.702, 0.65]), '#ffffff'),
    ribbon ? mesh('kerb', paving(path, 0.037, 0.298, [0.6, 0.58, 0.54]), '#ffffff') : null,
    !island ? gravel(path, ribbon) : null,
    trees(study),
    !ribbon ? green(study) : null,
    fittings.build(study.id)]);
}
