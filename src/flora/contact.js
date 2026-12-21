// Port of flora/contact.ls. Stages B–D run in the generator. Each
// proposal pivots about the same attachment. Frames are orthogonal and
// retain the original (possibly non-uniform) scale.
import * as growth from './growth.js';
import * as batch from './mesh_batch.js';
import { add, sub, mul, div, max, min, sum, range } from '../lambda/core.js';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => Math.sqrt(dot(a, a));
const axis = (m, i) => [m[i], m[i + 1], m[i + 2]];
const sq = (x) => x * x;

// Sample the longitudinal profile of the actual stage mesh. +Z is the
// midrib. Fit the exposed part between the quarter and three-quarter
// stations. Include cupping in the normal clearance, and the rounded belly
// of a succulent.
function station(mesh, row, cols, solid) {
  const j = 3 * row * cols;
  const y = mesh.positions;
  const top = y[j + 1];
  const mid = y[j + 1 + 3 * Math.trunc(cols / 2)];
  const edge = y[j + 1 + 3 * (solid ? Math.trunc(cols / 4) : cols - 1)];
  const rim = solid ? edge : (top + edge) * 0.5;
  return { y: solid ? (top + mid) * 0.5 : mid, z: y[j + 2 + 3 * Math.trunc(cols / 2)], rim, thick: solid ? Math.abs(top - mid) * 0.52 : 0.0 };
}
function profile(mesh, spec) {
  const n = spec.rows;
  const solid = spec.solid;
  const mid = station(mesh, Math.trunc(n / 2), spec.cols, solid);
  const low = station(mesh, solid ? Math.trunc(n / 3) : Math.trunc(n / 4), spec.cols, solid);
  const high = station(mesh, solid ? Math.trunc((n * 2) / 3) : Math.trunc((n * 3) / 4), spec.cols, solid);
  const slope = (high.y - low.y) / (high.z - low.z);
  const cup = mid.rim - mid.y;
  const h = max(spec.length * 0.027, mid.thick + Math.abs(cup) * 0.37);
  return { slope, mid: mid.y + cup * 0.32 + 0.052 * spec.length * slope, half: h };
}
function envelope(i, m, profile, spec, bend) {
  const side = axis(m, 0), up = axis(m, 4), along = axis(m, 8);
  const sy = norm(up), sz = norm(along);
  const length = spec.length * sz;
  const slope = profile.slope + 1.1 * bend;
  const z = add(along, mul(up, slope));
  const forward = div(z, norm(z));
  const normal = sub(up, mul(along, (slope * sy * sy) / (sz * sz)));
  const center = add(add(axis(m, 12), mul(along, spec.length * 0.552)), mul(up, profile.mid + bend * 0.3047 * spec.length));
  const w = mul(side, spec.width * 0.49);
  const h = mul(normal, (profile.half * sy) / norm(normal));
  const l = mul(forward, length * 0.454);
  const extent = [0, 1, 2].map((k) => Math.sqrt(w[k] * w[k] + h[k] * h[k] + l[k] * l[k]) + 0.055 * length);
  const n = div(normal, norm(normal));
  const radii = { w, h, l };
  return {
    i, m, c: center, ...radii, n, thickness: growth.radius(radii, n), z: forward, x: div(side, norm(side)),
    lo: sub(center, extent), hi: add(center, extent), length, bend, profile,
  };
}

// Sort on X once per pass. Cull whole blocks before individual 3D bounds.
function blocks(items) {
  const sorted = items.slice().sort((a, b) => a.c[0] - b.c[0]);
  const out = [];
  for (let i = 0; i <= Math.trunc((items.length - 1) / 16); i++) {
    const batch = [];
    for (let j = i * 16; j <= Math.min(items.length - 1, i * 16 + 15); j++) batch.push(sorted[j]);
    if (batch.length === 0) continue;
    out.push({ lo: min(batch.map((b) => b.lo[0])), hi: max(batch.map((b) => b.hi[0])), items: batch });
  }
  return out;
}
function neighbours(a, index) {
  const lo = a.lo, hi = a.hi, i = a.i;
  const x = lo[0], y = lo[1], z = lo[2], right = hi[0], top = hi[1], far = hi[2];
  const out = [];
  for (const block of index) {
    if (!(block.lo < right && block.hi > x)) continue;
    for (const b of block.items) {
      const l = b.lo, h = b.hi;
      if (l[0] < right && h[0] > x && l[1] < top && h[1] > y && l[2] < far && h[2] > z && b.i !== i) out.push(b);
    }
  }
  return out;
}

