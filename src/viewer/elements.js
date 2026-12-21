// three.js presentation of a scene element tree, the subset of Lambda's
// Scene3D that the garden landscapes use: groups, buffer geometry with
// instances, standard materials with shared textures, fog, hemisphere and
// directional lights, and a perspective camera. Elements are plain objects
// in the shape of Lambda's JSON ({$: tag, ...attributes, _: children}).
import * as THREE from 'three';

// Radiant's native lights keep Lambert's historical brightness: three.js's
// physical lights need π times the intensity for the same irradiance.
const UNIT = Math.PI;
const SIDE = { front: THREE.FrontSide, back: THREE.BackSide, double: THREE.DoubleSide };
const WRAP = { 10497: THREE.RepeatWrapping, 33071: THREE.ClampToEdgeWrapping, 33648: THREE.MirroredRepeatWrapping };
const FILTER = {
  9728: THREE.NearestFilter, 9729: THREE.LinearFilter, 9984: THREE.NearestMipmapNearestFilter,
  9985: THREE.LinearMipmapNearestFilter, 9986: THREE.NearestMipmapLinearFilter, 9987: THREE.LinearMipmapLinearFilter,
};
const kids = (e) => e._ ?? [];
const float32 = (a) => (a instanceof Float32Array ? a : new Float32Array(a));

// Radiant reads vertex colours as sRGB and decodes RGB to linear on upload;
// three.js takes the attribute as linear, so decode here.
function vertexColors(colors, size) {
  const out = new Float32Array(colors.length);
  for (let i = 0; i < colors.length; i++) {
    const c = colors[i];
    out[i] = i % size === 3 ? c : c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }
  return new THREE.BufferAttribute(out, size);
}

function pose(object, e) {
  if (e.position) object.position.fromArray(e.position);
  if (e.quaternion) object.quaternion.fromArray(e.quaternion);
  else if (e.rotation) object.rotation.fromArray(e.rotation);
  if (e.scale) object.scale.fromArray(e.scale);
}

