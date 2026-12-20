// Port of flora/petal_surface.ls: variations of the petal panel in
// the existing four-tile atlas. The longitudinal coordinate follows the
// blade rows from claw to tip.
import * as g from './geometry.js';
import * as mat from '../plant/materials.js';

function pattern(model) {
  const id = model.settings.id;
  if (model.succulent || model.epiphyte || !model.groups.some((p) => p.kind.startsWith('flower') || dry(p.kind))) return null;
  if (model.petalStyle != null) return model.petalStyle;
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
export const marked = (style) => ['tiger', 'oriental'].includes(style) || (style != null && style.startsWith('moth-'));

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
  if (style.startsWith('moth-')) return harlequin(style, u, v, noise, seed);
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

// Harlequin markings are independent of tessellation. Distort the rows of
// spots along the veins and keep a halo around the column.
function harlequin(style, u, v, noise, seed) {
  const x = 2 * u - 1;
  const t = 0.5 - 0.5 * Math.cos(Math.PI * v);
  const r = style === 'moth-spots' ? 7.3 : style === 'moth-splash' ? 12.8 : style === 'moth-blotch' ? 8.7 : 10.1;
  const a = r * u + 0.19 * Math.sin(9 * t + 3 * x);
  const b = (r + 1) * v + 0.29 * Math.cos(7 * x + 2 * t);
  const k = seed + Math.floor(a) * 31 + Math.floor(b);
  const dx = a - Math.floor(a) - 0.27 - 0.46 * g.random(k + 1);
  const dy = b - Math.floor(b) - 0.27 - 0.46 * g.random(k + 2);
  const disk = mat.clamp((0.06 + 0.14 * g.random(k + 5) - dx * dx - dy * dy) * 14);
  const lace = ['moth-honey', 'moth-lace'].includes(style);
  const freq = lace ? 40 : 27;
  const line = Math.cos((freq + 2 * Math.sin(4 * t)) * x + 0.5 * Math.sin(10 * t + 6 * x) + 0.27 * noise);
  const tip = mat.clamp(7 * (v - 0.18)) * mat.clamp(7 * (0.92 - v));
  const stripe = mat.clamp((line - 0.36 + 0.15 * Math.sin(54 * t)) * 2);
  const ink = style === 'moth-stripe' ? stripe * (0.85 + 0.14 * noise) * mat.clamp((t - 0.18) * 4)
    : lace ? mat.clamp(2.1 * (line - 0.52) + 0.33 * disk) * mat.clamp((t - 0.19) * 3) * (style === 'moth-honey' ? 0.47 : 0.63)
    : style === 'moth-splash' ? disk * tip * mat.clamp(2.6 - 4.1 * Math.abs(x)) * g.random(k) ** 2
    : style === 'moth-spots' ? mat.clamp(2.2 * disk) * mat.clamp(2.1 - 26 * (t - 0.64) ** 2 - 7 * (x + 0.14) ** 2)
    : style === 'moth-blotch' ? mat.clamp(disk * (1.3 + 0.76 * Math.cos(10 * x + 5 * t)) + 0.14 * Math.sin(18 * t + 9 * x)) * tip
    : style === 'moth-tiger' ? mat.clamp(stripe * (1.8 - 1.12 * t) + disk * 0.57 + 0.5 - 0.8 * t)
    : style === 'moth-ring' ? disk * mat.clamp(4.4 - 15 * Math.abs(t - 0.58))
    : g.random(k) < (style === 'moth-freckle' ? 0.56 : 0.27) ? 0.0 : disk * tip;
  const light = 1 - 0.019 * noise - 0.012 * line;
  return {
    r: light - ink * (style === 'moth-stripe' || lace ? 0.35 : 0.64), g: light - 0.91 * ink,
    b: light - ink * (style === 'moth-stripe' ? 0.48 : 0.73), h: 0.44 + 0.048 * line + 0.04 * noise,
    ao: 0.99, rough: 0.52 + 0.065 * noise, alpha: 1.0,
  };
}
