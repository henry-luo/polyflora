// Port of flora/surfaces.ls (level 0). One four-panel atlas per
// specimen; vertex colours carry the pigment, the atlas the tissue relief.
// Reduced levels and spine relief panels come with the Plant detail port.
import * as nature from '../plant/nature_surface.js';
import * as detail from './exotic_detail.js';
import * as petals from './petal_surface.js';
import * as levels from './levels.js';
import * as g from './geometry.js';
import { min, truthy, raise, error } from '../lambda/core.js';

const ROUGH = [0.61, 0.71, 0.52, 0.76], TRANSMISSION = [0.2, 0.26, 0.048, 0.08];
const tile = (kind) => (kind.startsWith('leaf') || kind.startsWith('basal') || kind.startsWith('sepal') ? 0
  : kind.startsWith('flower') || kind.startsWith('bud') || kind.includes('bract') ? 1
  : kind.startsWith('fruit') || kind.includes('succulent') || kind.includes('spine') ? 2 : 3);
const clamp = (x) => Math.max(0.0, Math.min(1.0, x));
// Uint8ClampedArray breaks half-way ties to the even byte.
function byte(x) {
  const a = Math.min(255.0, Math.max(0.0, x)), b = Math.floor(a);
  return a - b === 0.5 ? b + (b % 2) : a - b > 0.5 ? b + 1 : b;
}
function sample(x, y, size, seed, canopy = null, style = null, dry = false) {
  const half = Math.trunc(size / 2);
  const panel = Math.trunc(x / half) + 2 * Math.trunc(y / half);
  const u = clamp(((x % half + 0.5) / half - 0.03125) / 0.9375);
  const v = clamp(((y % half + 0.5) / half - 0.03125) / 0.9375);
  const d = Math.abs(2 * u - 1);
  const noise = g.random(x + size * y + seed);
  if (panel === 2 && dry) return petals.parched(style, u, v, noise, seed);
  if (panel === 1 && style != null) return petals.sample(style, u, v, noise, seed);
  const mid = Math.exp(-d * d * 500);
  const leaf = Math.abs(Math.sin(26 * v - 6.5 * d - 2 * d * d + 0.16 * Math.sin(23 * v)));
  const fan = Math.abs(Math.sin((24 - 7 * v) * d + 0.38 * Math.sin(d * 7 + 6 * v)));
  const vein = panel === 0 ? 0.78 * mid + 0.59 * (1 - leaf) ** 4 * (1 - d)
    : panel === 1 ? (1 - fan) ** 4 * (0.93 - 0.35 * v) + 0.16 * mid
    : panel === 2 ? 0.21 * Math.sin(68 * u + Math.sin(8 * v)) + 0.32 * noise
    : 0.24 * Math.sin(42 * u + Math.sin(4 * v)) + 0.4 * noise;
  const a = panel === 0 ? 0.902 + 0.088 * vein : 0.99 - 0.112 * vein;
  const base = a - 0.039 * (1 - noise);
  const rough = ROUGH[panel];
  const zebra = canopy === 'aechmea-chantinii';
  const silver = zebra || canopy === 'aechmea-fasciata';
  const wax = silver ? (0.5 + 0.5 * Math.cos(v * (zebra ? 55 : 79) + 0.67 * Math.sin(10 * u + 15 * v) + 0.49 * Math.sin(27 * v))) ** 2 : 0.0;
  if (panel === 0 && canopy != null) {
    // The transverse scales are finer than a mobile blade's row spacing.
    const rib = 0.14 * Math.cos(98 * u + Math.sin(4 * v)) + 0.64 * mid + 0.25 * vein;
    const tone = min(1.0, (zebra ? 0.46 : silver ? 0.68 : 0.917) + 0.068 * rib + 0.047 * noise + 0.56 * wax);
    return { r: tone, g: tone, b: tone, h: 0.41 + 0.21 * rib + 0.13 * noise + 0.11 * wax, ao: 0.94 + 0.06 * noise,
      rough: 0.42 + 0.29 * wax + 0.13 * noise, alpha: 1.0 };
  }
  return { r: base, g: base, b: base, h: 0.4 + 0.26 * vein + 0.055 * noise, ao: 0.98 + 0.02 * noise, rough: rough + 0.065 * (noise - 0.5), alpha: 1.0 };
}
// RGBA bytes, row 0 first (row 0 is v = 0, the bottom of the image).
export function atlas(n, seed, canopy = null, style = null) {
  if (![64, 128, 256, 512].includes(n)) raise(error('Atlas size must be 64, 128, 256 or 512'));
  const fresh = petals.base(style);
  const albedo = new Uint8Array(n * n * 4), orm = new Uint8Array(n * n * 4), normal = new Uint8Array(n * n * 4);
  const h = new Float64Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const q = sample(x, y, n, seed, canopy, fresh, fresh !== style), k = y * n + x, o = 4 * k;
    h[k] = Math.fround(q.h);
    albedo[o] = byte(255 * q.r); albedo[o + 1] = byte(255 * q.g); albedo[o + 2] = byte(255 * q.b); albedo[o + 3] = 255;
    orm[o] = byte(255 * q.ao); orm[o + 1] = byte(255 * q.rough); orm[o + 2] = 0; orm[o + 3] = byte(255 * q.alpha);
  }
  // The adjacent projected cards have a one-pixel gutter of zero height.
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const k = y * n + x, o = 4 * k;
    const l = x > 0 ? h[k - 1] : 0.0, r = x < n - 1 ? h[k + 1] : 0.0;
    const b = y > 0 ? h[k - n] : 0.0, t = y < n - 1 ? h[k + n] : 0.0;
    const dx = (l - r) * n * 0.018, dy = (b - t) * n * 0.018;
    const f = 127 / Math.sqrt(dx * dx + dy * dy + 1);
    normal[o] = byte(128 + dx * f); normal[o + 1] = byte(128 + dy * f); normal[o + 2] = byte(128 + f); normal[o + 3] = 255;
  }
  return { size: n, albedo, normal, orm };
}
// PolyWorld's leaf_budget thins the long epiphyte leaf strips at reduced
// levels only. PolyFlora builds level 0, so it is not ported.
const clamp01 = (x) => Math.max(0.0, Math.min(1.0, x));
function layer(part, lod, textures, succulent, id, style, selection) {
  const kind = part.kind;
  const dry = style != null && petals.dry(kind);
  const panel = dry ? 2 : succulent && !kind.startsWith('flower') ? 2 : tile(kind);
  const patches = part.mesh.patchGrids;
  let draw;
  if (patches != null) {
    if (lod !== 0) raise(error('Reduced Flora levels are not available yet'));
    const { spineMaps, ...rest } = part.mesh;
    draw = spineMaps == null ? part.mesh : rest;
  } else {
    const leaf = selection && kind.startsWith('leaf');
    // Retain the cross section of thin peduncles at grazing incidence.
    const slender = selection && ['orchid-radiata', 'orchid-antennatum', 'tulip-kaufmanniana', 'tulip-sprengeri'].includes(id);
    const rows = selection && id.startsWith('exotic-') ? detail.stem_and_leaves(id, kind, leaf)
      : slender && kind === 'stem' ? [{ y: 38, x: 10 }, { y: 35, x: 10 }]
      : !leaf ? null : slender ? [{ y: 40, x: 12 }, { y: 26, x: 8 }]
      : id.startsWith('chrysanthemum-') ? [{ y: 34, x: 10 }, { y: 30, x: 4 }]
      : id.startsWith('orchid-') ? (style == null ? [{ y: 30, x: 10 }, { y: 30, x: 8 }] : null)
      : [{ y: 22, x: 8 }, { y: 17, x: 6 }];
    // Three fruiting heads can carry 288 individual achenes. Retain every
    // seed and simplify the rings of each one on mobile.
    const source = rows != null ? { ...part.mesh, samples: rows }
      : selection && kind === 'fruit-disc' && lod === 2 ? { ...part.mesh, samples: [null, { y: 3, x: 3 }] } : part.mesh;
    draw = levels.mesh(source, lod, panel, kind, part.matrices.length);
  }
  // Rib highlights can exceed white on a pale bloom. Match GLB's normalized
  // vertex colour range before the live renderer sees it.
  const b = selection && (kind.startsWith('flower') || kind.startsWith('lip-')) ? { ...draw, colors: draw.colors.map(clamp01) } : draw;
  // Closed buds and green bracts must never carry the tepal spots.
  const plain = panel === 1 && petals.marked(petals.base(style)) && (!kind.startsWith('flower') || kind.includes('orchid-bud'));
  const use = textures && !plain && b.uvs != null && (part.mesh.patches != null || patches != null);
  return {
    ...part, mesh: b,
    material: { encoding: 'srgb', atlas: use, profile: panel, roughness: dry ? 0.91 : part.roughness ?? ROUGH[panel], transmission: dry ? 0.096 : TRANSMISSION[panel] },
  };
}
// A cultivar tint touches only the decorative tissue after fitting. The
// original luminance and weathering remain visible. No geometry RNG here.
function cultivar(part, tint) {
  const b = part.mesh;
  const use = part.kind.startsWith('flower') || part.kind.startsWith('bud') || part.kind.includes('bract') ||
    ['fruit', 'throat', 'young', 'mature'].includes(part.kind);
  if (tint == null || !use) return part;
  const weight = part.kind.includes('-withered') ? 0.32 : part.kind.includes('-fading') ? 0.61 : 0.83;
  const amount = part.material.encoding === 'linear' ? tint.map((v) => v ** 2.2) : tint;
  const c = b.colors, colors = [];
  for (let i = 0; i < Math.trunc(c.length / 3); i++) {
    const rgb = [c[3 * i], c[3 * i + 1], c[3 * i + 2]], value = Math.max(...rgb);
    if (rgb[1] > 1.3 * Math.max(rgb[0], rgb[2])) colors.push(...rgb);
    else for (let k = 0; k < 3; k++) colors.push((1 - weight) * rgb[k] + weight * amount[k] * value);
  }
  return { ...part, mesh: { ...b, colors } };
}
export const recolor = (model, tint) => ({ ...model, groups: model.groups.map((part) => cultivar(part, tint)) });
export function surfacePart(part, model, req, style = petals.style(model)) {
  // A coarse chord through a curved lip can force a whole spray back to L0
  // during contact repair. Retain the fitted L1 corolla grid on those profiles.
  const lod = req.level ?? 0;
  return cultivar(part.material != null ? part
    : layer(part, part.kind === 'stem' && ['winterberry', 'pussy-willow'].includes(model.settings.id) ? 0
      : lod === 2 && model.preserveLip === true && part.kind.startsWith('flower') ? 1 : lod, req.textures !== false, model.succulent,
      model.settings.id, style, model.petalStyle != null), req.plant?.tint);
}
export function finish(model, req, atlas_cache = null) {
  const lod = req.level ?? 0;
  if (![0, 1, 2].includes(lod)) raise(error('Invalid Flora mesh level'));
  const tint = req.plant?.tint ?? null;
  if (tint != null && (!Array.isArray(tint) || tint.length !== 3 || Math.min(...tint) < 0 || Math.max(...tint) > 1)) {
    raise(error('Expected a three-channel tint between 0 and 1'));
  }
  const style = petals.style(model);
  const layers = model.groups.map((part) => surfacePart(part, model, req, style));
  const mapped = layers.some((part) => part.material.atlas === true);
  // Keep the striped Aechmea maps at full resolution. The other distance
  // meshes can use smaller tissue maps unless a recipe specifies the size.
  const compact = truthy(model.epiphyte) && lod > 0 && req.resolution == null &&
    !['aechmea-chantinii', 'aechmea-fasciata'].includes(model.settings.id);
  return {
    ...model, groups: layers, level: lod, triangles: levels.triangles(layers),
    atlas: mapped && !compact && atlas_cache != null ? atlas_cache
      : mapped && truthy(model.fungus) ? nature.fungus(req.resolution ?? 256, model.settings.seed,
        model.settings.id === 'morchella-esculenta', model.groups[0].roughness < 0.5)
      : mapped ? atlas(compact ? 64 : req.resolution ?? 128, model.settings.variationSeed ?? 1, truthy(model.epiphyte) ? model.settings.id : null, style) : null,
  };
}
