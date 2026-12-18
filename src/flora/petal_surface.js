// Port of home_flora/petal_surface.ls: variations of the petal panel in
// the existing four-tile atlas. The longitudinal coordinate follows the
// blade rows from claw to tip.
import * as g from './geometry.js';
import * as mat from '../plant2/materials.js';

function pattern(model) {
  const id = model.settings.id;
  if (model.succulent || model.epiphyte || !model.groups.some((p) => p.kind.startsWith('flower') || dry(p.kind))) return null;
  if (model.rayHead) return 'ray';
  if (id === 'tiger-lily') return 'tiger';
  if (['lily', 'lily-raceme'].includes(id)) return 'oriental';
  if (['madonna-lily', 'daylily', 'hippeastrum', 'rain-lily', 'tulip', 'agapanthus', 'gladiolus', 'crocus', 'alstroemeria', 'iris', 'african-iris', 'snowdrop'].includes(id)) return 'rib';
  if (['peony', 'herbaceous-peony', 'rose', 'cabbage-rose', 'damask-rose', 'banks-rose', 'ranunculus', 'camellia', 'gardenia', 'lisianthus', 'poppy', 'iceland-poppy', 'blue-poppy'].includes(id)) return 'silk';
  if (['sunflower', 'chrysanthemum', 'daisy', 'gerbera', 'coneflower', 'zinnia', 'dahlia', 'china-aster', 'cape-daisy', 'black-eyed-susan', 'blanket-flower'].includes(id)) return 'ray';
  return 'fan';
}
// The preview cache keys on this name. Only build a second petal
// swatch when dry flowers actually share the plant with the fresh skin.
export const dry = (kind) => (kind.startsWith('flower') || kind.startsWith('bell')) &&
  (kind.includes('-withered') || kind.includes('-fading'));
export function style(model) {
  const fresh = pattern(model);
  return fresh != null && model.groups.some((q) => dry(q.kind)) ? 'dry-' + fresh : fresh;
}
export const base = (style) => (style != null && style.startsWith('dry-') ? style.slice(4) : style);
export const marked = (style) => ['tiger', 'oriental'].includes(style);

// Jitter ellipses inside cells. Keep them off the midrib and away from
// the margin. The tiger lily has larger, darker spots over a longer band.
function speckles(u, v, seed, tiger) {
  const d = Math.abs(u - 0.5);
  if (d < 0.032 || d > 0.43 || v < 0.23 || v > (tiger ? 0.77 : 0.61)) return 0.0;
  const x = u * 8, y = v * 13;
  const k = seed + Math.floor(x) * 13 + Math.floor(y);
  const dx = x - Math.floor(x) - 0.24 - 0.52 * g.random(k + 113);
  const dy = y - Math.floor(y) - 0.26 - 0.48 * g.random(k + 719);
  const width = tiger ? 0.31 : 0.23;
  const r = (dx * dx + 1.62 * dy * dy) / (width * width);
  return g.random(k) < (tiger ? 0.21 : 0.43) ? 0.0 : mat.clamp(1.32 - r);
}
export function sample(style, u, v, noise, seed) {
  const d = Math.abs(2 * u - 1);
  const silk = style === 'silk', ray = style === 'ray', fan = style === 'fan';
  const tiger = style === 'tiger';
  const rib = Math.exp(-320 * d * d);
  const phase = silk ? (14 - 4 * v) * d + 0.49 * Math.sin(7 * v + 4 * d)
    : ray ? d * 11 + 0.09 * Math.sin(5 * v)
    : fan ? (23 - 6 * v) * d + 0.34 * Math.sin(6 * d + 5 * v)
    : 18 * d + 0.31 * Math.sin(4 * v + 6 * d);
  const vein = Math.abs(Math.cos(phase)) ** 8;
  const thread = Math.cos(62 * u + 0.65 * Math.sin(9 * v + 14 * u));
  const relief = silk ? 0.25 * vein + 0.13 * thread : ray ? 0.62 * vein + 0.15 * thread
    : fan ? vein * (0.86 - 0.41 * v) + 0.14 * rib : 0.73 * (0.72 * rib + 0.47 * vein) + 0.09 * thread;
  // The renderer multiplies sRGB pigments and albedo in linear space.
  // Keep broad areas close to white and carry most of the veins in relief.
  const tone = 0.998 - 0.043 * relief - 0.009 * noise;
  const ink = marked(style) ? speckles(u, v, seed, tiger) : 0.0;
  return { r: tone - ink * (tiger ? 0.84 : 0.5), g: tone - 0.94 * ink, b: tone - 0.73 * ink,
    h: 0.44 + 0.17 * relief + 0.018 * noise + 0.036 * ink, ao: 0.995 + 0.005 * noise,
    rough: (silk ? 0.64 : 0.71) + 0.032 * (noise - 0.5), alpha: 1.0 };
}

// A dry film buckles into sharp longitudinal ridges. The brittle edge
// advances unevenly along veins and leaves islands of original pigment.
export function parched(style, u, v, noise, seed) {
  const fresh = sample(style, u, v, noise, seed);
  const wave = Math.sin(17 * v + 24 * u) + 0.49 * Math.sin(37 * u - 29 * v);
  const pleat = (1 - Math.abs(Math.sin(35 * u + 2 * v + 0.76 * wave))) ** 3;
  const ripple = Math.cos(43 * v + 6 * Math.sin(15 * u + v));
  const margin = mat.clamp(3 * (Math.max(v, Math.abs(2 * u - 1)) - 0.72) + 0.32 * wave + 0.28 * noise);
  const stain = mat.clamp(1.3 * wave + 1.8 * noise - 2.21);
  const tone = 1.0 - 0.083 * pleat - 0.16 * stain - 0.064 * margin - 0.042 * noise;
  return { r: fresh.r * tone, g: fresh.g * (tone - 0.104 * margin), b: fresh.b * (tone - 0.19 * margin),
    h: fresh.h + 0.21 * pleat + 0.057 * ripple + 0.08 * noise - 0.073 * stain,
    ao: 0.99 - 0.081 * pleat - 0.036 * stain, rough: 0.84 + 0.12 * noise, alpha: 1.0 };
}
