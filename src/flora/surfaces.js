// Port of home_flora/surfaces.ls (level 0). One four-panel atlas per
// specimen; vertex colours carry the pigment, the atlas the tissue relief.
// Reduced levels and spine relief panels come with the Plant2 detail port.
import * as levels from './levels.js';
import * as g from './geometry.js';
import { raise, error } from '../lambda/core.js';

const ROUGH = [0.61, 0.71, 0.52, 0.76], TRANSMISSION = [0.2, 0.26, 0.048, 0.08];
const tile = (kind) => (kind.startsWith('leaf') || kind.startsWith('basal') || kind.startsWith('sepal') ? 0
  : kind.startsWith('flower') || kind.startsWith('bud') || kind.includes('bract') ? 1
  : kind.includes('succulent') || kind.includes('spine') ? 2 : 3);
const clamp = (x) => Math.max(0.0, Math.min(1.0, x));
// Uint8ClampedArray breaks half-way ties to the even byte.
function byte(x) {
  const a = Math.min(255.0, Math.max(0.0, x)), b = Math.floor(a);
  return a - b === 0.5 ? b + (b % 2) : a - b > 0.5 ? b + 1 : b;
}
function sample(x, y, size, seed) {
  const half = Math.trunc(size / 2);
  const panel = Math.trunc(x / half) + 2 * Math.trunc(y / half);
  const u = clamp(((x % half + 0.5) / half - 0.03125) / 0.9375);
  const v = clamp(((y % half + 0.5) / half - 0.03125) / 0.9375);
  const d = Math.abs(2 * u - 1);
  const noise = g.random(x + size * y + seed);
  const mid = Math.exp(-d * d * 500);
  const leaf = Math.abs(Math.sin(26 * v - 6.5 * d - 2 * d * d + 0.16 * Math.sin(23 * v)));
  const fan = Math.abs(Math.sin((24 - 7 * v) * d + 0.38 * Math.sin(d * 7 + 6 * v)));
  const vein = panel === 0 ? 0.78 * mid + 0.59 * (1 - leaf) ** 4 * (1 - d)
    : panel === 1 ? (1 - fan) ** 4 * (0.93 - 0.35 * v) + 0.16 * mid
    : panel === 2 ? 0.21 * Math.sin(68 * u + Math.sin(8 * v)) + 0.32 * noise
    : 0.24 * Math.sin(42 * u + Math.sin(4 * v)) + 0.4 * noise;
  const a = panel === 0 ? 0.902 + 0.088 * vein : 0.99 - 0.112 * vein;
  const base = a - 0.039 * (1 - noise);
  return { r: base, g: base, b: base, h: 0.4 + 0.26 * vein + 0.055 * noise, ao: 0.98 + 0.02 * noise, rough: ROUGH[panel] + 0.065 * (noise - 0.5), alpha: 1.0 };
}
// RGBA bytes, row 0 first (row 0 is v = 0, the bottom of the image).
export function atlas(n, seed) {
  if (![64, 128, 256, 512].includes(n)) raise(error('Atlas size must be 64, 128, 256 or 512'));
  const albedo = new Uint8Array(n * n * 4), orm = new Uint8Array(n * n * 4), normal = new Uint8Array(n * n * 4);
  const h = new Float64Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const q = sample(x, y, n, seed), k = y * n + x, o = 4 * k;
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
function layer(part, lod, textures, succulent) {
  const kind = part.kind;
  const panel = succulent && !kind.startsWith('flower') ? 2 : tile(kind);
  const patches = part.mesh.patchGrids;
  let b;
  if (patches != null) {
    if (lod !== 0) raise(error('Reduced Flora levels are not available yet'));
    const { spineMaps, ...rest } = part.mesh;
    b = spineMaps == null ? part.mesh : rest;
  } else b = levels.mesh(part.mesh, lod, panel, kind, part.matrices.length);
  const use = textures && b.uvs != null && (part.mesh.patches != null || patches != null);
  return {
    ...part, mesh: b,
    material: { encoding: 'srgb', atlas: use, profile: panel, roughness: part.roughness ?? ROUGH[panel], transmission: TRANSMISSION[panel] },
  };
}
// A cultivar tint touches only the decorative tissue after fitting. The
// original luminance and weathering remain visible. No geometry RNG here.
function cultivar(part, tint) {
  const b = part.mesh;
  const use = part.kind.startsWith('flower') || part.kind.startsWith('bud') || part.kind.includes('bract') ||
    ['fruit', 'throat', 'young', 'mature'].includes(part.kind);
  if (tint == null || !use) return part;
  const amount = part.material.encoding === 'linear' ? tint.map((v) => v ** 2.2) : tint;
  const c = b.colors, colors = [];
  for (let i = 0; i < Math.trunc(c.length / 3); i++) {
    const rgb = [c[3 * i], c[3 * i + 1], c[3 * i + 2]], value = Math.max(...rgb);
    if (rgb[1] > 1.3 * Math.max(rgb[0], rgb[2])) colors.push(...rgb);
    else for (let k = 0; k < 3; k++) colors.push(0.17 * rgb[k] + 0.83 * amount[k] * value);
  }
  return { ...part, mesh: { ...b, colors } };
}
export const recolor = (model, tint) => ({ ...model, groups: model.groups.map((part) => cultivar(part, tint)) });
export function finish(model, req, atlas_cache = null) {
  const lod = req.level ?? 0;
  if (![0, 1, 2].includes(lod)) raise(error('Invalid Flora mesh level'));
  const tint = req.plant?.tint ?? null;
  if (tint != null && (!Array.isArray(tint) || tint.length !== 3 || Math.min(...tint) < 0 || Math.max(...tint) > 1)) {
    raise(error('Expected a three-channel tint between 0 and 1'));
  }
  const layers = model.groups.map((part) => cultivar(part.material != null ? part
    : layer(part, part.kind === 'stem' && ['winterberry', 'pussy-willow'].includes(model.settings.id) ? 0 : lod, req.textures !== false, model.succulent), tint));
  const mapped = layers.some((part) => part.material.atlas === true);
  return {
    ...model, groups: layers, level: lod, triangles: levels.triangles(layers),
    atlas: mapped && atlas_cache != null ? atlas_cache : mapped ? atlas(req.resolution ?? 128, model.settings.variationSeed ?? 1) : null,
  };
}
