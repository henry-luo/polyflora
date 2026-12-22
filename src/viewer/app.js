import { controls as diagramControls } from '../flora/floraison.js';
// PolyFlora page: pick a preset, edit its recipe, view and export it.
import { generator, shareLink, thumbnail } from './resources.js';
import { Stage } from './scene.js';
import * as catalog from '../flora/catalog.js';
import { profile } from '../botany/reproduction.js';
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

$('#tagline').textContent = presets.length.toLocaleString() + ' procedural models';
const narrow = matchMedia('(max-width: 900px)');
const fullSearch = $('#search').placeholder;
function searchHint() { $('#search').placeholder = narrow.matches ? 'Search name or 中文…' : fullSearch; }
narrow.addEventListener('change', searchHint);
searchHint();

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
const wikiRoot = $('#wiki-link').href;
const fullEditor = $('#open-full').href;
function writeHash() {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(state.overrides)) q.set(k, v);
  if (state.tint) q.set('tint', hex(state.tint).slice(1));
  if (recipe().standalone) q.set('standalone', '1');
  if (!state.textures) q.set('textures', '0');
  if (state.resolution !== 128) q.set('resolution', state.resolution);
  const rest = q.toString();
  history.replaceState(null, '', `#${state.id}${rest ? '&' + rest : ''}`);
  // In a frame (?embed), the link opens this plant in the full viewer.
  $('#open-full').href = fullEditor + location.hash;
  // The cones and nuts have no wiki pages of their own.
  $('#wiki-link').href = byId.get(state.id).collection === 'seed-organs' ? wikiRoot : wikiRoot + state.id + '.html';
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
  const q = new URLSearchParams(pairs.join('&'));
  state.standalone = q.get('standalone') === '1';
  state.textures = q.get('textures') !== '0';
  state.resolution = [64, 128, 256, 512].includes(+q.get('resolution')) ? +q.get('resolution') : 128;
  for (const key of ['standalone', 'textures', 'resolution']) q.delete(key);
  for (const [k, v] of q) {
    if (k === 'tint' && /^[0-9a-f]{6}$/i.test(v)) state.tint = unhex('#' + v);
    else if (entry.collection === 'floraison' && /^#[0-9a-f]{6}$/i.test(v)) state.overrides[k] = v;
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
// Keep thumbnail nodes alive while filtering or switching models. In wiki
// embeds the picker stays hidden and needs no images at all.
const rows = new Map();
if (!document.documentElement.classList.contains('embed')) {
  for (const p of presets) {
    const item = el('li', { tabIndex: 0, role: 'button', title: [p.title, p.zh, p.latin, ...p.groups].filter(Boolean).join(' · ') },
      el('img', { alt: '', loading: 'lazy', decoding: 'async', width: 54, height: 54, src: thumbnail(p.id) }),
      el('span', { className: 'title', textContent: p.title }),
      el('span', { className: 'latin', textContent: p.latin ?? '' }),
      el('span', { className: 'zh', textContent: p.zh ?? '', lang: 'zh' }));
    item.dataset.id = p.id;
    item.dataset.search = [p.id, p.title, p.latin, p.zh, p.family, ...p.groups].join(' ').toLowerCase();
    rows.set(p.id, item);
  }
  $('#presets').append(...rows.values());
}
function highlight() {
  const previous = $('#presets li.active');
  previous?.classList.remove('active');
  previous?.removeAttribute('aria-current');
  const selected = rows.get(state.id);
  selected?.classList.add('active');
  selected?.setAttribute('aria-current', 'true');
}
function renderList() {
  if (!rows.size) return;
  const words = $('#search').value.trim().toLowerCase().split(/\s+/), group = groupSelect.value;
  let count = 0;
  for (const p of presets) {
    const item = rows.get(p.id);
    const show = (!group || p.groups.includes(group)) && words.every(word => item.dataset.search.includes(word));
    item.hidden = !show;
    if (show) count++;
  }
  $('#count').textContent = `${count} shown`;
  highlight();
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
  if (id === state.id) {
    if (!pending && !exporting && $('#export-glb').disabled) generate({ frame: true });
    return;
  }
  state.id = id;
  state.overrides = {};
  state.settings = null;
  state.hostOnly = false;
  highlight();
  generate({ frame: true });
}

// ---- Recipe controls ----
const lifeStage = $('#life-stage');
function renderLifeStage(p) {
  // Read the generated settings, including those of a whole Plant host.
  // Cones and nuts have a continuous stage slider of their own.
  const settings = state.shown === p.id ? state.model.settings : null;
  lifeStage.hidden = settings?.bloomStage == null || p.collection === 'seed-organs' || p.collection === 'fungi';
  if (lifeStage.hidden) return;

  // Wildflowers make seed heads. Epiphytes, arid plants and staged
  // Plant hosts build their own fruit outside the shared fruit profiles.
  const fruit = profile(p.id) != null || p.collection === 'wildflowers' || p.collection === 'epiphytes' ||
    (p.collection === 'succulents' && p.units != null) || state.hostOnly;
  const tick = state.overrides.bloomStage ?? settings.bloomStage;
  // Keep intermediate ticks from shared links and imported recipes intact.
  const selected = tick < 100 ? 0 : tick > 200 ? 300 : tick > 100 && fruit ? 200 : 100;
  for (const button of lifeStage.querySelectorAll('button')) {
    const value = Number(button.dataset.stage);
    button.disabled = value === 200 && !fruit;
    button.title = button.disabled ? 'This preset has no fruit model' : '';
    button.setAttribute('aria-pressed', value === selected);
  }
}
lifeStage.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const value = Number(button.dataset.stage);
  if (value === (state.overrides.bloomStage ?? state.model.settings.bloomStage)) return;
  state.overrides.bloomStage = value;
  generate();
});

