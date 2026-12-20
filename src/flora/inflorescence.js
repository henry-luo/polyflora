// Port of flora/inflorescence.ls. Sites along the axes of the new
// garden and Singapore collections.
import * as contact from './contact.js';
import * as fruit from './fruit.js';
import * as g from './geometry.js';
import * as necks from './pedicels.js';
import * as bloom from './bloom_stage.js';
import * as p from './petals.js';
import * as f from './foliage.js';
import * as stages from './stages.js';
import * as flowers from './flowers.js';
import { add, sub, mul, pow, max, min, sum, idiv, or, truthy } from '../lambda/core.js';

const among = (x, list) => list.includes(x);
const range0 = (n) => Array.from({ length: n + 1 }, (_, i) => i);

function stalk(sp, ax, a, t) {
  const k = sp.layout;
  const root = f.at(ax, 1.0);
  const direction = sub(root, f.at(ax, 0.98));
  const follow = mul(direction, (0.166 * ax.h) / Math.sqrt(sum(mul(direction, direction))));
  const bend = k === 'pendant' ? 0.31 : 0.52;
  if (sp.id === 'angel-trumpet')
    return g.cubic(root, add(root, follow), add(root, g.radial(a, ax.h * 0.17, ax.h * 0.14)), add(root, g.radial(a, ax.h * 0.26, ax.h * 0.06)), t);
  return g.cubic(root, add(root, follow), add(root, g.radial(a, ax.h * bend * 0.88, ax.h * 0.114)),
    add(root, g.radial(a, ax.h * bend, ax.h * (k === 'pendant' ? -0.34 : 0.034))), t);
}
const runner = (sp, ax) => ax.curved
  ? necks.sweep(Array.from({ length: 41 }, (_, i) => stalk(sp, ax, ax.a, i / 40.0)),
    Array.from({ length: 41 }, (_, i) => necks.gauge(sp) * (0.55 - (0.384 * i) / 40)), 9, [0.41, 0.552, 0.195], p.GREEN, false, 40)
  : g.stalk(Array.from({ length: 33 }, (_, i) => stalk(sp, ax, ax.a, i / 32.0)),
  Array.from({ length: 33 }, (_, i) => sp.gauge * (0.55 - i * 0.012)), 9, ax.tree ? [0.43, 0.284, 0.128] : [0.41, 0.552, 0.195], p.GREEN);

