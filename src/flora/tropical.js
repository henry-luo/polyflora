// Port of home_flora/tropical.ls: attached tropical flowers and hanging
// racemes from nature/canopy.js.
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import * as flower from './brush_bloom.js';
import { add, sub, mul } from '../lambda/core.js';

export function head(p, k, a, tip) {
  if (p.rosette) return flower.bloom(p, k, tip, 0.191, p.accent, 10, 4, 0.85, { point: 0.91, heart: m.linear('#a066da') });
  const spathe = b.blade(p, k, tip, a, 0.131, 0.19, 0.092, p.accent, { fold: 0.51, arch: -0.013, flare: -0.42 });
  const spadix = b.stem(p, tip, add(add(tip, mul(m.radial(a), 0.062)), mul(m.UP, 0.149)), 0.015, 0.009, m.linear('#efce67'), { cols: 12 });
  return { k: k + 1, parts: b.tagged([spathe, spadix], 'flower', null, 'spadix') };
}
export function raceme(p, k, tip) {
  if (p.f === 'climbingRose') return flower.bloom(p, k, tip, 0.038, p.accent, 9, 3, 0.51, { small: true });
  if (['grape', 'wisteria'].includes(p.f)) {
    const fruit = p.f === 'grape';
    const length = fruit ? 0.115 : 0.241;
    const stem = b.stem(p, tip, sub(tip, mul(m.UP, length)), 0.0025, 0.0012, p.base);
    const parts = [];
    for (let j = 0; j <= 30; j++) {
      const pt = add(add(tip, mul(m.UP, (-length * j) / 31)), mul(m.radial(j * m.TURN), 0.026 * (1 - j / 34)));
      parts.push(...b.tagged([b.bead(p, pt, 0.015, fruit ? 0.017 : 0.024, b.varied(p, k + j, p.accent), { cols: 5, rows: 4, fine: j % 3 !== 0 })],
        fruit ? 'fruit' : 'flower', fruit ? 'flower' : null, p.f));
    }
    return { k: k + 31, parts: [stem, ...parts] };
  }
  return { k, parts: [] };
}
