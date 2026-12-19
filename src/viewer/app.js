// PolyFlora page: pick a preset, edit its recipe, view and export it.
import { Stage } from './scene.js';
import * as catalog from '../flora/catalog.js';
import { FORMS } from '../flora/floristry.js';

const $ = (sel) => document.querySelector(sel);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  for (const c of children) node.append(c);
  return node;
};
const stage = new Stage($('#view'));
// Cones and nuts are detail specimens with a stage and, for some, a cutaway.
const organs = catalog.ORGANS.map((q) => ({ ...q, controls: [['bloomStage', 'Stage', 0, 300, 10],
  ...(q.section ? [['section', 'View', 0, 1, 1, [{ title: 'Whole' }, { title: 'Cutaway' }]]] : [])] }));
const presets = [...catalog.LIBRARY, ...organs].sort((a, b) => a.title.localeCompare(b.title));
const groups = [...new Set(presets.flatMap((p) => p.groups))].sort();
const byId = new Map(presets.map((p) => [p.id, p]));
const state = { id: 'rose', overrides: {}, tint: null, standalone: false, textures: true, resolution: 128, settings: null, model: null, head: -1 };

// ---- Recipe and permalink ----
function recipe() {
  const plant = { ...state.overrides, id: state.id };
  if (plant.section != null) plant.section = plant.section === 1;
  if (state.tint) plant.tint = state.tint;
  // Plant presets grow on their whole-plant host unless the recipe is standalone.
  const out = { version: 2, generator: 'flora', ...(state.standalone && byId.get(state.id)?.owner === 'plant' ? { standalone: true } : {}), plant };
  if (!state.textures) out.textures = false;
  if (state.resolution !== 128) out.resolution = state.resolution;
  return out;
}
const hex = (rgb) => '#' + rgb.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
const unhex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
function writeHash() {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(state.overrides)) q.set(k, v);
  if (state.tint) q.set('tint', hex(state.tint).slice(1));
  const rest = q.toString();
  history.replaceState(null, '', `#${state.id}${rest ? '&' + rest : ''}`);
  // In a frame (?embed), the link opens this plant in the full viewer.
  $('#open-full').href = `./${location.hash}`;
  // The header link opens this plant's page in the species wiki, or the
  // wiki index for a plant that has no page yet.
  wikiPage(state.id).then((url) => { $('#wiki-link').href = url; });
}
const wikiPages = new Map();
function wikiPage(id) {
  if (!wikiPages.has(id)) {
    const url = `doc/wiki/${id}.html`;
    wikiPages.set(id, fetch(url, { method: 'HEAD' }).then((r) => (r.ok ? url : 'doc/wiki/'), () => 'doc/wiki/'));
  }
  return wikiPages.get(id);
}
function readHash() {
  const raw = location.hash.slice(1);
  if (!raw) return;
  const [id, ...pairs] = raw.split('&');
  const entry = catalog.entry(decodeURIComponent(id));
  if (!entry) return;
  state.id = entry.id;
  state.overrides = {};
  state.tint = null;
  for (const [k, v] of new URLSearchParams(pairs.join('&'))) {
    if (k === 'tint' && /^[0-9a-f]{6}$/i.test(v)) state.tint = unhex('#' + v);
    else if (v !== '' && Number.isFinite(+v)) state.overrides[k] = +v;
  }
}

// ---- Preset picker ----
const groupSelect = $('#group');
groupSelect.append(el('option', { value: '', textContent: `All presets (${presets.length})` }));
for (const g of groups) {
  const n = presets.filter((p) => p.groups.includes(g)).length;
  groupSelect.append(el('option', { value: g, textContent: `${g} (${n})` }));
}
function renderList() {
  const text = $('#search').value.trim().toLowerCase(), group = groupSelect.value;
  const list = $('#presets');
  list.replaceChildren();
  let shown = 0;
  for (const p of presets) {
    if (group && !p.groups.includes(group)) continue;
    const hay = [p.id, p.title, p.latin, p.zh, p.family, ...p.groups].join(' ').toLowerCase();
    if (text && !hay.includes(text)) continue;
    shown++;
    const item = el('li', { className: p.id === state.id ? 'active' : '', tabIndex: 0, title: p.groups.join(' · ') },
      el('span', { className: 'title', textContent: p.title }),
      el('span', { className: 'zh', textContent: p.zh ?? '' }),
      el('span', { className: 'latin', textContent: p.latin ?? '' }));
    item.dataset.id = p.id;
    list.append(item);
  }
  $('#count').textContent = `${shown} shown`;
}
$('#presets').addEventListener('click', (e) => {
  const li = e.target.closest('li');
  if (li) select(li.dataset.id);
});
$('#presets').addEventListener('keydown', (e) => {
  const li = e.target.closest('li');
  if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(li.dataset.id); }
});
$('#search').addEventListener('input', renderList);
groupSelect.addEventListener('change', renderList);
function select(id) {
  if (id === state.id) return;
  state.id = id;
  state.overrides = {};
  state.settings = null;
  state.head = -1;
  renderList();
  generate({ frame: true });
}

