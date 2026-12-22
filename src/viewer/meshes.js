// three.js meshes for a generated specimen, shared by the viewer and the
// Node exporter. Nothing here needs a DOM or a renderer: the caller turns
// raw RGBA maps into textures.
import * as THREE from 'three';
import { leafLight } from './studio.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function geometryOf(g) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(g.positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(g.normals, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(g.colors, 3));
  if (g.uvs) geometry.setAttribute('uv', new THREE.BufferAttribute(g.uvs, 2));
  geometry.setIndex(new THREE.BufferAttribute(g.indices, 1));
  return geometry;
}

// `texture(data, size, color)` returns a texture whose map row 0 is v = 0.
// Repeating maps tile the bark of a Plant host.
export function mapTextures(maps, texture, { repeat = false, anisotropy = 1 } = {}) {
  const make = (key) => {
    const t = texture(maps[key], maps.size, key === 'albedo');
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = anisotropy;
    return t;
  };
  return Object.fromEntries(['albedo', 'normal', 'orm'].filter(k => maps[k]).map(k => [k, make(k)]));
}

// One instanced mesh per organ group of `data` (a build.js message), with
// the geometry of `level` (0–2). Returns the meshes and the textures they own.
export function specimenMeshes(data, { texture, atlas = null, level = 0, wireframe = false, scatter = { value: 0 }, anisotropy = 1 }) {
  const meshes = [], maps = [];
  const matrix = new THREE.Matrix4();
  const shapes = data.levels?.[level] ?? data.groups;
  data.groups.forEach((g, index) => {
    const mat = g.material ?? {};
    const mapped = Boolean(mat.atlas && g.uvs && atlas);
    const own = mat.maps != null && g.uvs ? mapTextures(mat.maps, texture, { repeat: g.kind === 'wood', anisotropy }) : null;
    if (own) maps.push(own);
    const material = new THREE.MeshStandardMaterial({
      name: g.kind, vertexColors: true, side: THREE.DoubleSide, metalness: 0,
      roughness: mapped || own?.normal ? 1.0 : mat.roughness ?? 0.82, wireframe,
    });
    if (own) {
      // As plant/scene.ls: sRGB albedo, linear normal and ORM maps, and
      // an alpha cutout on the leaf cards.
      if (own.albedo) material.map = own.albedo;
      if (own.normal) material.normalMap = own.normal;
      if (own.orm) material.roughnessMap = material.metalnessMap = material.aoMap = own.orm;
      if (mat.mask) material.alphaTest = mat.cutoff ?? 0.5;
    }
    if (mapped) {
      material.map = atlas.albedo;
      material.normalMap = atlas.normal;
      material.normalScale.set(0.58, 0.58);
      // ORM packs occlusion, roughness and a zero metal channel, so one
      // image serves all three maps (and glTF shares it on export).
      material.roughnessMap = atlas.orm;
      material.metalnessMap = atlas.orm;
      material.aoMap = atlas.orm;
    }
    const transmission = mat.transmission ?? (g.kind === 'foliage' ? 1 : 0);
    if (transmission > 0) leafLight(material, transmission, scatter);
    const count = g.matrices.length / 16;
    const mesh = new THREE.InstancedMesh(geometryOf(shapes[index]), material, count);
    mesh.name = g.kind;
    for (let i = 0; i < count; i++) mesh.setMatrixAt(i, matrix.fromArray(g.matrices, 16 * i));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    meshes.push(mesh);
  });
  return { meshes, maps };
}

// Merge every instance into one mesh per organ group, for tools that do
// not read EXT_mesh_gpu_instancing. The caller disposes the geometries.
export function bake(root) {
  const out = new THREE.Group();
  out.name = root.name;
  out.scale.copy(root.scale);
  const m = new THREE.Matrix4();
  for (const mesh of root.children) {
    const parts = [];
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m);
      parts.push(mesh.geometry.clone().applyMatrix4(m));
    }
    const merged = parts.length === 1 ? parts[0] : mergeGeometries(parts);
    parts.forEach((p) => p !== merged && p.dispose());
    const baked = new THREE.Mesh(merged, mesh.material);
    baked.name = mesh.name;
    out.add(baked);
  }
  return out;
}