function renderControls() {
  const p = byId.get(state.id), s = state.settings ?? {};
  $('#preset-title').textContent = p.title;
  $('#preset-zh').textContent = p.zh ?? '';
  $('#preset-latin').textContent = p.latin ?? '';
  $('#preset-family').textContent = [p.family, ...p.groups.filter((g) => g !== p.family)].filter(Boolean).join(' · ');
  renderLifeStage(p);
  $('#hosted-note').hidden = p.owner !== 'plant';
  $('#standalone').checked = state.standalone;
  $('#textures').checked = state.textures;
  $('#resolution').value = state.resolution;
  const box = $('#controls');
  box.replaceChildren();
  // Stems, leaves, height and spread switch a Plant preset to its
  // standalone specimen (whole.request), as in PolyWorld.
  const fields = p.collection === 'floraison' ? diagramControls(p, s.inflorescence)
    : state.hostOnly ? p.controls.filter((r) => r[0] === 'seed') : p.controls;
  let previous;
  for (const [key, label, lo, hi, step, choices, group] of fields) {
    if (p.collection === 'floraison' && group !== previous) {
      box.append(el('strong', { textContent: group }));
      previous = group;
    }
    const known = state.overrides[key] ?? s[key] ?? lo;
    const value = typeof known === 'boolean' ? +known : known;
    const id = `c-${key}`;
    let input;
    if (choices === 'color') input = el('input', { id, type: 'color', value });
    else if (key === 'preparation' || Array.isArray(choices)) {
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
      state.overrides[key] = choices === 'color' ? input.value : +input.value;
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
function displayLevel(level) {
  const available = state.model?.levels.length === 3;
  if (!available) level = 0;
  if (level === 3 && state.head >= 0) {
    state.head = -1;
    stage.frame();
  }
  stage.setLevel(level);
  for (const button of document.querySelectorAll('#levels button')) {
    button.disabled = !available;
    button.setAttribute('aria-pressed', Number(button.dataset.level) === level);
  }
  $('#wireframe').disabled = level === 3;
  if (!state.model) return;
  const triangles = level === 3 ? 2 : stage.root.children.reduce((sum, mesh) => sum + mesh.geometry.index.count / 3 * mesh.count, 0);
  const groups = level === 3 ? 1 : state.model.groups.length;
  const instances = level === 3 ? 1 : stage.root.children.reduce((n, mesh) => n + mesh.count, 0);
  const count = (n, name) => `${n.toLocaleString()} ${name}${n === 1 ? '' : 's'}`;
  $('#stats').textContent = [`L${level}`, count(triangles, 'triangle'), count(groups, 'group'),
    count(instances, 'instance'), `${(state.model.ms / 1000).toFixed(1)} s`].join(' · ') +
    (state.model.threads > 1 ? ' on ' + state.model.threads + ' threads' : '');
  $('#focus').disabled = level === 3 || !state.model.heads?.length;
}
$('#levels').addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (button && !button.disabled) displayLevel(Number(button.dataset.level));
});
$('#lighting').addEventListener('change', (e) => stage.setLighting(e.target.value));
$('#backdrop').addEventListener('change', (e) => {
  stage.setBackdrop(e.target.value);
  $('#plain-color').hidden = e.target.value !== 'plain';
});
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

// ---- Share and download ----
let noticeTimer;
function notify(message) {
  const notice = $('#notice');
  notice.textContent = message;
  notice.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { notice.hidden = true; }, 2200);
}
$('#share').addEventListener('click', async () => {
  const link = shareLink();
  try {
    await navigator.clipboard.writeText(link);
    notify('Plant link copied');
  } catch {
    window.prompt('Copy this plant link', link);
  }
});
const more = $('#more'), downloads = $('#downloads');
function menu(open) {
  downloads.hidden = !open;
  more.setAttribute('aria-expanded', open);
}
more.addEventListener('click', () => menu(downloads.hidden));
document.addEventListener('click', e => {
  if (!downloads.hidden && !more.contains(e.target)) menu(false);
});
document.addEventListener('focusin', e => {
  if (!downloads.hidden && !downloads.contains(e.target) && e.target !== more) menu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !downloads.hidden) { menu(false); more.focus(); }
});
function download(blob, name) {
  const a = el('a', { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const baseName = () => `${state.id}-${state.settings?.seed ?? 'flora'}`;
let exporting = false;
function enableDownloads(ready) {
  // During generation the canvas may still contain the previous specimen.
  $('#export-glb').disabled = $('#export-baked').disabled = exporting || !ready;
  $('#screenshot').disabled = !ready;
}
async function exportGLB(bake) {
  const name = `${baseName()}${stage.level ? '-L' + stage.level : ''}${bake ? '-baked' : ''}.glb`;
  exporting = true;
  enableDownloads(true);
  status('Exporting GLB…');
  try {
    download(await stage.exportGLB({ bake }), name);
    status('');
  } catch (e) {
    status(`Export failed: ${e.message}`, true);
  } finally {
    exporting = false;
    enableDownloads(!pending && state.shown === state.id && !!state.model?.groups.length);
  }
}
$('#export-glb').addEventListener('click', () => exportGLB(false));
$('#export-baked').addEventListener('click', () => exportGLB(true));
$('#export-recipe').addEventListener('click', () =>
  download(new Blob([JSON.stringify(recipe(), null, 1)], { type: 'application/json' }), `${baseName()}.flora.json`));
$('#screenshot').addEventListener('click', async () => download(await stage.screenshot(), `${baseName()}.png`));
$('#load').addEventListener('click', () => $('#import-recipe').click());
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
    state.overrides = Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v === 'number' || (entry.collection === 'floraison' && /^#[0-9a-f]{6}$/i.test(v))));
    state.tint = Array.isArray(tint) && tint.length === 3 ? tint : null;
    state.textures = req.textures !== false;
    state.standalone = req.standalone === true;
    state.resolution = [64, 128, 256, 512].includes(req.resolution) ? req.resolution : 128;
    if (typeof plant.section === 'boolean') state.overrides.section = +plant.section;
    renderList();
    generate({ frame: true });
    if (req.host || req.binding) status('Explicit Plant host settings were replaced by the preset\'s own host.', true);
  } catch (err) { status(`Could not load recipe: ${err.message}`, true); }
});

// ---- Generation in a worker; a newer request replaces a running one ----
let worker = null, pending = null, seq = 0;
// Allow a cold module download more time than a switch on a warm worker.
// A lost message, terminated worker or stalled fit must not leave the old
// specimen under a permanent spinner. Retry the same recipe once in isolation.
const START_MS = 30000, IDLE_MS = 8000, RETRY_MS = 60000;
function discard() {
  worker?.terminate();
  worker = null;
}
function send() {
  const job = pending;
  job.deadline = performance.now() + (job.retry ? RETRY_MS : worker ? IDLE_MS : START_MS);
  try {
    const current = worker ??= generator(job.retry);
    current.onmessage = ({ data }) => {
      if (worker !== current || job !== pending || data.id !== job.id) return;
      if (data.progress) job.deadline = performance.now() + (job.retry ? RETRY_MS : IDLE_MS);
      else receive(data);
    };
    current.onerror = current.onmessageerror = (event) => {
      if (worker !== current) return;
      if (job === pending) recover(event.message || 'Worker communication failed');
      else discard();
    };
    current.postMessage({ id: job.id, recipe: job.recipe, reportProgress: true });
  } catch (error) {
    recover(error.message);
  }
}
function recover(reason) {
  discard();
  if (pending.retry) {
    receive({ ok: false, error: reason + '. Select the plant again to retry.' });
    return;
  }
  pending.retry = true;
  send();
}
function generate({ frame = false } = {}) {
  writeHash();
  renderControls();
  if (pending) { clearInterval(pending.timer); discard(); }
  enableDownloads(false);
  $('#focus').disabled = true;
  for (const button of document.querySelectorAll('#levels button')) button.disabled = true;
  if (frame) state.head = -1;
  state.frameNext = state.frameNext || frame;
  const started = performance.now(), title = byId.get(state.id).title;
  const job = pending = { id: ++seq, recipe: recipe(), retry: false, deadline: Infinity };
  const tick = () => {
    if (pending !== job) return;
    const now = performance.now();
    overlay(`${job.retry ? 'Retrying' : 'Growing'} ${title}… ${((now - started) / 1000).toFixed(1)} s`);
    if (now >= job.deadline) recover('Worker stopped responding');
  };
  job.timer = setInterval(tick, 100);
  tick();
  send();
}
function receive(data) {
  clearInterval(pending.timer);
  pending = null;
  overlay(null);
  if (!data.ok) { status(`Generation failed: ${data.error}`, true); return; }
  status('');
  state.model = data;
  // A crop, fern, grass or climbing-rose host carries Plant's own
  // settings. Its seed and any supported life stage come from Flora.
  state.hostOnly = data.generator === 'treegen';
  state.settings = state.hostOnly ? { seed: data.settings?.seed } : data.settings;
  const level = state.frameNext ? 0 : stage.level;
  state.shown = state.id;
  stage.show(data, { frame: state.frameNext });
  displayLevel(level);
  enableDownloads(data.groups.length > 0);
  state.frameNext = false;
  renderControls();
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
  const before = JSON.stringify(recipe());
  readHash();
  if (JSON.stringify(recipe()) !== before) {
    renderList();
    $('#presets li.active')?.scrollIntoView({ block: 'center' });
    generate({ frame: true });
  }
});
// Console access for scripting and debugging.
globalThis.polyflora = { stage, state, catalog, recipe, generate };
