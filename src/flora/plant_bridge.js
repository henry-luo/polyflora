// Port of home_flora/plant_bridge.ls. Shared grid conversion for Plant2 urban
// shoots and legacy Flora recipes. Expand Flora instances only at this
// boundary. Plant2 stores one linear mesh with a grid plan, while the Flora
// viewer keeps repeated organs instanced.
import * as levels from './levels.js';
import * as cuts from './cut_sheet.js';
import * as motion from './motion.js';
import * as life from '../botany/reproduction.js';
import * as m from '../botany/mesh.js';
import * as tr from '../lambda/scene/transform.js';
import { add, mul, max, min, cumsum, idiv, startsWith } from '../lambda/core.js';

function flatten(part, level, palette) {
  const leaf = startsWith(part.kind, 'leaf') || startsWith(part.kind, 'basal') || part.kind === 'broad';
  const flower = startsWith(part.kind, 'flower') || startsWith(part.kind, 'bud') || startsWith(part.kind, 'bract');
  const fruit = startsWith(part.kind, 'fruit');
  const tile = fruit ? 3 : palette == null || flower ? 2 : leaf ? 1 : 0;
  const ps = part.mesh.patches;
  const q = ps != null && ps.length === 1 && ps[0][2] === 0 && part.mesh.indices.length < ps[0][4]
    ? cuts.mesh(part.mesh, level, tile)
    : levels.mesh(part.mesh, level, tile, part.kind, part.matrices.length, true);
  const g = q.patchGrids;
  if (g == null || g.length === 0) return [];
  const n = idiv(g.length, 3);
  const indices = cumsum([0, ...Array.from({ length: n }, (_, i) => (g[i * 3] + 1) * (g[i * 3 + 1] + 1))]);
  const faces = [];
  for (let i = 0; i <= n - 1; i++) faces.push(...m.quads(g[i * 3], g[i * 3 + 1]).map((x) => x + indices[i]));
  const tint = flower ? palette.tips : leaf ? palette.leaf : null;
  let colors;
  if (tint == null) colors = q.colors.map((x) => max(x, 0.0) ** 2.2);
  else {
    colors = [];
    for (let i = 0; i <= idiv(q.colors.length, 3) - 1; i++) {
      const rgb = q.colors.slice(i * 3, i * 3 + 3);
      colors.push(...mul(add(mul(tint, min(1.0, 1.4 * max(rgb))), mul(rgb.map((x) => x ** 2.2), 0.12)), 0.89));
    }
  }
  return part.matrices.map((pose) => ({
    positions: tr.points(pose, q.positions), normals: motion.normals(pose, q.normals),
    indices: faces, colors, uvs: q.uvs, patchGrids: g, flower, fruit, sex: part.sex,
  }));
}
export function geometry(model, recipe, palette = null) {
  // Retain side lobes and veins on large, repeated urban leaves.
  const parts = model.groups.flatMap((part) => {
    const detailed = model.settings.woody === true && (startsWith(part.kind, 'leaf') || part.matrices.length < 220);
    const level = recipe.detail === 'closeup' ? (detailed ? 0 : 1) : detailed ? 1 : 2;
    return flatten(part, level, palette);
  });
  const q = m.merge(parts);
  const x = q.positions;
  const y = [];
  for (let i = 0; i <= idiv(x.length, 3) - 1; i++) y.push(x[3 * i + 1]);
  const base = min(y), h = recipe.height / (max(y) - base);
  const w = h * recipe.spread * (recipe.variant === 'compact' ? 0.67 : recipe.variant === 'spreading' ? 1.42 : 1.0);
  const positions = y.flatMap((t, i) => {
    const z = h * (t - base);
    return [x[i * 3] * w + recipe.lean * z, z, x[i * 3 + 2] * w];
  });
  const frame = [w, 0, 0, 0, h * recipe.lean, h, 0, 0, 0, 0, w, 0, 0, 0, 0, 1];
  const grids = parts.flatMap((p) => p.patchGrids);
  const first = cumsum([0, ...parts.map((p) => idiv(p.patchGrids.length, 3))]);
  const faces = cumsum([0, ...parts.map((p) => p.indices.length)]);
  const produce = [];
  parts.forEach((p, i) => {
    if (p.flower || p.fruit)
      produce.push({
        role: p.fruit ? 'fruit' : 'flower', ...(p.fruit ? { origin: 'flower' } : {}),
        ...(recipe.bloomStage != null ? { sex: p.sex || 'bisexual', maturity: life.progress(recipe) } : {}),
        owner: 'homer_flora', style: model.settings.id, firstGrid: first[i], grids: first[i + 1] - first[i],
        firstIndex: faces[i], indices: faces[i + 1] - faces[i],
      });
  });
  return {
    wood: m.EMPTY, foliage: { ...q, positions, normals: motion.normals(frame, q.normals) }, method: 'nature', leaves: idiv(grids.length, 3),
    structure: { patchGrids: grids, produce },
  };
}
