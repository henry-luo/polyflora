// Port of PolyWorld's Flora v2 floraison.ls and Plant flowers.ls. Whorls
// are tessellated once per level, then placed on every flowering site.
import data from '../../data/flora/floraison.json' with { type: 'json' };
import { add, subtract, cross, times, dot, unit } from '../lambda/scene/camera.js';
import { merge, sweep } from '../lambda/procart/primitive.js';
import { placed_bounds } from '../plant/specimen.js';
import { layout, tilt } from './diagram_layout.js';
import { Rng } from './diagram_rng.js';

const { sin, cos, PI } = Math, deg = PI / 180, golden = PI * (3 - Math.sqrt(5));
const up = [0, 1, 0], xAxis = [1, 0, 0], zAxis = [0, 0, 1];
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const sample = (x, level, min) => Math.max(min, Math.round(x * [1, .66, .4][level]));
const fields = (sp, pattern) => [...sp.patterns[pattern].controls, ...sp.fields];
export function controls(sp, pattern = sp.diagram.pattern) {
  return fields(sp, pattern).map(c => [c.key, c.name, c.min, c.max, c.step,
    c.dropdown ? Object.keys(c.dropdown).map(title => ({ title })) : c.kind, c.group]);
}
export const FORMS = data.map(sp => ({ ...sp, controls: controls(sp) }));
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

