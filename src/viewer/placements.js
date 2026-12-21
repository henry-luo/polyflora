// Stored pose indices for preset geometry. Engines differ in the last bits of
// sin/cos, so round only the preset checksum (0.000001 mm vs 0.0002 mm
// contact tolerance). Edits use the exact comparison below, never this key.
export function signature(data) {
  let a = 2166136261, b = 5381;
  for (let i = 0; i < data.length; i++) {
    const x = Math.round(data[i] * 1e6);
    a = Math.imul(a ^ x, 16777619);
    b = Math.imul(b, 33) ^ x;
  }
  return [data.length, a >>> 0, b >>> 0].join('-');
}

function same(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; ++i) if (a[i] !== b[i]) return false;
  return true;
}

// Retain only numeric fit inputs and picks, never the model or its graphics
// buffers. 1M doubles covers two dense flower queries and several leaf fits.
const LIMIT = 1024 * 1024;
export class PlacementCache {
  recent = [];
  size = 0;
  presets = null;

  lookup(data, solve) {
    if (data.length > LIMIT) return solve();
    const hit = this.recent.findIndex(e => same(e.data, data));
    if (hit >= 0) {
      const [entry] = this.recent.splice(hit, 1);
      this.recent.unshift(entry);
      return entry.result;
    }
    const preset = this.presets?.[signature(data)];
    const result = preset ?? solve();
    while (this.size + data.length > LIMIT || this.recent.length >= 8) this.size -= this.recent.pop().data.length;
    this.recent.unshift({ data: Float64Array.from(data), result });
    this.size += data.length;
    return result;
  }
}