// Separating planes of the two fitted ellipsoids and the centre line.
// Distances along both normals matter when a thin blade crosses edge-on.
const gap = (a, b, n, d) => growth.radius(a, n) + growth.radius(b, n) - Math.abs(dot(d, n));
function depth(a, b) {
  const d = [b.c[0] - a.c[0], b.c[1] - a.c[1], b.c[2] - a.c[2]];
  const h = a.thickness + growth.radius(b, a.n) - Math.abs(dot(d, a.n));
  if (h <= 0) return 0.0;
  const q = min(h, b.thickness + growth.radius(a, b.n) - Math.abs(dot(d, b.n)));
  if (q <= 0) return 0.0;
  const len = norm(d) + 1e-9, ab = [d[0] / len, d[1] / len, d[2] / len];
  const pen = min(q, gap(a, b, ab, d));
  if (pen <= 0) return 0.0;
  const width = min(gap(a, b, a.x, d), gap(a, b, b.x, d));
  if (width <= 0) return 0.0;
  return max(0.0, min(min(pen, width), min(gap(a, b, a.z, d), gap(a, b, b.z, d))));
}
// A stem segment is a fixed capsule. Measure the closest approach in
// coordinates scaled by the three principal radii of the blade.
export const segment = (p, q, r) => ({
  c: mul(add(p, q), 0.5), root: p, end: q, r, i: -1,
  lo: [0, 1, 2].map((j) => min(p[j], q[j]) - r),
  hi: [0, 1, 2].map((j) => max(p[j], q[j]) + r),
});
function stemDepth(a, b) {
  const scale = [norm(a.w) + b.r, norm(a.h) + b.r, norm(a.l) + b.r];
  const delta = sub(b.root, a.c);
  const span = sub(b.end, b.root);
  const x = div([dot(delta, a.x), dot(delta, a.n), dot(delta, a.z)], scale);
  const d = div([dot(span, a.x), dot(span, a.n), dot(span, a.z)], scale);
  const t = max(0.0, min(1.0, -dot(x, d) / (dot(d, d) + 1e-9)));
  return (1.0 - norm(add(x, mul(d, t)))) * scale[1];
}
function cost(a, near, limit = Infinity) {
  let s = 0.0;
  for (const b of near) {
    const d = b.i < 0 ? stemDepth(a, b) : depth(a, b);
    if (d > 0) {
      s += d * (d + 0.028 * a.length);
      if (s >= limit) break;
    }
  }
  return s;
}

// Keep pitch away from the ground. Rotation around local X preserves
// attached midrib roots. Rotate the unit directions before restoring the
// independent thickness and length scales, otherwise a pitch introduces shear.
const yaw = (p, c, s) => [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]];
function proposal(item, spec, v) {
  const m = item.m;
  const u = axis(m, 4), z = axis(m, 8);
  const c = Math.cos(v[0]), s = Math.sin(v[0]);
  const ratio = norm(u) / norm(z);
  const f = Math.abs(ratio - 1.0) < 1e-12 ? 1.0 : ratio;
  // Only yaw rotates the three basis vectors. Translation stays at the
  // insertion point, so no general 4x4 composition is needed per trial.
  const a = Math.cos(v[1]), b = Math.sin(v[1]);
  const pose = [
    ...yaw(axis(m, 0), a, b), 0.0,
    ...yaw(sub(mul(u, c), mul(z, s * f)), a, b), 0.0,
    ...yaw(add(mul(z, c), mul(u, s / f)), a, b), 0.0,
    ...axis(m, 12), 1.0,
  ];
  return envelope(item.i, pose, item.profile, spec, v[2]);
}
function adjust(a, near, spec, factor) {
  const prior = cost(a, near);
  // Contact costs are nonnegative. A trial whose penalty alone is already
  // too large cannot win, even if it clears every neighbour.
  const turn = 0.000045 * sq(a.length), bend = 0.00036 * sq(a.length);
  if (prior <= turn) return a;
  const t = spec.step * factor;
  const flexible = spec.flex && prior > bend;
  const options = [
    [t, 0.0, a.bend], [-t, 0.0, a.bend], [0.0, t, a.bend], [0.0, -t, a.bend],
    ...(flexible && a.bend === 0 ? [[t * 0.34, 0.0, 0.105], [-t * 0.34, 0.0, -0.105]] : []),
  ];
  let best = null, bestScore = 0;
  for (const v of options) {
    const b = proposal(a, spec, v);
    const down = v[0] + v[2] - a.bend < 0;
    const safe = !down || b.c[1] + b.z[1] * b.length * 0.45 > 0.075 * b.length;
    const penalty = v[2] !== a.bend ? bend : turn;
    const score = safe ? cost(b, near, best == null ? prior : bestScore) + penalty : prior;
    if (score < prior && (best == null || score < bestScore)) {
      best = b;
      bestScore = score;
    }
  }
  return best == null ? a : best;
}
function relax(items, spec, factor) {
  const index = blocks(spec.stems == null ? items : [...items, ...spec.stems]);
  return items.map((a) => adjust(a, neighbours(a, index), spec, factor));
}