// ---- Recipe controls ----
function renderControls() {
  const p = byId.get(state.id), s = state.settings ?? {};
  $('#preset-title').textContent = p.title;
  $('#preset-zh').textContent = p.zh ?? '';
  $('#preset-latin').textContent = p.latin ?? '';
  $('#preset-family').textContent = [p.family, ...p.groups.filter((g) => g !== p.family)].filter(Boolean).join(' · ');
  $('#hosted-note').hidden = p.owner !== 'plant';
  $('#standalone').checked = state.standalone;
  const box = $('#controls');
  box.replaceChildren();
  // Stems, leaves, height and spread switch a Plant preset to its
  // standalone specimen (whole.request), as in PolyWorld.
  for (const row of state.hostOnly ? p.controls.filter((r) => r[0] === 'seed') : p.controls) {
    const [key, label, lo, hi, step, choices] = row;
    const known = state.overrides[key] ?? s[key] ?? lo;
    const value = typeof known === 'boolean' ? +known : known;
    const id = `c-${key}`;
    let input;
    if (key === 'preparation' || Array.isArray(choices)) {
      input = el('select', { id });
      for (let v = lo; v <= hi; v += step) {
        const title = key === 'preparation' ? FORMS[v] : choices[v]?.title ?? String(v);
        input.append(el('option', { value: v, textContent: title, selected: v === value }));
      }
    } else {
      input = el('input', { id, type: 'range', min: lo, max: hi, step, value });
    }
    const out = el('output', { textContent: input.tagName === 'SELECT' ? '' : value });
    input.addEventListener('input', () => { out.textContent = input.tagName === 'SELECT' ? '' : input.value; });
    input.addEventListener('change', () => {
      state.overrides[key] = +input.value;
      generate();
    });
    const changed = state.overrides[key] != null;
    box.append(el('label', { className: changed ? 'changed' : '', htmlFor: id }, el('span', { textContent: label }), out), input);
  }
  $('#tint-on').checked = Boolean(state.tint);
  if (state.tint) $('#tint').value = hex(state.tint);
}
$('#reset').addEventListener('click', () => { state.overrides = {}; state.tint = null; generate(); });
$('#randomise').addEventListener('click', () => {
  const p = byId.get(state.id), r = () => 1 + Math.floor(Math.random() * 99999);
  for (const [key] of p.controls) if (key === 'seed' || key === 'variationSeed') state.overrides[key] = r();
  generate();
});
$('#tint-on').addEventListener('change', (e) => { state.tint = e.target.checked ? unhex($('#tint').value) : null; generate(); });
$('#tint').addEventListener('change', (e) => { if ($('#tint-on').checked) { state.tint = unhex(e.target.value); generate(); } });
$('#textures').addEventListener('change', (e) => { state.textures = e.target.checked; generate(); });
$('#standalone').addEventListener('change', (e) => { state.standalone = e.target.checked; generate({ frame: true }); });
$('#resolution').addEventListener('change', (e) => { state.resolution = +e.target.value; generate(); });

// ---- Display ----
$('#wireframe').addEventListener('change', (e) => stage.setWireframe(e.target.checked));
$('#ground').addEventListener('change', (e) => stage.setGround(e.target.checked));
$('#rotate').addEventListener('change', (e) => { stage.autoRotate = e.target.checked; });
$('#background').addEventListener('input', (e) => stage.setBackground(e.target.value));
$('#frame').addEventListener('click', () => { state.head = -1; stage.frame(); });
$('#focus').addEventListener('click', () => {
  const heads = state.model?.heads ?? [];
  if (!heads.length) return;
  state.head = (state.head + 1) % heads.length;
  stage.frame(heads[state.head]);
});

