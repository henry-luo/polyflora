// The garden page: PolyWorld's three supplied landscapes, each planted in
// a worker and shown from its reference camera. #ribbon, #island and #walk
// name them; ?seed=n replants with another seed.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Presentation } from './elements.js';
import { field } from '../garden/scene.js';
import { STUDIES } from '../garden/landscapes.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#view');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 20);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: params.has('capture') });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

let shown = null, eye = null, controls = null, worker = null, timer = null, request = 0;
function size() {
  const { clientWidth: w, clientHeight: h } = canvas.parentElement;
  return [Math.max(1, w), Math.max(1, h)];
}
function resize() {
  const [w, h] = size();
  renderer.setSize(w, h, false);
  if (shown) {
    // As Garden: a portrait view keeps the reference's horizontal field.
    shown.camera.fov = field(eye, w, h);
    shown.camera.aspect = w / h;
    shown.camera.updateProjectionMatrix();
  }
}
new ResizeObserver(resize).observe(canvas.parentElement);
renderer.setAnimationLoop(() => {
  if (!shown) return;
  controls.update();
  renderer.render(shown.scene, shown.camera);
});

function overlay(text) {
  $('#overlay').hidden = !text;
  $('#overlay-text').textContent = text ?? '';
}
function legend(palette, crowns) {
  const list = $('#legend');
  list.replaceChildren(...palette.filter((sp) => sp.count > 0).map((sp) => {
    const li = document.createElement('li');
    const dot = document.createElement('i');
    dot.style.background = sp.swatch;
    li.append(dot, `${sp.title} `);
    const n = document.createElement('small');
    n.textContent = `× ${sp.count}`;
    li.append(n);
    return li;
  }));
  $('#crowns').textContent = `${crowns} crowns`;
}

function plant() {
  const index = Math.max(0, STUDIES.findIndex((s) => s.id === location.hash.slice(1)));
  const study = STUDIES[index];
  for (const a of document.querySelectorAll('#tabs a')) a.setAttribute('aria-current', a.hash === `#${study.id}` ? 'page' : 'false');
  document.title = `${study.name} · PolyFlora gardens`;
  $('#site').textContent = study.site;
  worker?.terminate();
  clearInterval(timer);
  const started = performance.now();
  const tick = () => overlay(`Planting ${study.name}… ${((performance.now() - started) / 1000).toFixed(1)} s`);
  tick();
  timer = setInterval(tick, 100);
  const id = ++request;
  worker = new Worker(new URL('./garden_worker.js', import.meta.url), { type: 'module' });
  worker.onerror = (e) => { clearInterval(timer); overlay(`Planting failed: ${e.message ?? 'see console'}`); };
  const [w, h] = size();
  worker.onmessage = async ({ data }) => {
    worker.terminate();
    worker = null;
    if (data.error) { clearInterval(timer); overlay(`Planting failed: ${data.error.split('\n')[0]}`); console.error(data.error); return; }
    const next = new Presentation(data.tree, { anisotropy });
    await next.ready;
    if (id !== request) { next.dispose(); return; }
    clearInterval(timer);
    // Leave the camera free of its orbit group, where the controls can turn it.
    const camera = next.camera;
    camera.getWorldPosition(camera.position);
    camera.getWorldQuaternion(camera.quaternion);
    camera.removeFromParent();
    shown?.dispose();
    controls?.dispose();
    shown = next;
    eye = data.eye;
    renderer.toneMapping = next.toneMapping;
    renderer.toneMappingExposure = next.exposure;
    controls = new OrbitControls(camera, canvas);
    controls.target.fromArray(eye.target);
    // Pan along the bed instead of pushing the orbit centre below the soil.
    // Within five metres of the focus, a 5° pitch clears the sloping turf.
    controls.cursor.copy(controls.target);
    Object.assign(controls, {
      enableDamping: true, minDistance: eye.lo, maxDistance: eye.hi,
      screenSpacePanning: false, maxTargetRadius: 5,
      maxPolarAngle: Math.min(eye.polar_max, THREE.MathUtils.degToRad(85)),
    });
    resize();
    legend(data.palette, data.crowns);
    overlay(null);
    document.documentElement.dataset.ready = study.id;
  };
  worker.postMessage({ study: 4 + index, seed, width: w, height: h });
}
// For tests and captures.
window.garden = { renderer, get shown() { return shown; }, get controls() { return controls; } };
window.addEventListener('hashchange', plant);
plant();
