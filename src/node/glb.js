// Grow a recipe in Node and write it as binary glTF, with the meshes and
// materials the viewer exports (src/viewer/meshes.js). Models are in metres.
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { build } from '../viewer/build.js';
import { bake, mapTextures, specimenMeshes } from '../viewer/meshes.js';
import * as lanes from '../fit/lanes.js';
import { encodePNG } from './png.js';

// PolyFlora fits on at most four threads: the caller and three helpers.
export const MAX_THREADS = 4;

/** Start helper threads for the fitter. Results are identical on any count. */
export async function startThreads(threads = MAX_THREADS) {
  const n = Math.max(1, Math.min(MAX_THREADS, Math.floor(threads) || 1));
  return 1 + (n > 1 ? await lanes.startNode(n - 1) : 0);
}
export const stopThreads = () => lanes.stop();

/** Generate a recipe with the meshes of L0 and, for L1 or L2, that level. */
export function grow(recipe, { level = 0 } = {}) {
  return build(recipe, { levels: level === 1 || level === 2 ? [level] : [] }).data;
}

// GLTFExporter encodes textures through a canvas and reads blobs with
// FileReader. Node has neither, so supply the few calls it makes while an
// export runs. Map row 0 is the first PNG row, where glTF places v = 0.
class Pixels {
  constructor(data, width, height) { Object.assign(this, { data, width, height }); }
}
class Canvas {
  constructor(width = 1, height = 1) { this.resize(width, height); }
  resize(width, height) {
    this._width = width; this._height = height;
    this.pixels = new Uint8ClampedArray(4 * width * height);
    this.flipped = false;
  }
  get width() { return this._width; }
  set width(w) { this.resize(w, this._height); }
  get height() { return this._height; }
  set height(h) { this.resize(this._width, h); }
  getContext() {
    const canvas = this;
    return {
      translate() {},
      scale(x, y) { if (y < 0) canvas.flipped = !canvas.flipped; },
      putImageData(image, dx = 0, dy = 0) {
        if (dx || dy || image.width !== canvas.width || image.height !== canvas.height) throw new Error('Unsupported image copy');
        const row = 4 * image.width;
        for (let y = 0; y < image.height; y++) {
          const to = canvas.flipped ? image.height - 1 - y : y;
          canvas.pixels.set(image.data.subarray(y * row, (y + 1) * row), to * row);
        }
      },
      // The exporter redraws a texture's image (a DataTexture's pixels or
      // another canvas) at its own size, for instance to flip a normal map.
      drawImage(image, dx = 0, dy = 0, dw = image.width, dh = image.height) {
        if (dw !== image.width || dh !== image.height) throw new Error('Unsupported scaled image copy');
        this.putImageData(new Pixels(image.pixels ?? image.data, image.width, image.height), dx, dy);
      },
      getImageData() { return new Pixels(new Uint8ClampedArray(canvas.pixels), canvas.width, canvas.height); },
      fillRect() { throw new Error('Unsupported canvas call: fillRect'); },
    };
  }
  async convertToBlob({ type = 'image/png' } = {}) {
    if (type !== 'image/png') throw new Error(`Unsupported image type ${type}`);
    return new Blob([encodePNG(this.width, this.height, this.pixels)], { type });
  }
}
class Reader {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => { this.result = buffer; this.onloadend?.(); });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = `data:${blob.type || 'application/octet-stream'};base64,${Buffer.from(buffer).toString('base64')}`;
      this.onloadend?.();
    });
  }
}
const SHIMS = { OffscreenCanvas: Canvas, ImageData: Pixels, FileReader: Reader };
let users = 0, installed = [];
function install() {
  if (users++ === 0) installed = Object.keys(SHIMS).filter((k) => globalThis[k] === undefined);
  for (const k of installed) globalThis[k] = SHIMS[k];
}
function uninstall() {
  if (--users === 0) for (const k of installed) delete globalThis[k];
}

// The viewer's canvas textures sample linearly with mipmaps.
function dataMap(data, size, color) {
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.flipY = false;
  texture.needsUpdate = true;
  return texture;
}

/** Binary glTF of a grown model at L0–L2. `baked` merges every instance into one mesh per organ group. */
export async function toGLB(data, { level = 0, baked = false } = {}) {
  if (level > 0 && !data.levels?.[level]) throw new Error(`The model has no L${level} meshes`);
  const root = new THREE.Group();
  root.name = 'flora';
  root.scale.setScalar(data.metres ?? 0.001);
  const atlas = data.atlas ? mapTextures(data.atlas, dataMap) : null;
  const { meshes } = specimenMeshes(data, { texture: dataMap, atlas, level });
  root.add(...meshes);
  const source = baked ? bake(root) : root;
  install();
  try {
    return new Uint8Array(await new GLTFExporter().parseAsync(source, { binary: true }));
  } finally {
    uninstall();
    if (baked) source.traverse((o) => o.isMesh && o.geometry.dispose());
    root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  }
}