// Primary rays end in small umbels. Use the same junction and tangent for
// the ray sweep and every floret growing from its end.
function ray(sp, ax, index) {
  const top = f.at(ax, 1.0);
  const parent = necks.unit(sub(top, f.at(ax, 0.998)));
  const a = ax.a + index * 2.39996;
  const u = Math.sqrt((index + 0.5) / sp.umbelRays);
  const span = sp.umbelRadius;
  const pos = add(top, g.radial(a, u * span, (0.84 - 0.28 * u * u) * span));
  return { root: top, pos, dir: g.radial(a, 0.38 * u, Math.sqrt(1 - 0.1444 * u * u)), parentDir: parent,
    continueAxis: false, wilt: ax.dry, gauge: 0.42 * necks.gauge(sp) };
}
function coords(sp, ax, i, t, a, k) {
  const layout = sp.layout;
  const d = sp.diameter;
  const top = f.at(ax, 1.0);
  const disk = among(layout, ['cluster', 'umbel', 'crown']);
  const crown = layout === 'crown';
  const compact = layout === 'cluster';
  const reach = sp.pedicelReach != null ? d * sp.pedicelReach : compact ? d * Math.sqrt(sp.count) * 0.45 : d * Math.sqrt(sp.count) * 0.41;
  const limb = among(layout, ['arch', 'pendant']);
  const low = sp.axisStart != null ? sp.axisStart : layout === 'wood' ? 0.28 : layout === 'fork' ? 0.76 : sp.form === 'cone' ? 0.81
    : sp.form === 'beak' || sp.id === 'lilac' ? 0.71 : 0.55;
  // The final whorl shares the apex. Do not leave a bare spike above it.
  const u = sp.whorlSize != null ? idiv(i, sp.whorlSize) / (idiv(sp.count, sp.whorlSize) - 1.0)
    : layout === 'tiers' ? (idiv(i, 5) * 5.0) / sp.count : t;
  const node = limb || disk ? null : low + (1 - low) * u;
  const primary = sp.umbelRays != null ? ray(sp, ax, i % sp.umbelRays) : null;
  const root = primary != null ? primary.pos : limb ? stalk(sp, ax, ax.a, t) : disk ? top : f.at(ax, node);
  const radius = sp.id === 'angel-trumpet' ? d * (0.43 + 0.33 * g.random(k))
    : sp.form === 'beak' ? d * 0.021
    : primary != null || (disk && sp.count === 2) ? reach
    : disk ? reach * (crown ? 0.69 : Math.sqrt(0.08 + 0.92 * t))
    : sp.pedicelReach != null ? reach * (layout === 'panicle' ? 1.0 - 0.78 * t : 0.94 - 0.31 * t) * (0.88 + 0.24 * g.random(k))
    : layout === 'wood' ? ax.h * (0.038 + 0.084 * g.random(k))
    : layout === 'panicle' ? d * (1.9 - 1.74 * t)
    : layout === 'fork' ? d * (0.61 + 0.51 * g.random(k))
    : sp.genus === 'Bletilla' ? d * (0.46 - 0.24 * t)
    : sp.form === 'cone' ? d * (0.176 - 0.086 * t * t)
    : sp.genus === 'Lilium' || among(sp.id, ['madonna-lily', 'tiger-lily']) ? d * (0.84 - 0.34 * t)
    : sp.form === 'pea' && sp.count > 24 ? d * ((limb ? 0.68 : 0.54) - 0.32 * t)
    : layout === 'spray' || limb ? d * (0.55 - 0.29 * t)
    : d * (0.36 - 0.29 * t);
  const y = sp.id === 'angel-trumpet' ? -radius * 0.66
    : truthy(sp.noddingUmbel) ? -reach * (1.12 - 0.54 * t)
    : primary != null ? reach * 0.86
    : disk ? reach * (crown ? -0.16 : compact ? 0.82 - 0.33 * t : 1.0 - 0.76 * t)
    : sp.pedicelLift != null ? radius * sp.pedicelLift
    : sp.pedicelReach != null ? radius * (limb ? -0.36 : layout === 'panicle' ? 0.93 : 0.54)
    : sp.id === 'madonna-lily' ? radius * (0.43 + 0.42 * t) : sp.genus === 'Bletilla' ? radius * 0.68 : limb ? -0.31 * radius : layout === 'wood' || layout === 'fork' ? radius * 0.91 : radius * 0.34;
  const end = add(root, g.radial(a, radius, y * (0.83 + 0.34 * g.random(k + 1))));
  return { base: root, end, node, rayDir: primary?.dir ?? null };
}
function site(sp, s, ax, j, i, assigned = null) {
  const k = ax.k + 31 * i;
  const t = i / (sp.count - 1.0);
  const lily = sp.genus === 'Lilium' || among(sp.id, ['tiger-lily', 'madonna-lily']);
  const finalArm = ax.curved && sp.layout === 'arch' && i === sp.count - 1;
  const a = finalArm ? ax.a
    : sp.umbelRays != null ? ax.a + 2.4 * (i % sp.umbelRays) + (g.TAU * idiv(i, sp.umbelRays)) / idiv(sp.count, sp.umbelRays)
    : sp.whorlSize != null ? ax.a + (i * g.TAU) / sp.whorlSize + 0.62 * idiv(i, sp.whorlSize) + 0.16 * g.random(k)
    : sp.layout === 'umbel' && sp.count === 2 ? ax.a + i * Math.PI
    : ax.curved && sp.layout === 'arch' ? ax.a + (i % 2 === 0 ? 1.06 : -1.06)
    : lily ? ax.a + 2.4 * i : sp.id === 'lily-valley' ? ax.a + 0.46 * Math.sin(i * 2.64) : sp.form === 'beak' ? ax.a + 1.33 + Math.PI * i
    : sp.layout === 'tiers' ? i * 1.25664 + 0.53 * idiv(i, 5)
    : sp.layout === 'spray' ? 1.24 * Math.sin(2.4 * i) + 0.41 * ax.a
    : ax.a + 2.39996 * i + 0.24 * g.random(k + 6);
  const q = coords(sp, ax, i, t, a, k);
  const axis = among(sp.layout, ['spike', 'spray', 'arch', 'pendant', 'tiers', 'panicle']);
  const progress = axis ? t : sp.layout === 'cluster' ? 1.0 - t : g.random(k + 10);
  const stagger = axis && j > 0 ? 0.38 : 0.13;
  const age = progress + stagger * (g.random(ax.k + 81) - 0.5) + 0.24 * (0.91 - s.opening * 0.01);
  const phase = assigned != null ? assigned : sp.count < 6 ? stages.stage(s.seed, (j + i) % s.stems, s.stems)
    : age > 0.845 ? 'bud' : age > 0.65 ? 'half' : age < 0.115 ? 'fading'
    : g.random(k + 77) < 0.28 ? 'alternate' : 'open';
  const scale = (phase === 'bud' ? 0.61 + 0.39 * g.random(k + 83) : 1.0) * sp.diameter * s.size * 0.0001 * (0.86 + 0.22 * g.random(k + 2)) * (axis ? 1.07 - 0.29 * t : 1.0);
  const angle = sp.tilt + 0.24 * (g.random(k + 3) - 0.5) + (sp.layout === 'cluster' ? 0.67 * (t - 0.5)
    : axis && sp.tilt < 1.7 ? -0.47 * t ** 3.0 : 0.0);
  const wilt = bloom.depth(s, phase);
  const tilt = sp.id === 'angel-trumpet' ? 2.81 + 0.24 * g.random(k + 22)
    : phase === 'bud' && sp.form === 'cone' ? 0.17
    : phase === 'bud' && axis && sp.tilt < 1.52 ? max(0.16, angle * 0.53)
    : sp.form === 'beak' && phase !== 'bud' ? 0.0
    : wilt > 0 ? p.mix(angle, 2.44 + 0.56 * g.random(k + 37), wilt)
    : angle + (phase === 'withered' ? min(0.76, 2.94 - angle) : phase === 'fading' ? 0.28 : phase === 'half' ? -0.12 : 0.0);
  const r = sp.id === 'angel-trumpet' ? sp.gauge * 0.66 : lily ? 2.48 - 0.52 * t : sp.layout === 'wood' ? sp.gauge * 0.36 : min(sp.gauge * 0.43, sp.diameter * 0.035);
  const arch = sp.id === 'angel-trumpet' ? 0.135 : tilt > 1.85 ? 0.32 : 0.062;
  const steps = lily || among(sp.id, ['angel-trumpet', 'fuchsia', 'summer-snowflake']) ? 14 : sp.count > 28 ? 5 : 8;
  const direction = g.radial(a, Math.sin(tilt), Math.cos(tilt));
  const pos = wilt === 0 || among(sp.form, ['beak', 'cone']) ? q.end
    : sub(q.end, [0.0, 0.42 * wilt * Math.sqrt(sum(pow(sub(q.end, q.base), 2))), 0.0]);
  const parent = !ax.curved ? null : q.rayDir != null ? q.rayDir : sp.layout === 'arch'
    ? necks.unit(sub(q.base, stalk(sp, ax, ax.a, t - 0.002)))
    : necks.unit(sub(q.base, f.at(ax, or(q.node, 1.0) - 0.002)));
  const length = (0.74 - 0.39 * t) * sp.blade * s.leafSize * 0.01;
  const l = sp.nodeBract != null ? sp.nodeBract * length : 0;
  return {
    phase, pos, pose: p.scaled(pos, a, -tilt, scale), root: q.base, node: q.node, parentDir: parent, continueAxis: finalArm, wilt,
    r: scale * (phase === 'bud' ? 14 : phase === 'half' ? 29 : 41),
    bract: lily ? g.pose(q.base, a + 0.21, 0.21 + 0.46 * t, 0.18 * length, length, length)
      : sp.nodeBract != null ? g.pose(q.base, a + 0.89, 0.42 + 0.53 * t, 0.29 * l, l, l) : null,
    // The collar flares to 1.17 times the shaft. Size it against the
    // individual bud, including the smaller distal buds of a raceme.
    dir: direction, gauge: ax.curved ? min(r, 7.5 * scale) : r, steps, arch,
  };
}
function focus_point(sp, sites) {
  const blooms = sites.filter((item) => item.phase === 'open').map((item) => item.pos);
  if (blooms.length === 0) return sites[0].pos;
  if (sp.layout !== 'wood' && sp.id !== 'angel-trumpet') return blooms[0];
  // Aim at a flowering tip on the camera side of the canopy.
  const scores = blooms.map((pos) => pos[2] + (sp.id === 'angel-trumpet' ? 0.03 : 0.6) * pos[1]);
  const front = max(scores);
  return blooms[scores.findIndex((v) => v === front)];
}
function nodding(ax) {
  const pos = f.curved_end(ax, 0.73, ax.a, 2.94);
  return f.direct(ax, p.scaled(pos, ax.a, -2.94, 1.0), 0.73);
}
export function build(sp, s, shoots) {
  const axes = truthy(sp.noddingUmbel) ? shoots.map(nodding) : shoots;
  const original = [];
  axes.forEach((ax, j) => { for (let i = 0; i <= sp.count - 1; i++) original.push(site(sp, s, ax, j, i)); });
  const phases = bloom.sequence(s, original.map((q) => q.phase));
  const raw = original.map((q, i) => (phases[i] === q.phase ? q
    : site(sp, s, axes[idiv(i, sp.count)], idiv(i, sp.count), i % sp.count, phases[i])));
  const offsets = among(sp.form, ['beak', 'cone']) ? raw.map((q) => q.pos) : contact.sites(raw);
  const sites = raw.map((q, i) => ({ ...q, pos: offsets[i], pose: contact.moved(q.pose, offsets[i]) }));
  const support = f.pedicels(axes, sites, sp.layout === 'wood' ? [0.38, 0.26, 0.12] : p.GREEN);
  const extra = sp.umbelRays != null
    ? axes.flatMap((ax) => range0(sp.umbelRays - 1).map((i) => necks.lateral(ray(sp, ax, i), p.mix(p.GREEN, [0.54, 0.40, 0.142], ax.dry))))
    : among(sp.layout, ['arch', 'pendant']) ? axes.map((ax) => runner(sp, ax)) : [];
  const parts = stages.NAMES.flatMap((phase) => {
    const mats = sites.filter((item) => item.phase === phase).map((item) => item.pose);
    return mats.length > 0 ? stages.tag(phase, p.place(flowers.build(stages.profile(sp, s, phase)), mats), s) : [];
  });
  return {
    focus: focus_point(sp, sites), axes: support.axes, sites,
    branches: [...extra, ...support.branches],
    groups: [...support.bracts, ...parts, ...fruit.groups(s, sites.filter((q) => q.phase === 'fruit').map((q) => q.pose))],
  };
}
