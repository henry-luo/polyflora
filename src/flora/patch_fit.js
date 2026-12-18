// Port of home_flora/patch_fit.ls. A brush model is batched by material.
// Retain its growth units so that the ordinary Flora triangle fitter can move
// one blade or whole bloom. Ranges are [first grid, grid count] within the
// corresponding material.
import * as v from '../lambda/scene/camera.js';
import * as tr from '../lambda/scene/transform.js';
import * as m from '../botany/mesh.js';
import { add, sub, sum, cumsum, or, idiv, inn } from '../lambda/core.js';

// Stalks precede their heads in growth order, before separating the
// stem and flower materials. Record the ordinal even when buds intervene.
export function body(grids) {
  const slots = cumsum([0, ...grids.map((q) => (q.organ?.part === 0 ? 1 : 0))]);
  return grids.flatMap((q, i) => (q.organ != null ? [] : [q.mount == null ? q : { ...q, slot: slots[i] }]));
}
export function parts(grids, spread = 1.0, lean = 0.0) {
  if (grids[0]?.organ != null) {
    return { heads: grids.flatMap((q, i) => (q.organ?.part === 0 ? [[i, q.organ.grids]] : [])) };
  }
  const blades = grids.flatMap((q, i) => (q.blade === true ? [[i, 1 + or(q.carry, 0)]] : []));
  const stipes = grids.flatMap((q, i) => (q.stipe === true ? [i] : []));
  const supports = grids.flatMap((q, i) => (q.support === true ? [[i, 1]] : []));
  const mounts = grids.flatMap((q, i) => {
    if (q.mount == null) return [];
    const d = q.axis, y = d[1];
    return [[i, q.mount, m.unit([d[0] * spread + y * lean, y, d[2] * spread]), q.slot ?? null]];
  });
  return { blades, stipes, supports, mounts };
}
const point = (p, i) => p.slice(3 * i, 3 * i + 3);
function ring(p, i, n) {
  const out = [];
  for (let k = 0; k <= 2; k++) {
    const col = [];
    for (let j = 0; j <= n - 1; j++) col.push(p[3 * (i + j) + k]);
    out.push(sum(col) / n);
  }
  return out;
}
function layout(mesh) {
  const g = mesh.patchGrids;
  const cells = [];
  for (let i = 0; i <= idiv(g.length, 3) - 1; i++) cells.push([g[3 * i], g[3 * i + 1], g[3 * i + 2]]);
  return {
    v: cumsum([0, ...cells.map((q) => (q[0] + 1) * (q[1] + 1))]),
    f: cumsum([0, ...cells.map((q) => 6 * q[0] * q[1])]),
    cells,
  };
}
// Use a local frame with +Z along the blade so the shared fan trials
// narrow its width before shortening it. Fern blades pivot at the stipe.
function pose(mesh, plan, i, leaf) {
  const p = mesh.positions, q = plan.cells[i], r = q[0], n = q[1], start = plan.v[i];
  const closed = idiv(q[2], 8192) % 2 === 1;
  const root = inn(i, or(mesh.parts.stipes, [])) ? ring(p, plan.v[i + 1], plan.cells[i + 1][1])
    : closed ? ring(p, start, n) : point(p, start + idiv(n, 2));
  const tip = start + r * (n + 1);
  const top = closed ? ring(p, tip, n) : point(p, tip + idiv(n, 2));
  const z = !leaf || m.norm(sub(top, root)) < 1e-7 ? [0.0, 0.0, 1.0] : m.unit(sub(top, root));
  const mid = start + idiv(r, 2) * (n + 1);
  const side = leaf ? sub(point(p, mid + (closed ? idiv(n, 2) : n)), point(p, mid)) : [1.0, 0.0, 0.0];
  const lateral = v.cross(z, side);
  const y = m.norm(lateral) < 1e-7 ? m.around(z).u : m.unit(lateral);
  const x = v.cross(y, z);
  return [...x, 0.0, ...y, 0.0, ...z, 0.0, ...root, 1.0];
}
export function split(group, leaf) {
  const mesh = group.mesh;
  const plan = layout(mesh);
  const ranges = leaf ? mesh.parts.blades : mesh.parts.heads;
  return ranges.map((span) => {
    const i = span[0], end = i + span[1], q = plan.cells[i];
    const matrix = pose(mesh, plan, i, leaf), inv = tr.inverse(matrix);
    const start = plan.v[i], stop = plan.v[leaf ? i + 1 : end];
    // Leave the short sheathing base inside its parent. Include every
    // petal, spur and column of a flower as a single moving assembly.
    const skip = leaf ? Math.trunc(q[0] * 0.12) : 0;
    const lo = plan.f[i] + skip * q[1] * 6, hi = plan.f[leaf ? i + 1 : end];
    return {
      first: start, end: plan.v[end], inverse: inv, matrices: [matrix],
      mesh: { positions: tr.points(inv, mesh.positions.slice(3 * start, 3 * stop)), indices: sub(mesh.indices.slice(lo, hi), start) },
    };
  });
}
export function supports(body) {
  const mesh = body.mesh;
  const plan = layout(mesh);
  return mesh.parts.supports.map((q) => {
    const i = q[0], a = plan.v[i];
    return {
      mesh: { positions: mesh.positions.slice(3 * a, 3 * plan.v[i + 1]), indices: sub(mesh.indices.slice(plan.f[i], plan.f[i + 1]), a) },
      matrices: body.matrices, joint: -1.0,
    };
  });
}
// Fit against all the supports together. Only the named insertion
// can touch a head. Use the actual end ring for the pivot so a bud,
// paired bract or off-centre petal cannot drift away during fitting.
export function mounted(body, heads, fixed) {
  const mounts = body.mesh.parts.mounts;
  if (mounts.length === 0 || heads.length === 0) return { heads, stems: [] };
  const sizes = fixed.map((q) => idiv(q.mesh.positions.length, 3));
  const offsets = cumsum([0, ...sizes]);
  const mesh = {
    positions: fixed.flatMap((q) => q.mesh.positions),
    indices: fixed.flatMap((q, j) => add(q.mesh.indices, offsets[j])),
  };
  const ids = new Map(body.mesh.parts.supports.map((s, j) => [String(s[0]), j]));
  const table = new Map(mounts.map((q) => {
    const j = ids.get(String(q[0])), stop = offsets[j + 1];
    const cols = body.mesh.patchGrids[3 * q[0] + 1], rim = stop - cols - 1;
    const pt = ring(mesh.positions, rim, cols), r = m.norm(sub(pt, point(mesh.positions, rim)));
    return [String(q[3]), { pt, joint: [offsets[j], stop, 3.0 * r] }];
  }));
  const items = heads.map((h, i) => {
    const link = table.get(String(i));
    if (link == null) return { ...h, joints: [[0, 0, 0.0]] };
    const matrix = [...h.matrices[0].slice(0, 12), ...link.pt, 1.0];
    const inv = tr.inverse(matrix);
    const change = tr.multiply(inv, h.matrices[0]);
    return { ...h, matrices: [matrix], inverse: inv, joints: [link.joint], mesh: { ...h.mesh, positions: tr.points(change, h.mesh.positions) } };
  });
  return { heads: items, stems: [{ mesh, joint: -2, matrices: body.matrices }] };
}
function bake(values, changes, normal) {
  const out = [];
  changes.forEach((c, i) => {
    const prev = i === 0 ? 0 : changes[i - 1].end;
    const src = values.slice(3 * c.first, 3 * c.end);
    let coords;
    if (normal) {
      const inv = tr.inverse(c.transform);
      const x = inv.slice(0, 3), y = inv.slice(4, 7), z = inv.slice(8, 11);
      coords = [];
      for (let j = 0; j <= c.end - c.first - 1; j++) {
        const n = point(src, j);
        coords.push(...m.unit([v.dot(x, n), v.dot(y, n), v.dot(z, n)]));
      }
    } else coords = tr.points(c.transform, src);
    out.push(...values.slice(3 * prev, 3 * c.first), ...coords);
  });
  return out;
}
export function rebuild(group, items) {
  const mesh = group.mesh;
  const changes = items.filter((q) => q.picks[0] > 0).map((q) => ({ first: q.first, end: q.end, transform: tr.multiply(q.matrices[0], q.inverse) }));
  if (changes.length === 0) return group;
  const end = 3 * changes[changes.length - 1].end;
  return {
    ...group, mesh: {
      ...mesh,
      positions: [...bake(mesh.positions, changes, false), ...mesh.positions.slice(end)],
      normals: [...bake(mesh.normals, changes, true), ...mesh.normals.slice(end)],
    },
  };
}
