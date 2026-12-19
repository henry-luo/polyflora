// Port of home_flora/fitting.ls. Final placement uses the indexed
// triangles. Keep the stage meshes shared. The geometry query returns
// indices into these admissible local frames.
import * as tr from '../lambda/scene/transform.js';
import * as organic from './variation.js';
import * as batch from './mesh_batch.js';
import * as patches from './patch_fit.js';
import * as desert from './succulents.js';
import * as catalog from './catalog.js';
import * as g from './geometry.js';
import { max, min, sum, cumsum, add, mul, sub, div, raise, error } from '../lambda/core.js';

function trial(f, a, b, c) {
  const x = [Math.cos(b), 0.0, -Math.sin(b)];
  const y = [-Math.sin(a) * Math.sin(b), Math.cos(a), -Math.sin(a) * Math.cos(b)];
  const z = [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)];
  const reach = min(1.0, 0.45 + 0.73 * f);
  return [...mul(add(mul(x, Math.cos(c)), mul(y, Math.sin(c))), f), ...mul(sub(mul(y, Math.cos(c)), mul(x, Math.sin(c))), f), ...mul(z, reach)];
}
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0]];
const STEPS = [[0.0, 0.0, 0.0], ...[0.06, 0.14, 0.24, 0.36].flatMap((t) => DIRS.map((d) => mul(d, t)))];
const proposals = (steps) => [1.0, 0.9, 0.8, 0.68, 0.56, 0.46, 0.36, 0.26, 0.18].flatMap((f) =>
  [...steps.map((d) => trial(f, d[0], d[1], d[2])), [f, 0.0, 0.0, 0.0, f, 0.0, 0.0, 0.0, f]]);
export const TRIALS = proposals(STEPS);
const SIX = [[1, 0, 0], [-1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]];
export const FAN = proposals([...STEPS, ...[0.54, 0.81, 1.04].flatMap((a) => SIX.map((d) => mul(d, a)))]);
// Prefer rotating a berry and its stalk as a unit to flattening it.
export const CLUSTERS = [1.0, 0.93, 0.84, 0.74, 0.65, 0.54, 0.45, 0.34, 0.25, 0.18].flatMap((f) =>
  [0.0, 0.14, 0.29, 0.46, 0.66, 0.89, 1.16].flatMap((a) => (a === 0.0 ? [0] : [0, 1, 2, 3, 4, 5, 6, 7]).map((j) =>
    mul(trial(1.0, a * Math.cos(j * 0.7854), 0.0, a * Math.sin(j * 0.7854)), f))));
// Dense racemes repeat hundreds of adjacent, paired petals. Try both
// signs of each rotation and four diagonal corrections at each width.
export const RACEME = proposals([0, 11, 12, 13, 14, 15, 16, 27, 28, 29, 30].map((i) => STEPS[i]));
export const UNIFORM = [0.96, 0.91, 0.86, 0.81, 0.76, 0.70, 0.64, 0.58, 0.52, 0.46, 0.4, 0.34, 0.28, 0.22, 0.18, 0.14].map((f) =>
  [f, 0.0, 0.0, 0.0, f, 0.0, 0.0, 0.0, f]);
// A trapped leaf may need a larger diagonal pivot than the ordinary fan.
// Retry only failed fits. Keep the previous options first and the same
// attachment, full tessellation, ground test and triangle contacts.
export const PIVOTS = [1.0, 0.8].flatMap((f) => [0.29, 0.56, 0.84, 1.15, 1.45, 1.72, 2.05, 2.5].flatMap((a) =>
  [0, 1, 2, 3, 4, 5, 6, 7].map((j) => {
    const theta = j * Math.PI / 4.0;
    return mul(trial(1.0, a * Math.cos(theta), a * Math.sin(theta), 0.0), f);
  })));
