import { generate as diagram } from '../flora/floraison.js';
// Sample the original fitted organs, retaining their instance transforms.
// Plant hosts and native grids follow PolyPlant's patch and branch layouts.
import * as heads from '../flora/seed_heads.js';
import * as surfaces from '../flora/surfaces.js';
import { layouts } from '../plant/detail.js';
import { budget } from '../plant/grid_distance.js';
import { CLOSE_ONLY, KEEP_WIDTH } from '../botany/brush.js';

// Rows and columns count quads. Keep both edges, including the seam of
// a closed tube. Never sample across a boundary between two organs.
function sample(mesh, plans) {
  let vertices = 0, triangles = 0;
  for (const b of plans) {
    vertices += (b.h + 1) * (b.w + 1);
    triangles += 2 * b.h * b.w + (b.tip ? b.w - 2 : 0);
  }
  const positions = new Float32Array(3 * vertices), normals = new Float32Array(3 * vertices);
  const colors = new Float32Array(3 * vertices), uvs = new Float32Array(2 * vertices);
  const indices = new Uint32Array(3 * triangles);
  let vertex = 0, index = 0;
  for (const b of plans) {
    const { start, rows, cols, h, w } = b;
    for (let y = 0; y <= h; y++) {
      const row = start + Math.round(y * rows / h) * (cols + 1);
      const first = vertex;
      for (let x = 0; x <= w; x++, vertex++) {
        const id = row + Math.round(x * cols / w);
        for (let k = 0; k < 3; k++) {
          positions[3 * vertex + k] = mesh.positions[3 * id + k];
          normals[3 * vertex + k] = mesh.normals[3 * id + k];
          colors[3 * vertex + k] = mesh.colors[3 * id + k];
        }
        uvs[2 * vertex] = mesh.uvs[2 * id];
        uvs[2 * vertex + 1] = mesh.uvs[2 * id + 1];
        if (x < w && y < h) {
          const a = vertex, next = a + w + 1;
          indices[index++] = a; indices[index++] = b.level === 4 ? next : a + 1; indices[index++] = next + 1;
          indices[index++] = a; indices[index++] = next + 1; indices[index++] = b.level === 4 ? a + 1 : next;
        }
      }
      // Compensate for width lost when curved margins become chords.
      if (b.gain) for (let k = 0; k < 3; k++) {
        let center = 0;
        if (b.tube) {
          for (let j = 0; j < w; j++) center += positions[3 * (first + j) + k] / w;
        } else center = (positions[3 * first + k] + positions[3 * (first + w) + k]) / 2;
        for (let j = 0; j <= w; j++) {
          const i = 3 * (first + j) + k;
          positions[i] = center + (positions[i] - center) * b.gain;
        }
      }
    }
    const rim = vertex - w - 1;
    if (b.tip) for (let i = 1; i < w - 1; i++) {
      indices[index++] = rim; indices[index++] = rim + i; indices[index++] = rim + i + 1;
    }
  }
  return { positions, normals, colors, uvs, indices };
}

function patches(grids, step, far) {
  const plans = [], sampling = far ? 0.7 : 1;
  let offset = 0;
  for (let i = 0; i < grids.length; i += 3) {
    const rows = grids[i], cols = grids[i + 1], flags = grids[i + 2], start = offset;
    offset += (rows + 1) * (cols + 1);
    if (flags & CLOSE_ONLY || (far && flags & 4096)) continue;
    const tube = flags & 8192, ribs = (flags >> 15) & 63;
    const low = Math.max(2, Math.round(((flags >> 6) & 63) * sampling));
    const sides = Math.max(tube ? 3 : 1, Math.floor((flags & 63) * sampling));
    const h = Math.min(rows, Math.max(low, Math.round(rows * step)));
    const w = Math.min(cols, ribs ? ribs * (far ? 1 : 2) : Math.max(sides, Math.round(cols * step)));
    const gain = !(flags & KEEP_WIDTH) ? 0 : tube ? 1 + (far ? 0.16 : 0.064) + 2.25 / (w * w) : 1 + 2.5 / (h * h);
    plans.push({ start, rows, cols, h, w, gain, tube });
  }
  return plans;
}

