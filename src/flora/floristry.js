// Port of home_flora/floristry.ls. Florist cultivars use the same saved
// settings and fitting pipeline as garden plants.
import * as heads from './florist_heads.js';
import * as branches from './florist_branches.js';
import * as spikes from './florist_spikes.js';
import * as sprays from './florist_sprays.js';
import * as garden from './garden.js';
import * as fruit from './fruit.js';
import * as g from './geometry.js';
import * as cycle from './bloom_stage.js';
import * as p from './petals.js';
import * as f from './foliage.js';
import * as stages from './stages.js';
import * as bloom from './florist_bloom.js';
import { add, mul, pow, max, min, sum, idiv } from '../lambda/core.js';

export const FORMS = ['Whole plant', 'Cut stem', 'Bunch', 'Dried bunch'];
const drying = (sp) => ['babys-breath', 'caspia', 'statice', 'billy-buttons', 'sea-holly', 'globe-amaranth',
  'rice-flower', 'silver-dollar', 'baby-blue', 'seeded-eucalyptus', 'pampas-grass', 'bunny-tail', 'banksia',
  'king-protea', 'hanging-amaranthus', 'curly-willow', 'pussy-willow', 'plumed-celosia', 'cockscomb'].includes(sp.id);
const form_control = (sp) => ['preparation', 'Form', 0, drying(sp) ? 3 : sp.id === 'ornamental-cabbage' ? 1 : 2, 1];
export function controls(sp) {
  const fruit = ['hypericum', 'winterberry', 'pussy-willow', 'seeded-eucalyptus'].includes(sp.id);
  const leaf = sp.form === 'greenery' || fruit;
  const rosette = sp.id === 'ornamental-cabbage';
  const excluded = [...(leaf ? ['opening'] : []), ...(leaf && !fruit ? ['color', 'size'] : []),
    ...(rosette ? ['spread', 'stems'] : []), ...(sp.layout === 'winter' ? ['leafAge', 'leafVariation', 'leafSize', 'leafColor'] : [])];
  return [form_control(sp), ...garden.controls(sp).filter((r) => !excluded.includes(r[0])).map((r) =>
    (r[0] === 'stems' && leaf ? ['stems', 'Shoots', 1, 12, 1]
      : r[0] === 'leaves' && sp.layout === 'winter' ? ['leaves', 'Twig nodes', 3, 48, 1]
      : r[0] === 'size' && fruit ? ['size', 'Fruit or catkin (%)', 65, 140, 5] : r))];
}