export class Presentation {
  // `base` is prefixed to texture sources; `anisotropy` sharpens the ground
  // at grazing angles.
  constructor(tree, { base = '', anisotropy = 1 } = {}) {
    if (tree.$ !== 'scene') throw new Error('elements: expected a scene');
    this.base = base;
    this.anisotropy = anisotropy;
    this.sources = new Map();
    this.textures = new Map();
    this.loader = new THREE.TextureLoader();
    this.pending = [];
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(tree.background ?? '#000000');
    this.toneMapping = tree['tone-mapping'] === 'aces' ? THREE.ACESFilmicToneMapping
      : tree['tone-mapping'] === 'neutral' ? THREE.NeutralToneMapping : THREE.NoToneMapping;
    this.exposure = tree.exposure ?? 1.0;
    this.camera = null;
    // Resources first, so a mesh can name a texture that follows it.
    for (const c of kids(tree)) if (c.$ === 'resources') for (const t of kids(c)) this.sources.set(t.id, t);
    for (const c of kids(tree)) this.add(this.scene, c, tree);
    this.scene.updateMatrixWorld(true);
    this.ready = Promise.all(this.pending);
  }
  add(parent, e, tree) {
    if (e == null) return;
    switch (e.$) {
      case 'group': {
        const group = new THREE.Group();
        group.name = e.id ?? '';
        pose(group, e);
        parent.add(group);
        for (const c of kids(e)) this.add(group, c, tree);
        break;
      }
      case 'camera': {
        const camera = new THREE.PerspectiveCamera(e.fov ?? 50, (tree.width ?? 1) / (tree.height ?? 1), e.near ?? 0.1, e.far ?? 1000);
        camera.name = e.id ?? '';
        parent.add(camera);
        if (e.id === tree.camera || this.camera == null) this.camera = camera;
        break;
      }
      case 'fog':
        if (e.type === 'linear') this.scene.fog = new THREE.Fog(e.color, e.near, e.far);
        break;
      case 'light':
        this.light(e);
        break;
      case 'mesh':
        parent.add(this.mesh(e));
        break;
      case 'resources':
        break;
      default:
        console.warn(`elements: <${e.$}> is not presented`);
    }
  }
  light(e) {
    const intensity = (e.intensity ?? 1.0) * UNIT;
    if (e.type === 'hemisphere') {
      this.scene.add(new THREE.HemisphereLight(e.color, e['ground-color'] ?? '#000000', intensity));
      return;
    }
    if (e.type !== 'directional') { console.warn(`elements: ${e.type} light is not presented`); return; }
    const light = new THREE.DirectionalLight(e.color, intensity);
    light.position.fromArray(e.position ?? [0, 1, 0]);
    light.target.position.fromArray(e.target ?? [0, 0, 0]);
    if (e['cast-shadow']) {
      const extent = e['shadow-extent'] || 10;
      const size = e['shadow-map-size'] ?? 2048;
      const range = light.position.distanceTo(light.target.position);
      light.castShadow = true;
      light.shadow.mapSize.set(size, size);
      light.shadow.bias = e['shadow-bias'] ?? 0;
      light.shadow.normalBias = e['shadow-normal-bias'] ?? 0;
      Object.assign(light.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent, near: 0.01, far: range + 2 * extent });
      light.shadow.camera.updateProjectionMatrix();
    }
    this.scene.add(light, light.target);
  }
  texture(id, color) {
    if (id == null) return null;
    const key = `${id}:${color}`;
    if (this.textures.has(key)) return this.textures.get(key);
    const t = this.sources.get(id);
    if (t == null) { console.warn(`elements: no texture ${id}`); return null; }
    let done;
    this.pending.push(new Promise((resolve) => { done = resolve; }));
    const texture = this.loader.load(this.base + t.src, () => done(), undefined, () => {
      console.warn(`elements: could not load ${t.src}`);
      done();
    });
    texture.wrapS = WRAP[t['wrap-s']] ?? THREE.ClampToEdgeWrapping;
    texture.wrapT = WRAP[t['wrap-t']] ?? THREE.ClampToEdgeWrapping;
    texture.minFilter = FILTER[t['min-filter']] ?? THREE.LinearMipmapLinearFilter;
    texture.anisotropy = this.anisotropy;
    // Base colour decodes sRGB and data maps sample linearly, unless the
    // texture names its own colour space.
    const space = t['color-space'] ?? (color ? 'srgb' : 'linear');
    texture.colorSpace = space === 'srgb' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    this.textures.set(key, texture);
    return texture;
  }
  material(m, colored) {
    if (m.type !== 'standard') console.warn(`elements: ${m.type} material is presented as standard`);
    const material = new THREE.MeshStandardMaterial({
      color: m.color ?? '#ffffff', roughness: m.roughness ?? 1.0, metalness: m.metalness ?? 0.0,
      side: SIDE[m.side] ?? THREE.FrontSide, vertexColors: colored,
      opacity: m.opacity ?? 1.0, transparent: (m.opacity ?? 1.0) < 1.0 || m['alpha-mode'] === 'blend',
    });
    material.map = this.texture(m.texture, true);
    material.normalMap = this.texture(m['normal-texture'], false);
    // G holds roughness and B metalness, as in three.js and glTF.
    material.roughnessMap = material.metalnessMap = this.texture(m['metal-rough-texture'], false);
    if (m['alpha-mode'] === 'mask') material.alphaTest = m['alpha-cutoff'] ?? 0.5;
    return material;
  }
  mesh(e) {
    const g = kids(e).find((c) => c.$ === 'geometry');
    const m = kids(e).find((c) => c.$ === 'material');
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(float32(g.positions), 3));
    if (g.normals) geometry.setAttribute('normal', new THREE.BufferAttribute(float32(g.normals), 3));
    if (g.colors) geometry.setAttribute('color', vertexColors(g.colors, g.colors.length / (g.positions.length / 3)));
    if (g.uvs) geometry.setAttribute('uv', new THREE.BufferAttribute(float32(g.uvs), 2));
    if (g.indices) geometry.setIndex(new THREE.BufferAttribute(g.indices instanceof Uint32Array ? g.indices : new Uint32Array(g.indices), 1));
    if (!g.normals) geometry.computeVertexNormals();
    const material = this.material(m ?? { type: 'standard' }, Boolean(g.colors));
    let mesh;
    if (e.instances) {
      const flat = float32(Array.isArray(e.instances) && Array.isArray(e.instances[0]) ? e.instances.flat() : e.instances);
      const count = flat.length / 16;
      mesh = new THREE.InstancedMesh(geometry, material, count);
      mesh.instanceMatrix.array.set(flat);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    } else mesh = new THREE.Mesh(geometry, material);
    mesh.name = e.id ?? '';
    pose(mesh, e);
    // Meshes cast and receive shadows unless they say otherwise.
    mesh.castShadow = e['cast-shadow'] ?? true;
    mesh.receiveShadow = e['receive-shadow'] ?? true;
    return mesh;
  }
  dispose() {
    this.scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
      o.dispose?.();
    });
    for (const t of this.textures.values()) t.dispose();
  }
}
