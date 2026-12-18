// Port of home_flora/placement.ls. Stage A. Reserve space before supports
// and their children are generated.
import * as architecture from '../plant2/clonal_growth.js';

// A second ring of offsets grows into the gaps between the first six.
export const offset = (s, i) => architecture.offset(s.seed, i, s.stems, 6, s.seed * 0.61, s.asymmetry * 0.01);
export const reach = (requested, needed) => requested + Math.min(requested * 0.38, Math.max(0.0, needed - requested) * 0.84);

export function spacing(sp, s, i, f, r) {
  const blade = sp.blade * s.leafSize * 0.01;
  const needed = sp.habit === 'pair' ? 1.02 : ['sword', 'spear'].includes(sp.profile) ? 0.96 : 1.25;
  if (i === 0 || ['tree', 'bush', 'stone'].includes(sp.habit)) return r;
  return reach(r, blade * (needed + 0.46 * (f - 0.52)) * (i > 6 ? 1.56 : 1.0));
}
export function rank(sp, s, paired, t, angle, shoot, jitter) {
  const dense = ['rosette', 'tree', 'trunk'].includes(sp.habit);
  const paddle = sp.id === 'flapjack';
  const order = dense ? t ** 1.23 : paired ? t ** 1.35 : t * t;
  const gap = (sp.depth * s.leafSize * 0.01 * s.leaves) / s.height;
  const pressure = Math.min(1.0, gap);
  const noise = dense ? 0.049 : paddle ? 0.037 : 0.113;
  const tilt = dense ? (sp.profile === 'spear' ? 0.32 : sp.profile === 'disc' ? 0.0 : -0.035) : paired ? 0.28 : 0.42;
  const lift = paddle ? sp.lift + 0.28 * pressure : dense ? sp.lift + 0.084 * pressure : sp.lift;
  return tilt + lift * order + noise * jitter + (dense || paddle ? 0.036 : 0.105) * Math.cos(angle - shoot.a);
}