// y += b*z²/L. Apply the inverse-transpose Jacobian to every normal,
// including the attached hairs, teeth and veins in a compound mesh.
function deform(mesh, b, length) {
  const f = b / length;
  const xyz = mesh.positions;
  const ns = mesh.normals;
  const positions = [], normals = [];
  for (let i = 0; i <= Math.trunc(xyz.length / 3) - 1; i++) {
    const j = i * 3, z = xyz[j + 2];
    const n = [ns[j], ns[j + 1], ns[j + 2] - 2 * f * z * ns[j + 1]];
    positions.push(xyz[j], xyz[j + 1] + f * z * z, z);
    normals.push(...div(n, norm(n) + 1e-15));
  }
  return { ...mesh, positions, normals };
}
// Reject a correction that would pull the tip or any margin into the soil.
// Check actual vertices only on low, downward-moving blades.
function grounded(a, b, mesh, spec, fallback) {
  const m = b.m;
  const dy = m[9] - a.m[9] + b.bend * m[5];
  const xyz = mesh.positions;
  if (dy >= 0 || m[13] > b.length * 1.42) return b;
  let floorY = Infinity;
  for (let i = 0; i <= Math.trunc(xyz.length / 3) - 1; i++) {
    const j = i * 3, z = xyz[j + 2];
    const y = m[13] + m[1] * xyz[j] + m[5] * (xyz[j + 1] + (b.bend * z * z) / spec.length) + m[9] * z;
    if (y < floorY) floorY = y;
  }
  return floorY < 0 ? fallback : b;
}
function grow(items, spec) {
  const index = blocks(items);
  // The two blade normals are also separating planes in growth.joint.
  // Reject clear pairs before constructing and sorting all seven planes.
  const edges = [];
  for (const a of items)
    for (const b of neighbours(a, index)) if (b.i > a.i && !separated(a, b)) edges.push(...growth.joint(a, b));
  const angles = growth.solve(items.length, edges, spec.flex);
  return applyAngles(items, spec, angles);
}
function applyAngles(items, spec, angles) {
  const stems = spec.stems == null || spec.stems.length === 0 ? [] : blocks(spec.stems);
  return items.map((a, i) => {
    const v = angles[i];
    if (v[0] === 0 && v[1] === 0) return a;
    const b = proposal(a, spec, [...v, a.bend]);
    const obstacles = neighbours(b, stems);
    return obstacles.length > 0 && cost(b, obstacles) > cost(a, obstacles) ? a : b;
  });
}
function separated(a, b) {
  const d = [b.c[0] - a.c[0], b.c[1] - a.c[1], b.c[2] - a.c[2]];
  const pad = 0.055 * (a.length + b.length);
  return Math.abs(dot(d, a.n)) - a.thickness - growth.radius(b, a.n) > pad || Math.abs(dot(d, b.n)) - growth.radius(a, b.n) - b.thickness > pad;
}
function blades(groups, spec) {
  const out = [];
  groups.forEach((group, j) => {
    const fit = profile(group.mesh, spec);
    for (const m of group.matrices) out.push({ g: j, m, fit });
  });
  return out;
}
const frames = (raw, spec) => raw.map((a, i) => envelope(i, a.m, a.fit, spec, 0.0));
export function foliage(groups, spec, defer = false) {
  if (defer && groups.length > 0) return [{ kind: 'blades', blades: groups, contactSpec: spec }];
  const raw = blades(groups, spec);
  const items = frames(raw, spec);
  const firstPass = relax(items, spec, 1.0);
  const secondPass = relax(firstPass, spec, 0.52);
  const settled = ground(groups, spec, raw, items, secondPass);
  return assemble(groups, spec, raw, items, settled, grow(settled, spec));
}
// The batch solver selects from exactly the same trials as adjust. Replay
// only the two winning rotations here, before testing actual blade margins.
function picked(a, spec, factor, index) {
  if (index === 0) return a;
  const t = spec.step * factor;
  const v = [[t, 0.0, a.bend], [-t, 0.0, a.bend], [0.0, t, a.bend], [0.0, -t, a.bend], [t * 0.34, 0.0, 0.105], [-t * 0.34, 0.0, -0.105]];
  return proposal(a, spec, v[index - 1]);
}
export function solve(group) {
  const groups = group.blades, spec = group.contactSpec;
  const raw = blades(groups, spec);
  const stems = spec.stems ?? [];
  const picks = batch.query([batch.BLADES, spec.length, spec.width, spec.step, spec.flex ? 1 : 0,
    raw.length, raw.map((a) => [a.fit.slope, a.fit.mid, a.fit.half, a.m]),
    stems.length, stems.map((s) => [s.root, s.end, s.r])]);
  if (picks.length !== raw.length) throw new Error('Incomplete blade query');
  const items = frames(raw, spec);
  const secondPass = items.map((a, i) => picked(picked(a, spec, 1.0, Math.trunc(picks[i] / 10)), spec, 0.52, picks[i] % 10));
  const settled = ground(groups, spec, raw, items, secondPass);
  const angles = batch.query([batch.JOINTS, spec.length, spec.width, spec.flex ? 1 : 0, growth.SIZES.length, growth.SIZES,
    settled.length, settled.map((a) => [a.profile.slope, a.profile.mid, a.profile.half, a.bend, a.m])]);
  if (angles.length !== raw.length) throw new Error('Incomplete joint query');
  return assemble(groups, spec, raw, items, settled, applyAngles(settled, spec, angles));
}
const ground = (groups, spec, raw, items, secondPass) => secondPass.map((b, i) => grounded(items[i], b, groups[raw[i].g].mesh, spec, items[i]));
function assemble(groups, spec, raw, items, settled, grown) {
  const final = grown.map((b, i) => grounded(items[i], b, groups[raw[i].g].mesh, spec, settled[i]));
  return groups.flatMap((group, j) => {
    const variants = [];
    for (const b of [0.0, 0.105, -0.105]) {
      const poses = final.filter((a) => raw[a.i].g === j && a.bend === b).map((a) => a.m);
      if (poses.length > 0) variants.push({ bend: b, poses });
    }
    return variants.map((v, i) => ({
      ...group,
      kind: i === 0 ? group.kind : group.kind + '-flex' + String(i),
      matrices: v.poses,
      mesh: v.bend === 0 ? group.mesh : deform(group.mesh, v.bend, spec.length),
    }));
  });
}

