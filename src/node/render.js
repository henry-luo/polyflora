// Render PNG images and L3 billboard GLBs with the editor itself, in a
// headless browser: the same worker grows the plant and the same stage,
// lights and backdrop draw it.
import { Browser, findBrowser } from './chrome.js';
import { serve } from './server.js';
import { asLinked, hashOf, sameRecipe } from './recipe.js';
import { MAX_THREADS } from './glb.js';

// Camera directions from the plant's centre. The editor opens at three-quarter.
export const VIEWS = {
  'three-quarter': [0.48, 0.42, 0.8], front: [0, 0.12, 1], side: [1, 0.12, 0], back: [0, 0.12, -1], top: [0, 1, 0.001],
};
export const MAX_SIZE = 8192;

// Runs in the page: wait for the editor to finish growing a new model.
function grown({ timeout }) {
  return new Promise((resolve, reject) => {
    const t0 = performance.now();
    (function poll() {
      const pf = window.polyflora, s = pf?.state;
      const warn = document.querySelector('#status.warn')?.textContent;
      if (warn) return reject(new Error(warn));
      if (s?.model && s.model !== window.previousModel && s.shown === s.id && document.querySelector('#overlay').hidden) {
        const m = s.model;
        return resolve({ recipe: pf.recipe(), settings: m.settings, triangles: m.triangles, ms: m.ms, threads: m.threads, levels: m.levels.length });
      }
      if (performance.now() - t0 > timeout) return reject(new Error(`Timed out after ${Math.round(timeout / 1000)} s growing ${location.hash.slice(1)}`));
      setTimeout(poll, 100);
    })();
  });
}

// Runs in the page: start growing the plant of a new link hash.
function relink(hash) {
  window.previousModel = window.polyflora.state.model;
  const status = document.querySelector('#status');
  status.textContent = '';
  status.classList.remove('warn');
  location.hash = hash;
}

// Runs in the page: draw the current model and return a PNG or GLB as base64.
async function capture(o) {
  const { stage } = window.polyflora;
  const { renderer, scene, camera } = stage;
  renderer.setAnimationLoop(null);
  renderer.setPixelRatio(1);
  renderer.setSize(o.width, o.height, false);
  camera.aspect = o.width / o.height;
  camera.updateProjectionMatrix();
  window.studioColor ??= scene.background.clone();
  scene.background = window.studioColor.clone();
  renderer.setClearAlpha(1);
  stage.setLighting(o.lighting);
  if (o.background === 'studio') {
    stage.setBackdrop('studio');
    stage.setGround(o.ground);
  } else if (o.background === 'transparent') {
    stage.setBackdrop('plain');
    stage.setGround(false);
    scene.background = null;
    renderer.setClearAlpha(0);
  } else {
    stage.setBackdrop('plain');
    stage.setGround(o.ground);
    stage.setBackground(o.background);
  }
  stage.setWireframe(false);
  stage.setLevel(o.level);
  if (stage.level !== o.level) throw new Error(`The model has no L${o.level}`);
  // Frame as the editor does, then turn the camera about the same centre.
  stage.frame();
  const target = stage.controls.target, distance = camera.position.distanceTo(target);
  const dir = camera.position.clone().set(...o.direction).normalize();
  camera.position.copy(target).addScaledVector(dir, distance);
  camera.lookAt(target);
  stage.sun.shadow.needsUpdate = true;
  if (stage.billboard) { stage.cardDirty = true; stage.updateBillboard(); }
  // The studio floor samples the sun's shadow map from the first pass.
  renderer.render(scene, camera);
  renderer.render(scene, camera);
  const triangles = o.level === 3 ? 2 : stage.root.children.reduce((n, mesh) => n + mesh.geometry.index.count / 3 * mesh.count, 0);
  if (o.format === 'png') return { triangles, base64: renderer.domElement.toDataURL('image/png').split(',')[1] };
  const bytes = new Uint8Array(await (await stage.exportGLB({ bake: o.baked })).arrayBuffer());
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { triangles, base64: btoa(text) };
}

export class Renderer {
  /**
   * Start the editor server and a headless browser. `browser` names its
   * executable; `threads` (1–4) is the fitter's thread count; `timeout` is
   * the longest time, in seconds, to grow one model.
   */
  static async open({ browser = null, threads = MAX_THREADS, timeout = 600 } = {}) {
    const executable = findBrowser(browser);
    const server = await serve({ port: 0 });
    try {
      return new Renderer(server, await Browser.launch({ executable }), { threads, timeout });
    } catch (error) {
      await server.close();
      throw error;
    }
  }
  constructor(server, browser, { threads, timeout }) {
    Object.assign(this, { server, browser, page: null, hash: null });
    this.threads = Math.max(1, Math.min(MAX_THREADS, Math.floor(threads) || 1));
    this.timeout = timeout * 1000;
  }
  /**
   * Grow `recipe` and draw it. `format` is 'png' or 'glb'; PNG options are
   * width, height, background ('studio', 'transparent' or '#rrggbb'),
   * lighting ('open' or 'forest'), view (a key of VIEWS) and ground.
   * Resolves to {bytes, settings, triangles (at this level), ms, threads}.
   */
  async render(recipe, { format = 'png', level = 0, baked = false, width = 1024, height = width, background = 'studio',
    lighting = 'open', view = 'three-quarter', ground = true } = {}) {
    if (!VIEWS[view]) throw new Error(`Unknown view "${view}". Views: ${Object.keys(VIEWS).join(', ')}`);
    for (const n of [width, height]) if (!(Number.isInteger(n) && n >= 16 && n <= MAX_SIZE)) throw new Error(`Image sizes run from 16 to ${MAX_SIZE} pixels`);
    const linked = asLinked(recipe), hash = hashOf(linked);
    let grownModel;
    if (!this.page) {
      this.page = await this.browser.page({ width, height });
      await this.page.goto(`http://127.0.0.1:${this.server.port}/?embed&lanes=${this.threads - 1}${hash}`, this.timeout);
      grownModel = await this.page.evaluate(grown, { timeout: this.timeout });
    } else {
      await this.page.resize(width, height);
      if (hash !== this.hash) {
        await this.page.evaluate(relink, hash);
        grownModel = await this.page.evaluate(grown, { timeout: this.timeout });
      } else {
        grownModel = this.last;
      }
    }
    this.hash = hash;
    this.last = grownModel;
    if (!sameRecipe(grownModel.recipe, linked)) {
      throw new Error(`The editor cannot show this recipe as given (it grew ${JSON.stringify(grownModel.recipe)}). Export it as an L0–L2 GLB instead.`);
    }
    const { base64, triangles } = await this.page.evaluate(capture, {
      format, level, baked, width, height, background, lighting, ground, direction: VIEWS[view],
    });
    const { settings, ms, threads } = grownModel;
    return { bytes: Buffer.from(base64, 'base64'), settings, triangles, ms, threads };
  }
  /** Errors the page reported, for diagnosis. */
  get errors() { return this.page?.errors ?? []; }
  async close() {
    await this.browser.close();
    await this.server.close();
  }
}
