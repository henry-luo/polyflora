// Port of plant2/clonal_growth.ls. Seeded phyllotaxis and branch paths in
// the caller's coordinate system. Offset cohorts keep a free sector around
// the mother plant. The younger outer cohort is staggered so it can grow
// into gaps in the first ring.
import * as rng from '../botany/random.js';
import { add, sub, mul } from '../lambda/core.js';

export function offset(seed, i, total, sectors, phase, variation) {
  const outer = i > sectors;
  const n = outer ? total - sectors - 1 : Math.min(sectors, total - 1);
  const rank = outer ? i - sectors - 1 : i - 1;
  const step = (2 * Math.PI) / Math.max(n, 1);
  return phase + step * (rank + (outer ? 0.5 : 0.0) + 0.105 * variation * rng.signed(seed, 107 + i));
}
// An emerging leader first tracks its parent, reaches towards the light,
// then turns up. A branch and every child sample this same centre line.
export function leader(seed, i, start, end, side, amount, t) {
  const bend = Math.sin(Math.PI * t);
  const drift = rng.signed(seed, 311 + i);
  return add(add(start, mul(sub(end, start), t)), mul(side, amount * bend * (0.59 * drift + 0.41 * Math.sin(4.7 * t))));
}