const pedicel_length = (id) => (id === 'alstroemeria' ? 134 : 73);
function site(sp, s, ax, j, i) {
  const id = sp.id, layout = sp.layout;
  const k = ax.k + 37 * i;
  const t = i / max(1, sp.count - 1);
  const spike = ['spike', 'orchid', 'paw'].includes(layout);
  const fork = layout === 'fork';
  const solo = layout === 'solo';
  const central = solo || (fork && i === 0);
  const a = id === 'kangaroo-paw' ? 1.16 + ax.a + 0.47 * Math.sin(2.18 * i) : i === 0 && j === 0 ? 0.09
    : layout === 'orchid' ? 0.28 + 1.54 * Math.sin(2.3 * i + j) : ax.a + i * 2.39996 + 0.45 * g.random(k);
  const rank = solo ? stages.stage(s.seed, j, s.stems) : i === 0 && j === 0 ? 'open'
    : t > 0.79 ? 'bud' : t > 0.6 ? 'half' : g.random(k + 2) < 0.14 ? 'fading' : j % 3 === 1 ? 'alternate' : 'open';
  const pitch = sp.tilt * (layout === 'paw' ? 0.79 + 0.57 * g.random(k + 4) : 0.77 + 0.31 * g.random(k + 4)) * (rank === 'bud' ? 0.36 : rank === 'fading' ? 1.37 : 1.0);
  const scale = sp.diameter * s.size * 0.0001;
  const d = 100 * scale;
  const root = f.at(ax, central ? 1.0 : layout === 'paw' ? 0.738 + 0.262 * t : id === 'veronica' ? 0.72 + 0.28 * t : spike ? 0.565 + 0.435 * t : fork ? 0.62 + 0.27 * t : 1.0);
  const span = central ? 0.0 : fork ? d * (0.89 + 0.38 * g.random(k + 6))
    : spike ? d * (layout === 'paw' ? 0.22 : id === 'tuberose' ? 0.16 : id === 'veronica' ? 0.39 : 0.33) * (1 - 0.42 * t)
    : d * Math.sqrt(i + 0.36) * 0.51;
  const lift = fork ? ax.h * (0.29 - 0.13 * t) : id === 'tuberose' ? d * (0.08 + 0.14 * t) : spike ? d * (0.19 + 0.19 * t) : d * (1.22 - 0.45 * t);
  const end = central ? root : add(root, g.radial(a, span, lift));
  const r = min(sp.gauge * 0.45, 0.042 * d);
  const size = scale * (0.9 + 0.15 * g.random(k + 8)) * (rank === 'bud' ? 0.88 - 0.26 * t : 1.0);
  const swing = layout === 'orchid' || id === 'alstroemeria';
  const angle = id === 'alstroemeria' ? 0.49 + 0.68 * t : pitch;
  const m = p.scaled(swing ? root : end, a, -angle, size);
  if (swing) {
    const length = size * pedicel_length(id);
    return {
      pos: add(root, g.radial(a, length * Math.sin(angle), length * Math.cos(angle))), stage: rank, matrix: m,
      twigs: t === 1.0 ? [bloom.oval(root, 0.54 * sp.gauge, 0.57 * sp.gauge, p.GREEN, 8)] : [],
    };
  }
  return {
    pos: end, stage: rank, matrix: m,
    twigs: central ? [] : [g.pedicel(root, end, g.radial(a, Math.sin(pitch), Math.cos(pitch)), r, p.GREEN, 9, fork ? 0.11 : 0.08, true)],
  };
}
export function parts(v) {
  if (['cloud', 'sprig', 'fan', 'panicle'].includes(v.layout) || v.id === 'oncidium') {
    const flower = v.stage === 'bud' ? bloom.bud(v) : v.id === 'oncidium' ? bloom.focal(v) : sprays.floret(v);
    return [p.single(v.stage === 'bud' ? 'bud' : 'flower', sprays.mount(v, flower))];
  }
  if (v.layout === 'orchid' || v.id === 'alstroemeria') {
    const organ = v.stage === 'bud' ? bloom.bud(v) : bloom.focal(v);
    return [p.single(v.stage === 'bud' ? 'bud' : 'flower', bloom.mounted(organ, pedicel_length(v.id), 1.81, p.GREEN))];
  }
  if (v.stage !== 'bud' && ['herbaceous-peony', 'china-aster', 'lisianthus'].includes(v.id)) return heads.double_bloom(v);
  if ((v.stage !== 'bud' || v.variation.bloomStage == null) &&
    ['pampas-grass', 'bunny-tail', 'hanging-amaranthus', 'plumed-celosia', 'cockscomb'].includes(v.id)) return spikes.build(v);
  if (v.stage !== 'bud' && ['king-protea', 'pincushion-protea', 'banksia', 'ornamental-pineapple', 'kangaroo-paw'].includes(v.id)) return spikes.build(v);
  if (v.id === 'queen-annes-lace') return heads.build(v);
  if (v.stage !== 'bud' && ['scabiosa', 'sea-holly', 'billy-buttons', 'astrantia', 'globe-amaranth'].includes(v.id)) return heads.build(v);
  const mesh = v.stage === 'bud' ? bloom.bud(v) : v.id === 'anthurium' ? bloom.focal(v) : sprays.floret(v);
  return [{ ...p.single(v.stage === 'bud' ? 'bud' : 'flower', mesh), roughness: v.id === 'anthurium' ? 0.33 : 0.68 }];
}
// Reapply every accessory's local transform after its head pivots in Stage D.
function place(v, poses) {
  const organs = parts(v);
  const placed = stages.tag(v.stage, p.place(organs, poses), v.variation);
  return placed.map((part, i) => (i > 0 && organs[0].kind === 'flower-head'
    ? { ...part, parentHead: placed[0].kind, localPoses: organs[i].matrices } : part));
}
export function generate(sp, options) {
  // Store the user's plant settings separately from the trimmed stem.
  const saved = garden.settings({ ...sp, preparation: 0 }, options, [form_control(sp), ...garden.controls(sp)]);
  const single = saved.preparation === 1;
  const dried = saved.preparation === 3;
  const s = saved.preparation === 0 ? saved : {
    ...saved, stems: single ? 1 : saved.stems === 1 ? 3 : saved.stems,
    spread: single ? saved.spread : 0.76 * saved.spread,
    leafAge: dried ? 98 : saved.leafAge, weathering: dried ? 93 : saved.weathering,
  };
  const model = sp.form === 'greenery' || sp.layout === 'fruit' ? branches.generate(sp, s) : flowering(sp, s);
  return { ...model, settings: saved, groups: dried ? model.groups.map((part) => (part.mesh.down != null ? { ...part, roughness: 0.93 } : dry(part))) : model.groups };
}
function dry(part) {
  const m = part.mesh;
  const foliage = part.kind === 'stem' || part.kind.startsWith('leaf');
  const colors = [];
  for (let i = 0; i <= idiv(m.colors.length, 3) - 1; i++) {
    const j = i * 3;
    const c = [m.colors[j], m.colors[j + 1], m.colors[j + 2]];
    const y = sum(mul(c, [0.28, 0.57, 0.15])), light = 0.21 + 0.73 * y;
    colors.push(...p.mix(c, [light, light * 0.864, light * 0.65], foliage ? 0.74 : 0.38));
  }
  return { ...part, roughness: 0.93, mesh: { ...m, colors } };
}
const sortBy = (list, key) => list.map((x, i) => [key(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((e) => e[2]);
function flowering(sp, s) {
  const axes = Array.from({ length: s.stems }, (_, i) => f.axis(sp, s, i));
  const spray = ['cloud', 'sprig', 'fan', 'panicle'].includes(sp.layout) || sp.id === 'oncidium' ? sprays.build(sp, s, axes) : null;
  let raw;
  if (spray != null) raw = spray.sites;
  else {
    raw = [];
    axes.forEach((ax, j) => { for (let i = 0; i <= sp.count - 1; i++) raw.push(site(sp, s, ax, j, i)); });
  }
  const phases = cycle.sequence(s, raw.map((q) => q.stage));
  const sites = raw.map((q, i) => {
    const w = cycle.depth(s, phases[i]);
    if (w === 0 || sp.layout !== 'solo') return { ...q, stage: phases[i] };
    const ax = axes[i];
    const pitch = p.mix(sp.tilt, 2.12 + 0.67 * g.random(ax.k + 13), w);
    const yaw = i === 0 ? 0.73 : ax.a;
    const pos = f.neck(ax, yaw, pitch, w);
    const size = Math.sqrt(sum(pow(q.matrix.slice(4, 7), 2)));
    return { ...q, stage: phases[i], pos, matrix: p.scaled(pos, yaw, -pitch, size) };
  });
  const groups = stages.NAMES.flatMap((stage) => {
    const poses = sites.filter((q) => q.stage === stage).map((q) => q.matrix);
    return poses.length > 0 ? place(stages.profile(sp, s, stage), poses) : [];
  });
  const focus = sp.id === 'hanging-amaranthus' ? [0, -1.32, 1.39] : sp.id === 'pampas-grass' ? [0, 1.91, 0.45]
    : sp.id === 'ornamental-pineapple' && sites[0].stage === 'fruit' ? [0, 0.88, 0.06]
    : ['banksia', 'plumed-celosia', 'bunny-tail', 'ornamental-pineapple'].includes(sp.id) ? [0, 0.73, 0.11]
    : sp.id === 'anthurium' ? [0, -0.27, 0.16] : sp.id === 'kangaroo-paw' ? [0.73, 0.18, 0.26]
    : ['king-protea', 'cockscomb', 'billy-buttons', 'globe-amaranth', 'queen-annes-lace'].includes(sp.id) ? [0, 0.28, 0.1] : [0, 0, 0];
  // Prefer an unobstructed front-facing flower over the first branch joint.
  const candidates = sites.filter((q) => q.stage === 'open');
  const choice = candidates.length === 0 || (spray == null && sp.layout !== 'spike') ? sites[0]
    : sortBy(candidates, (q) => 0.0 - q.pos[2] - (sp.id === 'babys-breath' ? 0.95 : 0.51) * q.pos[1] - q.matrix[6] * (sp.id === 'babys-breath' ? 7 : 143))[0];
  // The first flower on a fork sits directly on the shoot. Start the bend
  // above its highest lateral (0.89), keeping that junction fixed.
  const shaped = ['solo', 'fork'].includes(sp.layout)
    ? axes.map((ax, i) => f.direct(ax, sites[i * sp.count].matrix, sp.layout === 'fork' ? 0.90 : f.neck_start(cycle.depth(s, phases[i])))) : axes;
  const body = f.build(sp, s, shaped, spray == null ? sites.flatMap((q) => q.twigs) : spray.twigs);
  const scale = sp.id === 'pampas-grass' ? 2.0 : ['hanging-amaranthus', 'plumed-celosia', 'banksia', 'kangaroo-paw'].includes(sp.id) ? 1.53
    : sp.diameter < 14 ? 2.6 : sp.id === 'anthurium' ? 1.32 : ['globe-amaranth', 'billy-buttons', 'bunny-tail', 'stock', 'tuberose'].includes(sp.id) ? 1.25 : 1.0;
  return {
    species: sp.latin, settings: s, heads: [{ pos: add(choice.pos, mul(focus, sp.diameter * s.size * 0.01)),
      ...(sp.id === 'ornamental-pineapple' && choice.stage === 'fruit' ? { axis: [0.32, 0.13, 1.0], diameter: sp.diameter * s.size * 0.016 } : {}) }],
    diameter: sp.diameter * s.size * 0.01 * scale,
    groups: [...body, ...groups, ...fruit.groups(s, sites.filter((q) => q.stage === 'fruit').map((q) => q.matrix),
      sp.layout === 'orchid' || sp.id === 'alstroemeria' ? pedicel_length(sp.id) : 4.0)],
  };
}
