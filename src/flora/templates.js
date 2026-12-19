// Port of home_flora/templates.ls. Local assemblies grow along +Y. The
// insertion is at the parent axis, including in the bud and fruit stages.
// No catalogue or viewer dependencies. Solid apple fruit (crown.ls) is not
// part of this port.
import * as seeds from '../botany/seed_profiles.js';
import * as heads from './seed_heads.js';
import * as fruit from './fruit.js';
import * as life from '../botany/reproduction.js';
import * as owners from '../botany/ownership.js';
import * as library from './catalog.js';
import * as garden from './garden.js';
import * as shop from './floristry.js';
import * as spray from './branch_flowers.js';
import * as sprays from './sprays.js';
import * as p from './petals.js';
import * as g from './geometry.js';
import * as organic from './variation.js';
import * as stages from './stages.js';
import * as tr from '../lambda/scene/transform.js';
import { add, mul, raise, error } from '../lambda/core.js';

export const BINDINGS = [
  ...owners.SHARED.filter((q) => q.binding != null).map((q) => {
    const sp = library.entry(q.flora);
    return { ...q, id: q.binding, host: q.plant, diameter: sp.diameter, phases: life.profile(q.flora) == null ? stages.NAMES : [...stages.NAMES, 'fruit'],
      role: q.flora === 'almond' ? 'fruit' : 'flower', origin: q.flora === 'almond' ? 'flower' : null };
  }),
  { id: 'apple-on-malus-v1', flora: 'apple', host: 97, role: 'fruit', origin: 'flower', diameter: 72,
    phases: [...stages.NAMES, 'fruit'] },
  { id: 'cone-on-douglas-v1', flora: 'douglas-cone', host: 'Douglas Fir', role: 'cone', diameter: seeds.find(37).width, phases: ['mature', 'young'] },
];

export function binding(req, host) {
  const b = BINDINGS.find((item) => item.id === req.binding) ?? null;
  if (b == null || req.plant.id !== b.flora || ![host.id, host.name].includes(b.host)) raise(error('Incompatible Flora host, plant or binding'));
  if ((req.plant.preparation != null && req.plant.preparation !== 0) || (req.phase != null && !b.phases.includes(req.phase)))
    raise(error('Invalid growth stage or preparation for a mounted organ'));
  return b;
}

export function phase(b, req, s, site) {
  const t = g.random(s.seed * 31 + site.slot * 17 + 9) * 0.74 + g.random(site.parent * 51 + s.seed) * 0.26;
  if (req.phase != null) return req.phase;
  if (b.role === 'cone' && req.plant.bloomStage != null) return s.bloomStage < 160 ? 'young' : 'mature';
  if (b.role === 'cone') return t < 0.32 ? 'young' : 'mature';
  return t < 0.11 ? 'bud' : t < 0.25 ? 'half' : t > 0.87 ? 'fading' : t > 0.65 ? 'alternate' : 'open';
}

// Physical organs are already in millimetres. The fitter and all three
// levels use the same pivot and the same site transform.
export function physical(b, phase, s, l) {
  const q = seeds.find(b.role === 'cone' ? 37 : 517);
  const stage = b.role === 'cone' ? (s.coneStage != null ? s.coneStage : phase === 'young' ? 100 : 200)
    : s.bloomStage <= 100 ? 200 : s.bloomStage;
  const mesh = heads.build(q, { bloomStage: stage }, l);
  const part = p.single(phase, mesh);
  return {
    role: b.role, origin: b.origin, stage: phase, nominal_span: q.width,
    focus: [0.0, mesh.reach + 0.5 * mesh.extent, 0.0],
    groups: [{ ...part, material: { encoding: 'linear', roughness: 0.72 } }],
  };
}
export function build(b, sp, s, phase, params) {
  if (b.role === 'cone' || (phase === 'fruit' && b.flora === 'almond')) return physical(b, phase, s, 0);
  if (phase === 'fruit' && b.flora === 'apple' && s.bloomStage <= 100) raise(error('Solid Flora apples on Plant hosts are not ported'));
  if (phase === 'fruit') {
    const q = life.profile(b.flora);
    const reach = b.flora === 'cherry' ? 76 : b.flora === 'apple' ? 21 : 16;
    const stage = s.bloomStage <= 100 ? { ...s, bloomStage: 200 } : s;
    const body = fruit.groups({ ...stage, id: b.flora }, [g.pose(p.ZERO, 0.0)], reach);
    return { role: 'fruit', origin: 'flower', stage: phase, nominal_span: 100.0, focus: [0, reach + q.h * life.scale(stage), 0], groups: body };
  }
  const profile = b.flora === 'apple' ? { ...sp, base: [0.98, 0.82, 0.8], tip: [1.0, 0.98, 0.95], alt: [0.94, 0.56, 0.63] } : sp;
  const king = b.flora === 'king-protea';
  const wide = ['bigleaf-hydrangea', 'pincushion-protea'].includes(b.flora);
  let flower;
  if (['cherry', 'apple'].includes(b.flora)) flower = sprays.flower(profile, s, phase);
  else if (b.florets != null) flower = spray.build(b, sp, s, phase);
  else {
    const groups = sp.form === 'florist' ? stages.tag(phase, shop.parts(stages.profile(sp, s, phase)), s)
      : garden.flowers(sp, s, phase, [g.pose(p.ZERO, 0.0)]);
    flower = { role: 'flower', nominal_span: 100.0, groups };
  }
  const lenY = wide ? 56 : king ? 39 : b.flora === 'dog-rose' ? 38 : b.flora === 'japanese-quince' ? 19 : b.role === 'fruit' ? 47.0
    : b.flora === 'cherry' ? 61.0 : b.pendant ? 48.0 : 24.0;
  const tip = [3.0, lenY, 1.5];
  const axis = Array.from({ length: 8 }, (_, i) => {
    const t = i / 7.0;
    return add(mul(tip, t), mul([-3.6, 0.0, 0.83], Math.sin(t * Math.PI)));
  });
  const stalk = g.stalk(axis, Array.from({ length: 8 }, (_, i) => (king || wide ? 0.67 + 1.6 * (i / 7.0) ** 2 : 1.54 - 0.58 * Math.sin((i * Math.PI) / 7))), 6,
    [0.45, 0.23, 0.11], [0.52, 0.56, 0.23]);
  const parts = organic.expand({ settings: s, groups: flower.groups }).groups;
  return { ...flower, stage: phase,
    focus: add(tip, flower.center ?? (king || wide ? [0, 28, 0] : b.flora === 'banksia' ? [0, 83, 0] : p.ZERO)),
    groups: [p.single('pedicel-' + phase, stalk), ...p.place(parts, [g.pose(tip, 0.0)])] };
}

// A collision query sees a complete assembly. Draws retain shared local meshes.
export function contact_mesh(groups) {
  const items = groups.flatMap((group) => group.matrices.map((m) => ({ positions: tr.points(m, group.mesh.positions), indices: group.mesh.indices })));
  const sizes = items.map((item) => Math.trunc(item.positions.length / 3));
  let shift = 0;
  const indices = [];
  items.forEach((item, i) => {
    for (const k of item.indices) indices.push(k + shift);
    shift += sizes[i];
  });
  return { positions: items.flatMap((item) => item.positions), indices };
}