function turn(m, v) {
  const axes = [0, 4, 8].map((i) => [m[i], m[i + 1], m[i + 2]]);
  const scale = axes.map((a) => Math.sqrt(sum(mul(a, a))));
  const x = div(axes[0], scale[0]), y = div(axes[1], scale[1]), z = div(axes[2], scale[2]);
  return [...[0, 1, 2].flatMap((i) => {
    const j = i * 3;
    return [...mul(add(add(mul(x, v[j]), mul(y, v[j + 1])), mul(z, v[j + 2])), scale[i]), 0.0];
  }), m[12], m[13], m[14], 1.0];
}
const geometry = (mesh) => [Math.trunc(mesh.positions.length / 3), mesh.positions, Math.trunc(mesh.indices.length / 3), mesh.indices];
function request(part) {
  // A mounted batch has no mesh of its own: Lambda reads null fields as null.
  const mesh = part.mesh ?? {};
  // A zero vertex count in the mounted protocol introduces instanced
  // buffers. Avoid formatting every copy of a floret as decimal text.
  return [...(part.assembly == null ? geometry(mesh)
    : [0, part.assembly.length, part.assembly.map((p) => [...geometry(p.mesh), p.matrices.length, p.matrices])]),
  mesh.bodyFaces ?? 0,
  ...(part.flexGrid ? [mesh.layerRows != null ? 3 : 2, mesh.bladeRows ?? mesh.layerRows]
    : part.fold == null ? [0] : [1, part.fold.positions]), part.joint ?? 0.0, part.matrices.length,
  part.joints == null ? part.matrices : part.matrices.map((m, i) => [...m, ...part.joints[i]])];
}
export function fit(groups, options, supports = [], suffix = '', retry = false) {
  if (groups.length === 0) return { parts: [], blocked: 0 };
  const rows = [...groups, ...supports].map(request);
  const args = [...(groups[0].joints != null ? [10001] : []), options.length, options, rows.length, rows];
  const result = batch.query(args, false, suffix);
  if (retry && result.some((pick) => pick < 0)) return fit(groups, [...options, ...PIVOTS], supports, suffix, false);
  return resolve(groups, options, result);
}
export function attached(groups, options, supports) {
  const rows = [...groups, ...supports].map(request);
  const ranges = groups.flatMap((part) => part.sites.map((q) => [q.ranges.length, q.ranges.map((r) => [r.start, r.count])]));
  return batch.query([batch.ATTACHED, options.length, options, rows.length, rows, ranges]);
}
export function resolve(groups, options, result) {
  const counts = groups.map((group) => group.matrices.length);
  if (result.length !== sum(counts)) raise(error('Incomplete mesh query'));
  const stride = options.length + 1;
  const offsets = cumsum([0, ...counts]);
  const fitted = groups.map((part, i) => {
    const offset = offsets[i];
    const choices = part.matrices.map((m, j) => {
      const code = result[offset + j];
      const folded = code >= stride, pick = folded ? code - stride : code;
      return { folded, m: pick <= 0 ? m : turn(m, options[pick - 1]) };
    });
    return {
      ...part, matrices: choices.filter((c) => !c.folded).map((c) => c.m), pressed: choices.filter((c) => c.folded).map((c) => c.m),
      picks: result.slice(offset, offset + counts[i]),
    };
  });
  return { parts: fitted, blocked: result.filter((n) => n < 0).length };
}
// Fit the heads first. Their poses are pinned to their stalk ends. Blades
// can then turn away from both their neighbours and the fitted flowers.
function merged(model) {
  const body = model.groups[0];
  const flowers = model.groups[1] ?? null;
  const heads = flowers == null ? [] : patches.split(flowers, false);
  const stems = patches.supports(body);
  const joined = patches.mounted(body, heads, stems);
  const fitted = fit(joined.heads, UNIFORM, joined.stems);
  const bloom = flowers == null ? [] : [patches.rebuild(flowers, fitted.parts)];
  const blades = patches.split(body, true);
  const fixed = [...stems, ...bloom.map((q) => ({ ...q, joint: -1.0 }))];
  const leaves = fit(blades, FAN, fixed, '', true);
  const stem = patches.rebuild(body, leaves.parts);
  return { ...model, groups: [stem, ...bloom], blocked: fitted.blocked + leaves.blocked };
}
export function finish(model, live = false) {
  if (model.groups[0].mesh.parts != null) return merged(model);
  const s = model.settings;
  const groups = model.groups;
  const leaves = groups.filter((part) => part.kind.startsWith('leaf') || part.kind.startsWith('basal') || part.kind === 'broad');
  const vine = s.id === 'bougainvillea';
  const sp = catalog.entry(s.id);
  const florist = ['florist', 'greenery'].includes(sp.form);
  const supports = groups.filter((part) => florist && part.kind === 'stem').map((part) => ({ ...part, joint: -1.0 }));
  const fruit = ['winterberry', 'pussy-willow', 'seeded-eucalyptus', 'hypericum'].includes(s.id);
  const flowers = [];
  groups.forEach((part, i) => {
    if (!(part.parentHead == null && (part.kind.startsWith('flower') || (florist && part.kind === 'bud') || part.kind.startsWith('fruit')) &&
      (!vine || part.kind.startsWith('flower-bract')))) return;
    flowers.push(vine ? { ...part, mesh: g.merge([part.mesh, groups[i + 1].mesh]) }
      : part.mesh.bladeRows != null || part.mesh.layerRows != null ? { ...part, flexGrid: true } : part);
  });
  // A wrapped leaf base, unlike a petal, can sheath several stem radii.
  const base = !florist ? 0 : sp.id === 'ornamental-cabbage' ? 2.1 * sp.gauge
    : sp.id === 'banksia' ? sp.gauge * 1.18
    : sp.habit === 'basal' ? max(4.4, sp.gauge * 2.0)
    : sp.outline === 'round' ? 2.35 * sp.gauge
    : max(2.2, min(sp.blade * 0.061, sp.gauge * 2.4));
  // Leaf and flower fitting depend only on the shared stem. PolyWorld runs
  // them in parallel helpers; here they run one after the other.
  const foliage = leaves.map((part) => ({ ...part, joint: base }));
  const trials = florist ? FAN : TRIALS;
  const mounted = florist && (['cloud', 'sprig', 'fan', 'panicle', 'orchid'].includes(sp.layout) || s.id === 'alstroemeria');
  const options = fruit || mounted ? CLUSTERS : florist ? FAN : vine || ['bleeding-heart', 'hydrangea'].includes(s.id) ? UNIFORM
    : sp.form === 'pea' ? RACEME : TRIALS;
  // Joint tolerances are millimetres, independent of later trial scales.
  const joint = mounted ? 0.0 : fruit ? (sp.layout === 'winter' ? 0.0 : 2.1)
    : florist ? max(0.54, min(sp.diameter * s.size * 0.00081, sp.gauge * 1.78)) : 0.0;
  // A new cohort can open several neighbouring bracts at once. Retry
  // trapped flowers with the wider pivots while keeping the joint fixed.
  const fitted = fit(flowers.map((part) => ({ ...part, joint })), options, supports, '', s.bloomStage != null);
  const blades = fit(foliage, trials, supports, live && leaves.length > 0 && flowers.length > 0 ? '.leaves' : '', true);
  const table = new Map([...blades.parts, ...fitted.parts].map((part) => [part.kind, part]));
  const out = groups.flatMap((part, i) => {
    const key = vine && part.kind.startsWith('flower') && !part.kind.startsWith('flower-bract') ? groups[i - 1].kind : part.kind;
    const solved = table.get(key);
    if (part.parentHead != null) {
      const head = table.get(part.parentHead);
      return [{ ...part, matrices: head.matrices.flatMap((m) => part.localPoses.map((local) => tr.multiply(m, local))) }];
    }
    if (part.kind === 'silk') return [desert.web(catalog.entry(s.id), s, blades.parts)];
    if (solved == null) return [part];
    if (solved.pressed.length === 0) return [{ ...part, matrices: solved.matrices }];
    if (solved.matrices.length === 0) return [{ ...part, mesh: organic.folded(part.mesh), matrices: solved.pressed }];
    return [{ ...part, matrices: solved.matrices },
      { ...part, kind: part.kind + '-fold', mesh: organic.folded(part.mesh), matrices: solved.pressed }];
  });
  return { ...model, groups: out, blocked: blades.blocked + fitted.blocked };
}