function branches(model, step, far) {
  // Keep every path that carries a fitted flower, even on the mobile mesh.
  const grids = layouts(model.structure);
  for (const b of grids) {
    const low = b.level === 0 ? (far ? 5 : 9) : b.level === 1 ?
      (far ? 2 : 3) : 1;
    const sides = b.level === 0 ? (far ? 5 : 8) : b.level === 1 && !far ? 5 : 3;
    b.h = Math.min(b.rows, Math.max(low, Math.round(b.rows * step)));
    b.w = Math.min(b.cols, Math.max(sides, Math.round(b.cols * step)));
    if (b.root && model.settings.surfaceRoots > 0) {
      b.h = b.level === 1 ? Math.max(6, b.h + b.h % 2) : Math.max(3, b.h);
      b.w = Math.max(4, b.w - b.w % 2);
    }
  }
  return grids;
}

const linear = (c) => {
  const x = c < 0 ? 0 : c > 1 ? 1 : c;
  return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
};
export function geometry(part) {
  const m = part.mesh, mat = part.material ?? {};
  const colors = Float32Array.from(m.colors, mat.encoding === 'linear' ? undefined : linear);
  // Plant swatches draw from the centre of their maps (plant/scene.ls).
  const uvs = !m.uvs ? null : mat.uvScale != null ? Float32Array.from(m.uvs, u => u * mat.uvScale + mat.uvOffset) : Float32Array.from(m.uvs);
  return { positions: Float32Array.from(m.positions), normals: Float32Array.from(m.normals),
    colors, uvs, indices: Uint32Array.from(m.indices) };
}

// Preserve the position of every flower and leaf on a woody host. Its
// balanced foliage has one row of two quads per leaf, with a shared fold.
function leaves(group) {
  const plans = [];
  for (let start = 0; start < group.positions.length / 3; start += 6)
    plans.push({ start, rows: 1, cols: 2, h: 1, w: 1 });
  return plans;
}

export function meshLevel(source, model, parts, groups, level) {
  if (source.form) return surfaces.recolor(diagram(source.form, model.request, level), model.request.plant.tint).groups.map(g => geometry(g));
  if (source.seedProfile) {
    const seed = heads.specimen(source.seedProfile, source.model.request, level);
    return [geometry(surfaces.recolor(seed, model.request.plant.tint).groups[0])];
  }
  const far = level === 2, step = Math.sqrt(budget(level, false));
  const grids = model.structure?.surfaceGrids ?? model.structure?.patchGrids;
  return parts.map((part, i) => {
    const group = groups[i];
    const patch = part.mesh.patchGrids ?? (part.kind === 'foliage' ? grids : null);
    if (patch) {
      const plans = patches(patch, step, far);
      return plans.length ? sample(group, plans) : group;
    }
    if (part.kind === 'wood' && model.structure?.lodGrids)
      return sample(group, branches(source.host, step, far));
    if (part.kind === 'foliage' && model.structure?.lodGrids && group.positions.length === model.leaves * 18)
      return sample(group, leaves(group));

    // Flora's full surface has already expanded the UV seams. Resample
    // the unexpanded loft, then apply its original atlas panel and tint.
    const original = source.model.groups[model.groups.indexOf(part)];
    if (original?.kind !== part.kind || !original.mesh.patches?.length || original.material) return group;
    // Generic Flora stems and broad blades otherwise reuse the L1 grid
    // on mobile. Keep the tube cross section and blade midrib, and let
    // any species-specific sampling or ring constraints take priority.
    let organ = original;
    const stem = part.kind === 'stem';
    const blade = part.material.profile === 0 && original.mesh.patches[0][1] >= 18;
    if (far && (stem || blade) && !original.mesh.samples && !original.mesh.ribs && !source.model.petalStyle) {
      const mobile = stem ? { y: 4, x: 4 } : { y: 10, x: 4 };
      organ = { ...original, mesh: { ...original.mesh, samples: [null, mobile] } };
    }
    const reduced = surfaces.surfacePart(organ, source.model, { ...model.request, level });
    return reduced.mesh.indices.length < group.indices.length ? geometry(reduced) : group;
  });
}
