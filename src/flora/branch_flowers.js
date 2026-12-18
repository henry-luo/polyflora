// Port of home_flora/branch_flowers.ls. One Plant2 inflorescence supplies
// one insertion. Reuse Flora's floret meshes along a local raceme, panicle
// or terminal spray in millimetres.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as garden from './garden.js';
import { add, unique } from '../lambda/core.js';

export function build(b, sp, s, phase) {
  const chain = b.pendant === true;
  const panicle = sp.id === 'lilac';
  const n = b.florets;
  const d = sp.diameter;
  const length = chain ? d * 6.4 : panicle ? d * 4.1 : 0.0;
  const path = (t) => [d * 0.41 * t * t, length * t, d * 0.17 * t * Math.sin(t * 4.5)];
  const nodes = Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n, a = i * 2.39996 + s.seed * 0.3;
    const u = panicle || chain ? t : 0.0, base = path(u);
    const r = d * (chain ? 0.47 - 0.23 * t : panicle ? 1.24 - 0.93 * t : 1.52 * Math.sqrt(t));
    const angle = chain ? 1.43 : panicle ? 1.21 - 0.58 * t : 1.24 * Math.sqrt(t);
    const tip = add(base, g.radial(a, r, d * (chain ? 0.33 : panicle ? 0.42 : 1.47 - 0.75 * t)));
    const scale = d * 0.01 * (0.91 + 0.14 * g.random(i + 17 * s.seed)) * (chain || panicle ? 1.05 - 0.32 * t : 1.0);
    return { root: base, pos: tip, m: p.scaled(tip, a, 0.0 - angle, scale), scale,
      stage: (chain || panicle) && phase === 'open' && t > 0.84 ? 'bud' : phase };
  });
  const stem = length > 0 ? [g.tube(Array.from({ length: 13 }, (_, i) => path(i / 12.0)), Array.from({ length: 13 }, (_, i) => 1.68 - i * 0.095), 6, p.GREEN)] : [];
  const axes = nodes.map((v) => g.pedicel(v.root, v.pos, v.m.slice(4, 7).map((x) => x / v.scale), 0.87, p.GREEN, 6));
  const stages = unique(nodes.map((q) => q.stage));
  const flowers = stages.flatMap((stage) => garden.flowers(sp, s, stage, nodes.filter((q) => q.stage === stage).map((q) => q.m)));
  return { role: 'flower', nominal_span: 100.0, center: [0, length * 0.5 + d * 0.7, 0],
    groups: [p.single('pedicels', g.merge([...stem, ...axes])), ...flowers] };
}