function grid(rows, cols, point, sphere = false) {
  const positions = [], normals = [], uvs = [], indices = [], stride = cols + 1;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const t = i / cols, u = j / rows;
    positions.push(...point(u, t));
    uvs.push(t, sphere ? 1 - u : u);
    if (j === rows || i === cols) continue;
    const a = j * stride + i, b = a + stride;
    if (sphere) indices.push(a, b, a + 1, b, b + 1, a + 1);
    else indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return { positions, normals, uvs, indices };
}
function blade(r, rows, cols) {
  const m = grid(rows, cols, (u, t) => {
    const w = 2 * t - 1, arc = sin(PI * u), round = r.roundTip ?? 0, sharp = r.tipSharpness ?? .5;
    const profile = (r.baseWidth ?? .11) * (1 - u) + (.018 + round) * u + .88 * arc * (1 + (.5 - sharp) * u * u);
    const wave = sin(2 * PI * u * (r.ruffleFrequency ?? 0)) * (r.ruffleAmplitude ?? 0);
    const x = r.length * (wave * w * w * u - .14 * arc * w * w), z = w * r.width * profile * .5;
    const twist = (r.twist ?? 0) * deg * u;
    const back = u ** 4 * ((r.cleft ?? 0) * (1 - Math.abs(w)) + (round * .24 + .1 * sharp) * w * w);
    return [r.length * (r.curl ?? 0) * u * u + x * cos(twist) - z * sin(twist),
      r.length * u * (1 - back), x * sin(twist) + z * cos(twist)];
  });
  function point(i, j) {
    const k = 3 * (Math.max(0, Math.min(rows, j)) * (cols + 1) + Math.max(0, Math.min(cols, i)));
    return m.positions.slice(k, k + 3);
  }
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++)
    m.normals.push(...unit(cross(subtract(point(i + 1, j), point(i - 1, j)), subtract(point(i, j + 1), point(i, j - 1)))));
  return m;
}
function ellipsoid(at, size, rings, sides) {
  const normals = [];
  const mesh = grid(rings, sides, (u, t) => {
    const a = u * PI, b = 2 * PI * t, n = [sin(a) * cos(b), cos(a), -sin(a) * sin(b)];
    normals.push(...unit(n.map((x, i) => x / size[i])));
    return n.map((x, i) => x * size[i] * .5 + at[i]);
  }, true);
  return { ...mesh, normals };
}
function pose(mesh, origin, axis, across, size = 1) {
  const z = cross(across, axis);
  const apply = (a, scale) => a.map((_, i) => {
    const k = i % 3, j = i - k;
    const value = across[k] * a[j] + axis[k] * a[j + 1] + z[k] * a[j + 2];
    return scale ? origin[k] + value * size : value;
  });
  return { ...mesh, positions: apply(mesh.positions, true), normals: apply(mesh.normals, false) };
}
function organs(r, level) {
  const sides = sample(r.segments ?? 8, level, 4), rings = [5, 3, 2][level], h = r.length;
  const part = (mesh, suffix = '', color = r.color) => ({ key: r.id + suffix, mesh, color });
  if (['petal', 'sepal'].includes(r.role))
    return [{ ...part(blade(r, sample(r.resolution, level, 4), sample(r.resolution / 2, level, 2))), double: true }];
  if (r.role === 'floret') return [part(sweep([[0, 0, 0], [0, h * .58, 0], [0, h, 0]],
    [.21, .4, .25].map(x => r.width * x), sides, true))];
  const pistil = r.role === 'pistil', steps = r.bend || r.droop ? [7, 5, 3][level] : 1;
  const path = seq(steps + 1, i => {
    const u = i / steps;
    return [h * r.bend * u * u, h * u * (1 - .48 * r.droop * u * u), 0];
  });
  const radii = pistil ? seq(steps + 1, i => r.baseRadius + (r.tipRadius - r.baseRadius) * i / steps) : r.filamentRadius;
  const end = path[steps], lobes = r.lobes ?? 1, s = r.stigmaRadius;
  const tip = pistil ? merge(seq(lobes, i => {
    const a = 2 * PI * i / lobes, d = lobes === 1 ? 0 : s * .73;
    return ellipsoid(add(end, [d * cos(a), 0, d * sin(a)]), [2 * s, 1.7 * s, 2 * s], rings, sides);
  })) : ellipsoid(end, [r.antherWidth, r.antherLength, r.antherHeight], rings, sides);
  return [part(sweep(path, radii, sides, false), '-shaft', pistil ? r.color : '#eee2b1'), part(tip, '-tip')];
}
function templates(p, rows, level) {
  const h = p.receptacleHeight, peak = p.receptacleBulgePosition, n = sample(p.receptacleSamples, level, 4);
  const lower = Math.max(1, Math.min(n - 1, Math.round(n * peak)));
  const heights = seq(n + 1, i => i <= lower ? peak * i / lower : peak + (1 - peak) * (i - lower) / (n - lower));
  const smooth = u => u * u * (3 - 2 * u), bulge = p.receptacleBulgeRadius;
  const radii = heights.map(u => u <= peak ? p.receptacleBaseRadius + (bulge - p.receptacleBaseRadius) * smooth(u / peak)
    : bulge + (p.receptacleTopRadius - bulge) * smooth((u - peak) / (1 - peak)));
  const base = sweep(heights.map(u => [0, h * u, 0]), radii, sample(p.receptacleSegments, level, 6), true);
  const parts = [{ key: 'receptacle', mesh: base, color: p.receptacleColor }];
  for (const r of rows) if (r.count) for (const q of organs(r, level)) {
    const mesh = merge(seq(r.count, i => {
      const a = r.rotation * deg + i * (r.spacing === 1 ? golden : 2 * PI / r.count);
      const d = r.radius * (r.spacing === 1 ? Math.sqrt((i + .5) / r.count) : 1);
      return pose(q.mesh, [cos(a) * d, r.height * h, sin(a) * d], tilt(a, r.tilt * deg), tilt(a, r.tilt * deg + PI / 2));
    }));
    parts.push({ ...q, mesh });
  }
  return parts;
}
function matrix(b) {
  const y = b.direction, upright = b.gravityAligned && Math.abs(y[1]) < .98;
  const base = upright ? up : Math.abs(y[0]) < .9 ? xAxis : zAxis;
  const a = unit(subtract(base, times(y, dot(base, y))));
  const x = upright ? a : add(times(a, cos(b.angle)), times(cross(a, y), sin(b.angle)));
  return [...times(x, b.scale), 0, ...times(y, b.scale), 0, ...times(cross(x, y), b.scale), 0, ...times(b.at, 1000), 1];
}
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function group(q, matrices = [identity], size = 1000, flower = false) {
  const tint = rgb(q.color), positions = q.mesh.positions.map(x => x * size);
  return { kind: (flower ? 'flower-' : '') + q.key, matrices,
    mesh: { ...q.mesh, positions, colors: positions.map((_, i) => tint[i % 3]) },
    material: { encoding: 'srgb', roughness: .73, transmission: q.double ? .26 : .08, atlas: false } };
}
export function generate(sp, req, level) {
  if (![0, 1, 2].includes(level) || req.host || req.binding) throw Error('Expected a standalone diagram at L0, L1 or L2');
  const s = sp.diagram, pattern = req.plant.inflorescence ?? s.pattern, p = { id: sp.id };
  if (!Number.isInteger(pattern) || !sp.patterns[pattern]) throw Error('Invalid inflorescence');
  for (const c of fields(sp, pattern)) {
    const v = req.plant[c.key] ?? c.value;
    if (req.plant[c.key] != null && (c.kind === 'color' ? !/^#[\da-f]{6}$/i.test(v) : !Number.isFinite(v) || v < c.min || v > c.max || (c.step === 1 && !Number.isInteger(v))))
      throw Error('Invalid Floraison setting ' + c.key);
    p[c.key] = v;
  }
  const rng = new Rng(s.id + ':' + p.seed), height = p.flowerHeight * (.97 + .06 * rng.next());
  const yaw = 2 * PI * rng.next(), bend = height * (.065 * rng.next() - .0325), size = p.flowerSize;
  const profile = { ...sp.patterns[pattern].profile, ...p };
  const { blooms, stems } = layout([bend, height, 0], pattern, p.flowerAxis ?? s.axis, p.flowerBranches ?? s.branches,
    yaw, (p.flowerDivergence ?? s.divergence) * deg, s.stemRadius, p.flowerDepth ?? s.depth, p.flowerRatio ?? s.ratio, profile, p.flowerTilt ?? s.bloomTilt);
  if (pattern === 0 && s.bilateral) blooms[0].gravityAligned = true;
  if (pattern === 7 && s.terminalFlorets) {
    const n = Math.min(s.terminalFlorets, Math.max(1, Math.floor(180 / blooms.length)));
    for (const b of [...blooms]) for (let i = 1; i < n; i++) {
      const angle = b.angle + i * golden, offset = [cos(angle), .25, sin(angle)];
      const at = add(b.at, times(offset, size * b.scale * .88));
      stems.push({ from: b.at, to: at, width: s.stemRadius * .17 });
      blooms.push({ at, angle, direction: unit(add(b.direction, times(offset, .48))), scale: b.scale * .84 });
    }
  }
  const sides = [12, 8, 5][level];
  const root = sweep(seq(7, i => [bend * (i / 6) ** 2, height * i / 6, 0]), seq(7, i => s.stemRadius * (1 - .3 * i / 6)), sides, true);
  const wood = merge([root, ...stems.map(({ from, to, width }) => {
    const d = subtract(to, from), mid = times(add(from, to), .5);
    mid[1] -= .12 * Math.sqrt(d[0] ** 2 + d[2] ** 2);
    return sweep([from, mid, to], [width, width * .83, width * .66], sides, false);
  })]);
  const groups = [group({ mesh: wood, key: 'stem', color: s.stemColor })];
  if (p.flowerLeaves) {
    const leaf = blade({ length: s.leafLength, width: s.leafWidth, curl: s.basal ? .17 : -.10 }, [9, 6, 4][level], [4, 4, 2][level]);
    const mesh = merge(seq(p.flowerLeaves, i => {
      const u = (i + .5) / p.flowerLeaves, a = yaw + i * golden, t = (s.basal ? 70 - 27 * u : 59 - 24 * u) * deg;
      const k = s.basal ? .045 + .09 * u : .14 + .66 * u;
      return pose(leaf, [bend * k * k, height * k, 0], tilt(a, t), tilt(a, t + PI / 2), 1 - .36 * u);
    }));
    groups.push(group({ key: 'leaves', color: s.leafColor, double: true, mesh }));
  }
  const diagram = s.diagram.map(q => {
    const row = { ...q };
    for (const k of Object.keys(q)) row[k] = p['whorl-' + q.id + '-' + k] ?? q[k];
    return row;
  });
  const count = diagram.reduce((n, q) => n + q.count, 0) * blooms.length;
  const poses = blooms.map(matrix);
  for (const q of templates(p, diagram, Math.max(level, count > 2600 ? 2 : count > 1250 ? 1 : 0)))
    groups.push(group(q, poses, size * 1000, true));
  return { version: 2, generator: 'flora', id: sp.id, species: sp.title, latin: sp.latin, request: req, level, settings: p,
    groups, diagram, diameter: size * 2000, metres_per_unit: .001, bounds: placed_bounds(groups),
    heads: blooms.map((b, slot) => ({ slot, pos: times(b.at, 1000), axis: b.direction, diameter: 2000 * size * b.scale })),
    triangles: groups.reduce((n, g) => n + g.matrices.length * g.mesh.indices.length / 3, 0) };
}
