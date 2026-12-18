// Port of home_flora/clusters.ls. Small florets share one local mesh for
// an entire inflorescence.
import * as contact from './contact.js';
import * as g from './geometry.js';
import * as p from './petals.js';
import * as t from '../lambda/scene/transform.js';
import { mul, div, max, sum } from '../lambda/core.js';

function ray(v, j, n, u, d) {
  const wide = v.id === 'bigleaf-hydrangea';
  const arc = max(0.0, Math.sin(Math.PI * u));
  const width = wide ? 0.51 * arc ** 0.42 : 0.17 * arc ** 0.85;
  const angle = 0.16 + 1.27 * (1.0 - v.opening) + 0.124 * Math.sin(j * 36 + v.key);
  const dry = v.old ? u * u * (0.49 + 0.1 * Math.sin(j + 6 * d)) : 0.0;
  const m = g.pose(p.ZERO, (j * g.TAU) / n, angle);
  const pigment = p.mix(v.base, v.tip, Math.sqrt(u));
  const col = mul(p.mix(pigment, [0.66, 0.39, 0.22], dry), 0.93 + 0.051 * Math.cos(11 * d));
  return g.vertex(t.point(m, [d * (0.006 + width), 0.16 * d * d * arc - dry + 0.031 * Math.sin(d * 7 + j) * u, u]), col);
}
export function star(v, n) {
  const wide = v.id === 'bigleaf-hydrangea';
  const steps = wide ? 12 : 5;
  const rays = Array.from({ length: n }, (_, j) => {
    const points = [];
    for (let i = 0; i <= steps; i++) for (let c = 0; c <= steps; c++) points.push(ray(v, j, n, i / steps, (2.0 * c) / steps - 1.0));
    return g.grid(steps, steps, false, points);
  });
  const threads = Array.from({ length: n }, (_, i) => {
    const a = (i * g.TAU) / n + 0.44;
    const end = g.radial(a, wide ? 0.09 : 0.35, wide ? 0.14 : 0.74 + 0.13 * Math.sin(37 * i));
    return g.tube([p.ZERO, mul(end, 0.94), end], [0.024, 0.018, 0.058], 4, p.mix(v.tip, p.CREAM, 0.71));
  });
  return g.merge([...rays, ...threads]);
}

function site(v, i, n) {
  const globe = v.id === 'allium';
  const show = !globe && i < 16;
  const a = show ? (i * g.TAU) / 16.0 : i * 2.39996;
  const k = v.key + i * 13;
  const radius = globe ? 42.0 + 1.9 * g.random(k) : show ? 39.0 : 33.0 * Math.sqrt((i - 15.0) / (n - 15.0));
  const angle = globe ? Math.acos(1.0 - (1.97 * (i + 0.5)) / n) : radius * 0.016;
  const closed = v.stage === 'bud' || (v.stage !== 'withered' && !show && g.random(k + 9) < 0.59 * (1.0 - v.opening));
  const factor = v.stage === 'bud' ? 0.49 : v.stage === 'half' ? 0.86 : 1.0;
  const pos = globe ? mul(g.radial(a, radius * Math.sin(angle), radius * Math.cos(angle) + 8), factor)
    : mul(g.radial(a, radius, 31.0 - 0.009 * radius * radius + 3.0 * g.random(k + 1)), factor);
  const scale = (globe ? 7.4 : show ? 12.8 : 2.9) * (0.82 + 0.29 * g.random(k + 4));
  const m = p.scaled(pos, a, -angle, scale);
  return { pos, kind: closed ? 'bud' : show || globe ? 'flower' : 'fertile', pose: t.multiply(m, g.pose(p.ZERO, k * 0.143)) };
}
export function build(v) {
  const globe = v.id === 'allium';
  const n = globe ? 217 : 157;
  const raw = Array.from({ length: n }, (_, i) => site(v, i, n));
  const offsets = contact.sites(raw.map((q) => ({ pos: q.pos, r: q.kind === 'bud' ? 2.4 : globe ? 6.7 : q.kind === 'flower' ? 10.9 : 2.5 })));
  const sites = raw.map((q, i) => ({ ...q, pos: offsets[i], pose: contact.moved(q.pose, offsets[i]) }));
  const stems = sites.map((item) => {
    const m = item.pose, axis = [m[4], m[5], m[6]];
    return g.pedicel(p.ZERO, item.pos, div(axis, Math.sqrt(sum(mul(axis, axis)))), 0.32, p.GREEN, 3, 0.064);
  });
  const buds = sites.filter((item) => item.kind === 'bud').map((item) => item.pose);
  return [p.single('rays', g.merge(stems)),
    ...['flower', 'fertile'].flatMap((kind) => {
      const mats = sites.filter((item) => item.kind === kind).map((item) => item.pose);
      return mats.length > 0 ? [p.group(kind, star(v, globe ? 6 : kind === 'flower' ? 4 : 5), mats)] : [];
    }),
    ...(buds.length === 0 ? [] : p.place([p.bead('bud-floret', p.mix(v.tip, p.GREEN, 0.39), 0.36, 0.54, 0.44)], buds))];
}
