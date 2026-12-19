// Port of home_flora/mount.ls. Resolve the visible detail region in the
// immutable balanced host. Preserve source IDs, including gaps from
// reduction, through stage batching and fitting.
import * as seeds from '../botany/seed_profiles.js';
import * as shrub from './shrub_sites.js';
import * as tr from '../lambda/scene/transform.js';
import * as a from '../plant/attachments.js';
import * as organs from '../botany/organs.js';
import * as t from './templates.js';
import * as g from './geometry.js';
import * as bloom from './bloom_stage.js';
import * as fitting from './fitting.js';
import { sub, mul, cumsum, unique, raise, error } from '../lambda/core.js';

const TRIALS = [];
for (const scale of [1.0, 0.88, 0.72, 0.6])
  for (const tilt of [0.14, 0.3, 0.51, 0.74, 0.96])
    for (let i = 0; i <= 7; i++) {
      const angle = (i * Math.PI) / 4, m = g.pose([0, 0, 0], angle, tilt);
      const v = tr.multiply(m, g.pose([0, 0, 0], 0.0 - angle));
      TRIALS.push([0, 1, 2, 4, 5, 6, 8, 9, 10].map((k) => v[k] * scale));
    }
function distance(site, center) {
  const delta = sub(site.frame.position, center);
  return delta.reduce((s, x) => s + x * x, 0);
}
// Lambda's sort by key is stable and ascending.
const sortBy = (list, key) => list.map((q, i) => ({ q, i, k: key(q) })).sort((x, y) => (x.k < y.k ? -1 : x.k > y.k ? 1 : x.i - y.i)).map((e) => e.q);
export function region(host, b, req, s) {
  const sites = b.cards != null ? shrub.sites(host, b, req.slots ?? null) : a.sites(host, { role: b.role, slots: req.slots ?? null });
  if (sites.length === 0 || (req.slots != null && req.slots.length !== sites.length)) raise(error('No compatible Plant sites or invalid explicit slot IDs'));
  const n = req.slots != null ? sites.length : req.detailCount != null ? req.detailCount : 24;
  if (n < 1 || n > 128 || n !== Math.trunc(n)) raise(error('Choose 1 to 128 detailed organs per region'));
  const grids = host.structure.lodGrids;
  const offsets = cumsum([0, ...Array.from({ length: Math.trunc(grids.length / 3) }, (_, i) => (grids[i * 3] + 1) * (grids[i * 3 + 1] + 1))]);
  const parents = host.structure.sourceGrids;
  const remap = parents == null ? null : new Map(parents.map((id, i) => [String(id), i]));
  const ordered = sortBy(sites, (q) => 0.0 - q.frame.position[2] - 0.27 * q.frame.position[1] - 0.11 * q.frame.position[0]);
  const anchor = req.focusSlot == null ? ordered[0] : sites.find((q) => q.slot === req.focusSlot) ?? null;
  if (anchor == null) raise(error('Focus slot is unavailable on this host'));
  const nearest = sortBy(sites.map((q) => ({ ...q, distance: distance(q, anchor.frame.position) })), (q) => q.distance);
  const selected = nearest.slice(0, Math.min(n, sites.length));
  const original = selected.map((q) => t.phase(b, req, s, q));
  const flowers = original.filter((v) => v !== 'fruit');
  const offset = cumsum([0, ...original.map((v) => (v === 'fruit' ? 0 : 1))]);
  const phases = b.role === 'cone' || req.phase != null ? flowers : bloom.sequence(s, flowers);
  return selected.map((q, i) => {
    const phase = original[i] === 'fruit' ? 'fruit' : phases[offset[i]];
    const span = b.flora === 'almond' && phase === 'fruit' ? seeds.find(517).width : b.flora === 'apple' && phase !== 'fruit' ? 38 : b.diameter;
    const scale = 1 + 0.002 * s.shapeVariation * (g.random(q.slot + s.variationSeed * 19) - 0.5);
    const parent = remap == null ? q.parent : remap.get(String(q.parent));
    const r = parent == null || host.structure.axes == null ? 0.0 : host.structure.axes[parent].radius;
    const joint = parent == null ? [0, 0, 0] : [offsets[parent], offsets[parent + 1], Math.min(11.0, 3.0 + 1000 * r)];
    const pose = ['fruit', 'mature'].includes(phase) ? { ...q.frame, quaternion: tr.quaternion_axis_angle([1.0, 0.0, 0.0], 2.85) } : q.frame;
    return { ...q, frame: pose, joint, phase, diameter_m: span * s.size * scale * 0.00001 };
  });
}
function batch(template, sites) {
  const poses = sites.map((site) => {
    const size = (1000 * site.diameter_m) / template.nominal_span;
    return tr.compose(mul(site.frame.position, 1000), site.frame.quaternion, [size, size, size]);
  });
  return { sites, template, matrices: poses, assembly: template.groups, joints: sites.map((q) => q.joint), joint: 0.0 };
}
const metres = (m) => [...m.slice(0, 15).map((x) => x * 0.001), 1.0];
function assemble(part) {
  const poses = part.matrices.map(metres);
  const template = part.template;
  const groups = organs.place(template.groups, poses);
  const tip = template.focus ?? [0.0, 0.54, 0.0];
  return {
    groups: groups.map((group, i) => ({ ...group, stage: template.stage, slots: part.sites.map((q) => q.slot), perSlot: template.groups[i].matrices.length })),
    heads: part.sites.map((q, i) => {
      const m = poses[i];
      return { slot: q.slot, stage: template.stage, sex: template.role === 'cone' ? 'female' : 'bisexual', pos: tr.point(m, tip), matrix: m,
        diameter: template.nominal_span * Math.sqrt(m.slice(4, 7).reduce((s, x) => s + x ** 2, 0)),
        requestedDiameter: q.diameter_m, trial: part.picks[i], axis: m.slice(4, 7) };
    }),
  };
}
export function fit(host, b, req, sp, s) {
  const candidates = region(host, b, req, s);
  const peak = s.bloomStage === 100 && req.phase == null && b.role !== 'cone';
  const phases = unique(candidates.map((q) => q.phase));
  const templates = b.phases.filter((phase) => phases.includes(phase) || (peak && phase === 'open'))
    .map((phase) => t.build(b, sp, s, phase, host.settings));
  let sites = candidates;
  let fallback = [];
  // Each pass restores the cards of rejected attachments in index order.
  const obstacles = host.groups.flatMap((part, i) => (i < 2 && part.mesh.indices.length > 0
    ? [{ mesh: part.mesh, matrices: [g.pose([0, 0, 0], 0, 0, 1000, 1000, 1000)], joint: i === 0 ? -2.0 : -1.0 }] : []));
  let rounds = null;
  let pass = 0;
  while (sites.length > 0) {
    const batches = templates.flatMap((template) => {
      const subset = sites.filter((q) => q.phase === template.stage);
      return subset.length > 0 ? [batch(template, subset)] : [];
    });
    const ids = sites.map((q) => q.slot);
    if (rounds == null) rounds = fitting.attached(batches, TRIALS, obstacles);
    const result = fitting.resolve(batches, TRIALS, rounds[pass]);
    pass += 1;
    const failed = result.parts.flatMap((part) => part.picks.flatMap((pick, i) => (pick < 0 ? [part.sites[i].slot] : [])));
    if (failed.length > 0) {
      if (req.slots != null || failed.includes(req.focusSlot) || req.strict) raise(error('Blocked Flora attachment slots ' + JSON.stringify(failed)));
      // Retain the native draw for ineligible auto-selected sites. Restoring
      // cards changes obstacles, so refit before publishing any replacement.
      fallback = [...fallback, ...failed];
      sites = sites.filter((q) => !failed.includes(q.slot));
      // Rejected slots may have held most of the open flowers. When the
      // remaining buds and half-blooms exceed the limit, open them and
      // refit their larger geometry. Never change fruit or a pinned phase.
      if (peak) {
        const flowers = sites.filter((q) => q.phase !== 'fruit');
        const late = flowers.filter((q) => ['bud', 'half'].includes(q.phase));
        if (late.length > bloom.late_limit(flowers.length)) {
          sites = sites.map((q) => (['bud', 'half'].includes(q.phase) ? { ...q, phase: 'open' } : q));
          rounds = null;
          pass = 0;
        }
      }
      continue;
    }
    const placed = result.parts.map((part) => assemble(part));
    const layers = placed.flatMap((p) => p.groups);
    const mounted = b.cards != null ? shrub.replace(host, sites, layers)
      : a.replace(host, { role: b.role, origin: b.origin, slots: ids, groups: layers });
    const heads = new Map(placed.flatMap((p) => p.heads.map((h) => [String(h.slot), h])));
    return { ...mounted, nativeSlots: fallback, heads: ids.map((id) => heads.get(String(id))), blocked: result.blocked };
  }
  raise(error('No clear sites in this region'));
}
