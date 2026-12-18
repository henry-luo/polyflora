// Port of plant2/attachments.ls: TreeGen 2.15.0 src/leaf-transforms.js,
// getLeafTransforms and the CPU portion of createLeafInstances.
import * as organs from '../botany/organs.js';
import * as tr from '../lambda/scene/transform.js';
import * as specimen from './specimen.js';
import { raise, error } from '../lambda/core.js';

const STRIDE = 11;
const KINDS = ['leaf', 'shoot', 'organ'];

// Slots survive reduction. The row index can change, so keep the source ID.
function frame(rows, k) {
  const code = rows[k + 10];
  if (![0, 1, 2].includes(code)) raise(error('Unknown TreeGen attachment kind'));
  return { id: Math.trunc(rows[k]), kind: KINDS[Math.trunc(code)], position: [rows[k + 1], rows[k + 2], rows[k + 3]],
    quaternion: [rows[k + 4], rows[k + 5], rows[k + 6], rows[k + 7]], size: [rows[k + 8], rows[k + 9]] };
}

export function get_leaf_transforms(rows, include_organs = false) {
  if (rows == null || rows.length === 0) return [];
  if (rows.length % STRIDE !== 0) raise(error('Incomplete TreeGen attachment frame'));
  const out = [];
  for (let i = 0; i <= Math.trunc(rows.length / STRIDE) - 1; i++) {
    const k = i * STRIDE;
    if (include_organs || rows[k + 10] !== 2) out.push(frame(rows, k));
  }
  return out;
}

// For a replacement blade only. The original foliage has already been placed.
// The unit blade starts at the origin, is one unit wide along X and grows up Y.
export function leaf_instances(rows, mesh, material) {
  if (rows == null) raise(error('Expected procedural leaf attachments'));
  const leaves = get_leaf_transforms(rows);
  const poses = leaves.map((f) => tr.compose(f.position, f.quaternion, [f.size[0], f.size[1], f.size[1]]));
  return { ...organs.group('leaf', mesh, poses), material, leafIds: leaves.map((f) => f.id) };
}

// The host classifies each raw "organ" frame before selecting a template.
// A fruit can replace a flower on the same slot after its role changes.
function organ_pose(site, template) {
  const f = site.frame;
  if (organs.owner(site) !== 'homer_flora' || site.role !== template.role || f.kind !== 'organ' ||
    !tr.numeric(site.diameter_m) || site.diameter_m <= 0) raise(error('Expected a matching Flora site with a positive diameter in metres'));
  const size = site.diameter_m / template.nominal_span;
  return tr.compose(f.position, f.quaternion, [size, size, size]);
}

// All sites in a batch share a template and stage. The diameter already
// converts template coordinates to metres, including local translations.
export function attach_flora(template, sites) {
  if (organs.owner(template) !== 'homer_flora' || !tr.numeric(template.nominal_span) || template.nominal_span <= 0)
    raise(error('Expected a Flora template with a positive nominal span'));
  const poses = sites.map((site) => organ_pose(site, template));
  return { slots: sites.map((site) => site.frame.id), role: template.role, origin: template.origin,
    groups: sites.length === 0 ? [] : organs.place(template.groups, poses) };
}

export const flowers = (template, sites) => (template.role === 'flower' ? attach_flora(template, sites) : raise(error('Expected a flower template')));
// Ranges are expressed in index elements, relative to the foliage draw.
// Two crossed apple cards make one fruit. A surviving secondary card alone
// has no primary growth frame, so it stays in the native draw.
export function sites(host, binding) {
  const s = host.structure;
  if ((s.organs ?? []).length === 0) return [];
  const a = s.leafFrames;
  const rows = new Map();
  for (let i = 0; i <= host.leaves - 1; i++) rows.set(String(Math.trunc(a[i * 11])), i);
  const indices = s.hostIndices ?? host.groups[1].mesh.indices.length;
  const step = Math.trunc(indices / host.leaves);
  if (step * host.leaves !== indices || s.detail != null || host.mounted != null) raise(error('Expected unmodified organ grids'));
  const selected = binding.slots == null ? null : new Set(binding.slots.map(String));
  const out = [];
  for (const q of s.organs) {
    const key = String(q.slot), row = rows.get(key);
    if (!(q.slot === q.primary && row != null && (selected == null || selected.has(key)) &&
      (binding.role == null || binding.role === q.role) && organs.owner(q) === 'homer_flora')) continue;
    const f = frame(a, row * 11);
    const other = q.role === 'fruit' ? rows.get(String(q.slot + 1)) ?? null : null;
    const diameter = binding.diameter_m != null ? binding.diameter_m : f.size[0];
    if (f.kind !== 'organ' || !tr.numeric(diameter) || diameter <= 0) raise(error('Invalid organ site'));
    out.push({ ...q, frame: f, diameter_m: diameter, parent: s.leafLinks[2 * row], fraction: s.leafLinks[2 * row + 1],
      seam: 'pivot', ranges: [{ start: step * row, count: step }, ...(other != null ? [{ start: step * other, count: step }] : [])] });
  }
  return out;
}

// The caller passes a fitted, placed template batch. Always start from the
// original host, so restoring or changing a stage cannot leave stale faces.
export function replace(host, fitted) {
  const chosen = sites(host, { slots: fitted.slots, role: fitted.role });
  if (chosen.length !== fitted.slots.length || fitted.groups.length === 0 || organs.owner(fitted) !== 'homer_flora')
    raise(error('Expected a placed Flora batch for visible source sites'));
  const old = host.groups[1], src = old.mesh;
  const count = host.structure.hostIndices ?? src.indices.length;
  const step = Math.trunc(count / host.leaves);
  const hide = new Set(chosen.flatMap((site) => site.ranges.map((r) => String(r.start))));
  const retained = [];
  for (let i = 0; i <= host.leaves - 1; i++) {
    const k = i * step;
    if (!hide.has(String(k))) for (let j = k; j < k + step; j++) retained.push(src.indices[j]);
  }
  const indices = count === src.indices.length ? retained : [...retained, ...src.indices.slice(count)];
  const removed = count - retained.length;
  const structure = host.structure.epiphytes == null ? host.structure
    : { ...host.structure, hostIndices: retained.length, epiphytes: host.structure.epiphytes.map((q) =>
      ({ ...q, produce: q.produce.map((a) => ({ ...a, firstIndex: a.firstIndex - removed })) })) };
  const groups = [host.groups[0], { ...old, mesh: { ...src, indices } }, ...fitted.groups];
  return { ...host, groups, structure, bounds: specimen.placed_bounds(groups),
    mounted: { slots: fitted.slots, links: chosen.map((site) => [site.slot, site.parent, site.fraction]) } };
}