// Floret centres move before the pedicels are swept. Cap each displacement
// relative to its radius so close-packed heads retain their original outline.
function siteLinks(a, index) {
  const out = [];
  for (const b of neighbours(a, index)) {
    const d = sub(a.c, b.c), dist = norm(d);
    if (dist > 1e-6 && dist < 1.28 * (a.r + b.r)) out.push({ j: b.i, n: div(d, dist), span: a.r + b.r });
  }
  return out;
}
function expand(a, links, positions, size) {
  const pos = positions[a.i];
  const terms = [];
  for (const b of links) {
    const g = dot(sub(pos, positions[b.j]), b.n);
    const overlap = b.span * size - g;
    if (overlap > 0) terms.push(mul(b.n, overlap));
  }
  const step = 0.43 / max(1.0, 0.42 * terms.length);
  const delta = add(mul(sub(pos, a.c), 0.93), [0, 1, 2].map((k) => step * sum([0.0, ...terms.map((v) => v[k])])));
  return add(a.c, mul(delta, min(1.0, (a.r * 0.28) / (norm(delta) + 1e-8))));
}
function clusters(items, graph, positions, k) {
  for (; ; k++) {
    const size = [0.3, 0.58, 0.82, 1.0, 1.0, 1.0][k];
    const next = items.map((a, i) => (graph[i].length === 0 ? a.c : expand(a, graph[i], positions, size)));
    if (k === 5) return next;
    positions = next;
  }
}
export const moved = (m, pos) => [...m.slice(0, 12), ...pos, 1.0];
export function sites(points) {
  const items = points.map((p, i) => ({ i, c: p.pos, r: p.r, lo: sub(p.pos, 1.28 * p.r), hi: add(p.pos, 1.28 * p.r) }));
  const index = blocks(items);
  const graph = items.map((a) => siteLinks(a, index));
  return clusters(items, graph, items.map((a) => a.c), 0);
}
