// three.js presentation of a Flora specimen, following PolyWorld's
// presentation.ls: one instanced mesh per organ group, vertex colours for
// pigment and a shared four-panel tissue atlas for relief and roughness.
// A Plant host's wood and foliage carry their own painted maps.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { lights, leafLight, studioBackdrop } from './studio.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export class Stage {
  constructor(canvas) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer = renderer;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe9ece6);
    this.scene = scene;
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.005, 200);
    this.camera.position.set(0.9, 0.7, 1.4);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.target.set(0, 0.25, 0);
    this.hemi = new THREE.HemisphereLight();
    scene.add(this.hemi);
    const sun = new THREE.DirectionalLight(0xfff5e4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.00025;
    sun.shadow.autoUpdate = false;
    sun.shadow.needsUpdate = true;
    this.sun = sun;
    scene.add(sun, sun.target);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshStandardMaterial({ color: 0xc9c3b6, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.ground = ground;
    this.studio = studioBackdrop(sun);
    scene.add(ground, this.studio);
    this.scatter = { value: 0 };
    this.setLighting('open');
    this.setBackdrop('studio');
    this.setGround(true);
    this.root = new THREE.Group();
    this.root.name = 'flora';
    this.atlas = null;
    scene.add(this.root);
    this.maps = [];
    this.model = null;
    this.level = 0;
    this.wireframe = false;
    this.autoRotate = false;
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = canvas.parentElement;
      renderer.setSize(w, h, false);
      const previous = this.frameScale();
      this.camera.aspect = Math.max(1, w) / Math.max(1, h);
      // Preserve orbit, pan and relative zoom when a panel or viewport changes size.
      if (this.model) {
        const target = this.controls.target;
        this.camera.position.sub(target).multiplyScalar(this.frameScale() / previous).add(target);
      }
      this.dirty = true;
      this.camera.updateProjectionMatrix();
    };
    new ResizeObserver(resize).observe(canvas.parentElement);
    resize();
    this.controls.addEventListener('change', () => { this.dirty = true; });
    renderer.setAnimationLoop(() => {
      this.controls.autoRotate = this.autoRotate;
      this.controls.update();
      if (!this.dirty) return;
      this.dirty = false;
      if (this.billboard) this.updateBillboard();
      renderer.render(scene, this.camera);
    });
  }
  // Replace the specimen. `data` is the worker's message.
  show(data, { frame = true } = {}) {
    this.clear();
    const metres = data.metres ?? 0.001;
    this.atlas = data.atlas ? mapTextures(data.atlas, this.renderer) : null;
    this.root.scale.setScalar(metres);
    const matrix = new THREE.Matrix4();
    for (const g of data.groups) {
      const mat = g.material ?? {};
      const mapped = Boolean(mat.atlas && g.uvs && this.atlas);
      const own = mat.maps != null && g.uvs ? mapTextures(mat.maps, this.renderer, g.kind === 'wood') : null;
      if (own) this.maps.push(own);
      const material = new THREE.MeshStandardMaterial({
        name: g.kind, vertexColors: true, side: THREE.DoubleSide, metalness: 0,
        roughness: mapped || own?.normal ? 1.0 : mat.roughness ?? 0.82, wireframe: this.wireframe,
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
        material.map = this.atlas.albedo;
        material.normalMap = this.atlas.normal;
        material.normalScale.set(0.58, 0.58);
        // ORM packs occlusion, roughness and a zero metal channel, so one
        // image serves all three maps (and glTF shares it on export).
        material.roughnessMap = this.atlas.orm;
        material.metalnessMap = this.atlas.orm;
        material.aoMap = this.atlas.orm;
      }
      const transmission = mat.transmission ?? (g.kind === 'foliage' ? 1 : 0);
      if (transmission > 0) leafLight(material, transmission, this.scatter);
      const count = g.matrices.length / 16;
      const mesh = new THREE.InstancedMesh(geometryOf(g), material, count);
      mesh.name = g.kind;
      for (let i = 0; i < count; i++) mesh.setMatrixAt(i, matrix.fromArray(g.matrices, 16 * i));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.root.add(mesh);
    }
    this.model = data;
    // Measure the fitted plant once. A box around every rotated leaf leaves
    // too much empty space, particularly for a spray of flowers.
    const center = this.box().getCenter(new THREE.Vector3()).divideScalar(metres);
    const point = new THREE.Vector3();
    let radiusSq = 0;
    for (const mesh of this.root.children) {
      const position = mesh.geometry.attributes.position;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        for (let j = 0; j < position.count; j++) {
          point.fromBufferAttribute(position, j).applyMatrix4(matrix);
          radiusSq = Math.max(radiusSq, point.distanceToSquared(center));
        }
      }
    }
    this.radius = Math.sqrt(radiusSq) * metres || 0.01;
    this.fitLights();
    if (frame) this.frame();
  }
  setLevel(level) {
    if (level === this.level) return;
    const meshes = level === 3 ? 0 : level;
    if (meshes !== (this.level === 3 ? 0 : this.level)) {
      this.root.children.forEach((mesh, i) => {
        mesh.geometry.dispose();
        mesh.geometry = geometryOf(this.model.levels[meshes][i]);
        mesh.computeBoundingSphere();
      });
      this.sun.shadow.needsUpdate = true;
    }
    this.dropBillboard();
    if (level === 3) this.createBillboard();
    this.level = level;
    this.dirty = true;
  }
  // A single reusable target supplies the two-triangle card. Keep the
  // capture on the GPU during orbit. Only GLB export needs CPU pixels.
  createBillboard() {
    const side = this.radius * 2.04;
    const half = side / 2;
    this.cardCamera = new THREE.OrthographicCamera(-half, half, half, -half, 0, 2 * side);
    this.cardTarget = new THREE.WebGLRenderTarget(512, 512, { colorSpace: THREE.SRGBColorSpace });
    const material = new THREE.MeshBasicMaterial({ map: this.cardTarget.texture, side: THREE.DoubleSide, alphaTest: 0.43 });
    const card = new THREE.Mesh(new THREE.PlaneGeometry(side, side), material);
    card.name = 'billboard';
    this.box().getCenter(card.position);
    this.scene.add(card);
    this.billboard = card;
    this.root.visible = false;
    this.cardDirty = true;
  }
  updateBillboard() {
    const { scene, renderer, root, studio, ground, billboard: card, cardCamera: camera } = this;
    // Panning and zooming change the projected quad, not its image.
    if (!this.cardDirty && 1 - Math.abs(camera.quaternion.dot(this.camera.quaternion)) < 1e-10) return;
    camera.quaternion.copy(this.camera.quaternion);
    camera.position.copy(card.position).addScaledVector(camera.getWorldDirection(new THREE.Vector3()), -camera.far / 2);
    card.quaternion.copy(camera.quaternion);
    const background = scene.background, alpha = renderer.getClearAlpha();
    const target = renderer.getRenderTarget(), floor = ground.visible, gradient = studio.visible;
    try {
      scene.background = null;
      card.visible = ground.visible = studio.visible = false;
      root.visible = true;
      for (const mesh of root.children) mesh.material.wireframe = false;
      renderer.setRenderTarget(this.cardTarget);
      renderer.setClearAlpha(0);
      renderer.render(scene, camera);
      this.cardDirty = false;
    } finally {
      renderer.setRenderTarget(target);
      renderer.setClearAlpha(alpha);
      scene.background = background;
      ground.visible = floor;
      studio.visible = gradient;
      root.visible = false;
      card.visible = true;
      for (const mesh of root.children) mesh.material.wireframe = this.wireframe;
    }
  }
  // Freeze the current angle for a static glTF. Export an independent
  // material so the next orbit cannot overwrite the image being encoded.
  exportCard() {
    this.updateBillboard();
    const { width, height } = this.cardTarget;
    const pixels = new Uint8Array(4 * width * height);
    this.renderer.readRenderTargetPixels(this.cardTarget, 0, 0, width, height, pixels);
    const snapshot = this.billboard.clone();
    snapshot.material = this.billboard.material.clone();
    snapshot.material.map = canvasMap(pixels, width, true);
    return snapshot;
  }
  dropBillboard() {
    const card = this.billboard;
    if (!card) return;
    this.scene.remove(card);
    card.geometry.dispose();
    this.cardTarget.dispose();
    this.cardTarget = this.cardCamera = null;
    card.material.dispose();
    this.billboard = null;
    this.root.visible = true;
  }
  clear() {
    this.dropBillboard();
    this.dirty = true;
    this.studio.material.uniforms.ground.value = false;
    this.sun.shadow.needsUpdate = true;
    this.level = 0;
    this.model = null;
    for (const mesh of [...this.root.children]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose?.();
      this.root.remove(mesh);
    }
    if (this.atlas) for (const t of Object.values(this.atlas)) t.dispose();
    this.atlas = null;
    for (const maps of this.maps) for (const t of Object.values(maps)) t.dispose();
    this.maps = [];
  }
  box() {
    const b = this.model?.bounds, s = this.root.scale.x;
    if (!b) return new THREE.Box3(new THREE.Vector3(-0.2, 0, -0.2), new THREE.Vector3(0.2, 0.4, 0.2));
    return new THREE.Box3(new THREE.Vector3(...b.min).multiplyScalar(s), new THREE.Vector3(...b.max).multiplyScalar(s));
  }
  fitLights() {
    const box = this.box(), size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
    const span = Math.max(size.x, size.y, size.z, 0.05);
    this.ground.scale.setScalar(Math.max(span * 1.6, 0.3));
    this.ground.position.y = Math.min(0, box.min.y) - 0.0005;
    const uniforms = this.studio.material.uniforms;
    uniforms.span.value = span;
    uniforms.ground.value = this.showGround && !!this.root.children.length;
    uniforms.floorY.value = this.ground.position.y;
    this.sun.position.set(-1.35, 2.5, 1.85).multiplyScalar(span);
    this.sun.shadow.normalBias = span * 0.0006;
    this.sun.shadow.needsUpdate = true;
    this.sun.target.position.copy(center);
    const cam = this.sun.shadow.camera, r = span * 1.45;
    cam.left = -r; cam.right = r; cam.top = r; cam.bottom = -r;
    cam.near = span * 0.2; cam.far = span * 5;
    cam.updateProjectionMatrix();
  }
  frameScale() {
    const half = Math.atan(Math.tan(this.camera.fov * Math.PI / 360) * Math.min(this.camera.aspect, 1));
    return 1.1 / Math.sin(half);
  }
  // Look slightly down into the flowers. Keep the same framing at every level.
  frame(head = null) {
    const s = this.root.scale.x;
    const target = head ? new THREE.Vector3(...head.pos).multiplyScalar(s) : this.box().getCenter(new THREE.Vector3());
    const radius = head ? Math.max((head.diameter ?? this.model.diameter ?? 60) * s * 0.8, 0.003) : this.radius ?? 1;
    const distance = radius * this.frameScale();
    this.dirty = true;
    const dir = new THREE.Vector3(0.48, 0.42, 0.8).normalize();
    this.controls.target.copy(target);
    this.camera.position.copy(target).addScaledVector(dir, distance);
    this.camera.lookAt(target);
    this.camera.near = distance / 200;
    this.camera.far = distance * 50;
    this.camera.updateProjectionMatrix();
  }
  setWireframe(on) {
    this.dirty = true;
    this.wireframe = on;
    for (const mesh of this.root.children) mesh.material.wireframe = on;
  }
  setLighting(mode) {
    this.dirty = true;
    const profile = lights[mode];
    this.hemi.color.setHex(profile.sky);
    this.hemi.groundColor.setHex(profile.ground);
    this.hemi.intensity = profile.fill;
    this.sun.intensity = profile.sun;
    this.scatter.value = profile.scatter;
    this.cardDirty = true;
  }
  setBackdrop(mode) {
    this.dirty = true;
    this.backdrop = mode;
    this.studio.visible = mode === 'studio';
    this.ground.visible = mode === 'plain' && this.showGround;
  }
  setGround(on) {
    this.dirty = true;
    this.showGround = on;
    this.ground.visible = on && this.backdrop === 'plain';
    this.studio.material.uniforms.ground.value = on && !!this.model?.groups.length;
  }
  setBackground(hex) { this.scene.background.set(hex); this.dirty = true; }
  screenshot() {
    return new Promise((resolve) => this.renderer.domElement.toBlob(resolve, 'image/png'));
  }
  // Binary glTF in metres. Instanced organs use EXT_mesh_gpu_instancing
  // unless `bake` merges every instance into one mesh per organ group.
  async exportGLB({ bake = false } = {}) {
    const card = this.billboard && this.exportCard();
    let source = card ?? this.root;
    const merge = bake && !card;
    if (merge) {
      source = new THREE.Group();
      source.name = this.root.name;
      source.scale.copy(this.root.scale);
      const m = new THREE.Matrix4();
      for (const mesh of this.root.children) {
        const parts = [];
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, m);
          parts.push(mesh.geometry.clone().applyMatrix4(m));
        }
        const merged = parts.length === 1 ? parts[0] : mergeGeometries(parts);
        parts.forEach((p) => p !== merged && p.dispose());
        const out = new THREE.Mesh(merged, mesh.material);
        out.name = mesh.name;
        source.add(out);
      }
    }
    try {
      const result = await new GLTFExporter().parseAsync(source, { binary: true });
      return new Blob([result], { type: 'model/gltf-binary' });
    } finally {
      if (merge) source.traverse((o) => o.isMesh && o.geometry.dispose());
      if (card) {
        card.material.map.dispose();
        card.material.dispose();
      }
    }
  }
}
function geometryOf(g) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(g.positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(g.normals, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(g.colors, 3));
  if (g.uvs) geometry.setAttribute('uv', new THREE.BufferAttribute(g.uvs, 2));
  geometry.setIndex(new THREE.BufferAttribute(g.indices, 1));
  return geometry;
}

// Canvas-backed so GLTFExporter can encode them. Map row 0 is v = 0;
// with flipY off it is also the first (top) row of the exported PNG,
// which is where glTF places v = 0.
function canvasMap(data, size, color) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const bytes = new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength);
  canvas.getContext('2d').putImageData(new ImageData(bytes, size, size), 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.flipY = false;
  return texture;
}

function mapTextures(maps, renderer, repeat = false) {
  const make = (key) => {
    const t = canvasMap(maps[key], maps.size, key === 'albedo');
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return t;
  };
  return Object.fromEntries(['albedo', 'normal', 'orm'].filter(k => maps[k]).map(k => [k, make(k)]));
}