// ---- Export ----
function download(blob, name) {
  const a = el('a', { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const baseName = () => `${state.id}-${state.settings?.seed ?? 'flora'}`;
async function exportGLB(bake) {
  status(`Exporting ${bake ? 'baked' : 'instanced'} GLB…`);
  try { download(await stage.exportGLB({ bake }), `${baseName()}${bake ? '-baked' : ''}.glb`); status(''); } catch (e) { status(`Export failed: ${e.message}`, true); }
}
$('#export-glb').addEventListener('click', () => exportGLB(false));
$('#export-baked').addEventListener('click', () => exportGLB(true));
$('#export-recipe').addEventListener('click', () =>
  download(new Blob([JSON.stringify(recipe(), null, 1)], { type: 'application/json' }), `${baseName()}.flora.json`));
$('#screenshot').addEventListener('click', async () => download(await stage.screenshot(), `${baseName()}.png`));
$('#import-recipe').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const req = JSON.parse(await file.text());
    const plant = req.plant ?? {};
    const entry = catalog.entry(plant.id);
    if (req.generator !== 'flora' || !entry) throw new Error('Expected a Flora v2 recipe with a known plant id');
    const { id, tint, ...rest } = plant;
    state.id = entry.id;
    state.overrides = Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v === 'number'));
    state.tint = Array.isArray(tint) && tint.length === 3 ? tint : null;
    state.textures = req.textures !== false;
    state.standalone = req.standalone === true;
    state.resolution = [64, 128, 256, 512].includes(req.resolution) ? req.resolution : 128;
    $('#textures').checked = state.textures;
    $('#resolution').value = state.resolution;
    renderList();
    generate({ frame: true });
    if (req.host || req.binding) status('Explicit Plant host settings were replaced by the preset\'s own host.', true);
  } catch (err) { status(`Could not load recipe: ${err.message}`, true); }
});

// ---- Generation in a worker; a newer request replaces a running one ----
let worker = null, busy = false, seq = 0, timer = null;
function spawn() {
  // ?lanes=n sets the number of extra fitter threads (0 for one thread).
  const lanes = new URLSearchParams(location.search).get('lanes');
  worker = new Worker(new URL(`./worker.js${lanes === null ? '' : `?lanes=${encodeURIComponent(lanes)}`}`, import.meta.url), { type: 'module' });
  worker.onmessage = (e) => receive(e.data);
  worker.onerror = (e) => { busy = false; overlay(null); status(`Worker failed: ${e.message ?? 'see console'}`, true); };
}
function generate({ frame = false } = {}) {
  writeHash();
  renderControls();
  if (busy) { worker.terminate(); worker = null; }
  if (!worker) spawn();
  busy = true;
  const id = ++seq, started = performance.now(), title = byId.get(state.id).title;
  state.frameNext = state.frameNext || frame;
  worker.postMessage({ id, recipe: recipe() });
  clearInterval(timer);
  const tick = () => overlay(`Growing ${title}… ${((performance.now() - started) / 1000).toFixed(1)} s`);
  tick();
  timer = setInterval(tick, 100);
}
function receive(data) {
  if (data.id !== seq) return;
  busy = false;
  clearInterval(timer);
  overlay(null);
  if (!data.ok) { status(`Generation failed: ${data.error}`, true); return; }
  status('');
  state.model = data;
  // A crop, fern, grass or climbing-rose host carries Plant's own
  // settings. Only its seed comes from the Flora recipe.
  state.hostOnly = data.generator === 'treegen';
  state.settings = state.hostOnly ? { seed: data.settings?.seed } : data.settings;
  stage.show(data, { frame: state.frameNext });
  state.frameNext = false;
  renderControls();
  const instances = data.groups.reduce((n, g) => n + g.matrices.length / 16, 0);
  $('#stats').textContent = `${data.triangles.toLocaleString()} triangles · ${data.groups.length} groups · ${instances.toLocaleString()} instances · ${(data.ms / 1000).toFixed(1)} s${data.threads > 1 ? ` on ${data.threads} threads` : ''}`;
  $('#focus').disabled = !(data.heads?.length);
}
function overlay(text) {
  $('#overlay').hidden = !text;
  if (text) $('#overlay-text').textContent = text;
}
function status(text, warn = false) {
  const s = $('#status');
  s.textContent = text;
  s.classList.toggle('warn', warn);
}

readHash();
renderList();
$('#presets li.active')?.scrollIntoView({ block: 'center' });
generate({ frame: true });
addEventListener('hashchange', () => {
  const before = JSON.stringify([state.id, state.overrides, state.tint]);
  readHash();
  if (JSON.stringify([state.id, state.overrides, state.tint]) !== before) {
    renderList();
    $('#presets li.active')?.scrollIntoView({ block: 'center' });
    generate({ frame: true });
  }
});
// Console access for scripting and debugging.
globalThis.polyflora = { stage, state, catalog, recipe, generate };
