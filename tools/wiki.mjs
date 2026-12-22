// Builds the species wiki in doc/wiki: one page per preset and an index.
//
//   node tools/wiki.mjs           write doc/wiki/*.html and wiki.css
//   node tools/wiki.mjs --check   report presets without text or photo
//
// Each page joins three sources:
// - the preset catalog (names, family, model size);
// - doc/wiki/text/<id>.md: facts for the table as "key: value" lines, a
//   line "---", then the article. The article is light Markdown: a lead
//   paragraph, "## " headings, *italic*, **bold**, [text](url), and [[id]]
//   or [[id|words]] for a link to another species page;
// - doc/wiki/photos.json: the profile photo on Wikimedia Commons and its
//   credit, found by tools/wiki-photos.mjs.
import { readFileSync, writeFileSync, existsSync, readdirSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { catalog } from '../src/compose.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const WIKI = join(ROOT, 'doc/wiki');
const check = process.argv.includes('--check');

const presets = [...catalog.LIBRARY].sort((a, b) => a.title.localeCompare(b.title, 'en'));
const byId = new Map(presets.map((p) => [p.id, p]));
const photos = existsSync(join(WIKI, 'photos.json')) ? JSON.parse(readFileSync(join(WIKI, 'photos.json'), 'utf8')) : {};

// Facts shown in the table, in order, with their labels.
const FACTS = [
  ['order', 'Order'], ['native', 'Native range'], ['type', 'Plant type'], ['size', 'Size'],
  ['flowering', 'Flowering'], ['hardiness', 'Hardiness'], ['light', 'Light'],
  ['habitat', 'Habitat'], ['season', 'Fruiting'], ['edibility', 'Edibility'], ['also', 'Also called'],
];
// Fungi belong to their own kingdom, and two labels read differently.
const fungus = (p) => p.collection === 'fungi';
const FUNGUS_LABELS = { native: 'Distribution', type: 'Type' };
const COLLECTIONS = { garden: 'Garden', singapore: 'Singapore flowers', succulents: 'Succulents and cacti' };

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function readText(id) {
  const file = join(WIKI, 'text', `${id}.md`);
  if (!existsSync(file)) return null;
  const raw = readFileSync(file, 'utf8');
  const cut = raw.indexOf('\n---\n');
  if (cut < 0) throw new Error(`${id}.md: no "---" line after the facts`);
  const facts = {};
  for (const line of raw.slice(0, cut).split('\n')) {
    const m = /^([a-z]+):\s*(.*)$/.exec(line.trim());
    if (m) facts[m[1]] = m[2];
    else if (line.trim()) throw new Error(`${id}.md: bad fact line "${line}"`);
  }
  return { facts, body: raw.slice(cut + 5).trim() };
}

// Inline Markdown on escaped text.
function inline(s) {
  return esc(s)
    .replace(/\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g, (all, id, words) => {
      const p = byId.get(id);
      if (!p) throw new Error(`link to unknown preset ${id}`);
      return `<a href="${id}.html">${words ?? esc(p.title)}</a>`;
    })
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/\*([^*]+)\*/g, '<i>$1</i>');
}
function article(body) {
  const out = [];
  for (const block of body.split(/\n\s*\n/)) {
    const b = block.trim();
    if (!b) continue;
    // A heading is one line; text may follow it without a blank line.
    let rest = b;
    if (b.startsWith('## ')) {
      const nl = b.indexOf('\n');
      out.push(`<h2>${inline(nl < 0 ? b.slice(3) : b.slice(3, nl))}</h2>`);
      rest = nl < 0 ? '' : b.slice(nl + 1).trim();
    }
    if (rest) out.push(`<p>${inline(rest.replace(/\s*\n\s*/g, ' '))}</p>`);
  }
  return out.join('\n');
}
const plain = (s) => s.replace(/\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g, (a, id, words) => words ?? byId.get(id)?.title ?? id).replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*+/g, '');

// The binomial in italics; "hybrids", "Group" and cultivar names upright.
function latin(name) {
  return esc(name).split(' ').map((w, i) => (i < 2 && !/^(hybrids?|Group|cultivars?)$/.test(w) && !/^['‘"]/.test(w)) || w === '×' ? `<i>${w}</i>` : w).join(' ').replace(/<\/i> <i>/g, ' ');
}
const genus = (name) => name.replace(/^×\s*/, '').split(' ')[0];
const metres = (mm) => (mm >= 1000 ? `${(mm / 1000).toFixed(2).replace(/\.?0+$/, '')} m` : `${Math.round(mm / 10)} cm`);

// Same isolation snippet as index.html, so the embedded viewer can use
// several fitter threads on GitHub Pages.
const ISOLATE = `<script>
if (!window.crossOriginIsolated && window.isSecureContext && 'serviceWorker' in navigator && !sessionStorage.getItem('polyflora-isolate')) {
  navigator.serviceWorker.register('../../sw.js').then(() => {
    if (navigator.serviceWorker.controller) return;
    navigator.serviceWorker.addEventListener('controllerchange', () => { sessionStorage.setItem('polyflora-isolate', '1'); location.reload(); }, { once: true });
  }).catch(() => {});
}
</script>`;

function head(title, description, preset = '') {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" href="../../mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="../../topbar.css">
<link rel="stylesheet" href="wiki.css">
${ISOLATE}
</head>
<body>
<nav class="topbar" aria-label="Main">
  <a class="brand" href="index.html"><img src="../../mark.svg" width="34" height="34" alt="">Poly<span>Flora</span> <small>Wiki</small></a>
  <a class="editor-link" href="../../${preset ? '#' + esc(preset) : ''}">
    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m12 2 9 5v10l-9 5-9-5V7zm0 20V12L3 7m9 5 9-5"/></svg>
    3D editor
  </a>
  <a href="https://github.com/henry-luo/polyflora" target="_blank" rel="noopener" aria-label="GitHub repository">
    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M9 22v-3c-3 1-4-1-5-2m11 5v-4c0-1-.3-1.5-.8-2C20 15 21 12 21 9c0-1.5-.5-2.6-1.4-3.6.2-1.1.2-2.2-.2-3.4-1.7.1-3 1-4 1.7a14 14 0 0 0-6.8 0C7.6 3 6.3 2.1 4.6 2c-.4 1.2-.4 2.3-.2 3.4C3.5 6.4 3 7.5 3 9c0 3 1 6 6.8 7-.5.5-.8 1-.8 2v1"/></svg>
    <span>GitHub</span>
  </a>
</nav>`;
}

function photoFigure(p, photo) {
  if (!photo) return '';
  const license = photo.license && (photo.licenseUrl ? `<a href="${esc(photo.licenseUrl)}">${esc(photo.license)}</a>` : esc(photo.license));
  const commons = `<a href="${esc(photo.page)}">Wikimedia Commons</a>`;
  const credit = photo.artist ? `Photo: ${esc(photo.artist)}${license ? `, ${license}` : ''}, via ${commons}.` : `Photo from ${commons}${license ? ` (${license})` : ''}; the author is named on its file page.`;
  return `<figure class="photo">
<a href="${esc(photo.page)}"><img src="${esc(photo.thumb)}" width="${photo.width}" height="${photo.height}" alt="${esc(p.title)} (${esc(p.latin)})" crossorigin="anonymous"></a>
<figcaption>${esc(p.title)}. ${credit}</figcaption>
</figure>`;
}

function infobox(p, facts) {
  const row = (label, value) => `<tr><th>${label}</th><td>${value}</td></tr>`;
  const plantFacts = FACTS.filter(([k]) => k !== 'order' && facts[k]).map(([k, label]) => row((fungus(p) && FUNGUS_LABELS[k]) || label, inline(facts[k])));
  const rows = [
    `<tr><th colspan="2" class="title">${esc(p.title)}<span class="zh">${esc(p.zh)}</span></th></tr>`,
    `<tr><th colspan="2" class="section">Scientific classification</th></tr>`,
    row('Kingdom', fungus(p) ? 'Fungi' : 'Plantae'),
    facts.order ? row('Order', esc(facts.order)) : '',
    row('Family', esc(p.family)),
    row('Genus', `<i>${esc(genus(p.latin))}</i>`),
    row('Botanical name', latin(p.latin)),
    row('Chinese name', `<span lang="zh">${esc(p.zh)}</span>`),
    ...(plantFacts.length ? [`<tr><th colspan="2" class="section">${fungus(p) ? 'Fungus' : 'Plant'}</th></tr>`, ...plantFacts] : []),
    `<tr><th colspan="2" class="section">PolyFlora model</th></tr>`,
    row('Preset', `<code>${esc(p.id)}</code>`),
    row('Groups', p.groups.map(esc).join(', ') + (COLLECTIONS[p.collection] ? `; ${COLLECTIONS[p.collection]}` : '')),
    // Epiphytes and fungi record a height only.
    p.height ? row('Model size', `${metres(p.height)} tall` + (p.spread ? `, ${metres(p.spread)} across` : '')) : '',
    row('Built by', p.owner === 'plant' ? 'Flora organs on a Plant whole-plant host' : 'Flora'),
  ];
  return `<table class="infobox">\n${rows.filter(Boolean).join('\n')}\n</table>`;
}

function page(p, i, text) {
  const prev = presets[(i + presets.length - 1) % presets.length], next = presets[(i + 1) % presets.length];
  const lead = text ? plain(text.body.split(/\n\s*\n/)[0]) : `${p.title} (${p.latin}).`;
  const sentence = lead.match(/^.*?[.!?](\s|$)/)?.[0].trim() ?? lead;
  return `${head(`${p.title} (${p.latin}) · PolyFlora Wiki`, sentence, p.id)}
<main class="species">
<header>
<h1>${esc(p.title)} <span class="zh" lang="zh">${esc(p.zh)}</span></h1>
<p class="latin">${latin(p.latin)} · ${esc(p.family)}</p>
</header>
${infobox(p, text?.facts ?? {})}
${photoFigure(p, photos[p.id])}
<div class="text">
${text ? article(text.body) : '<p class="missing">No description yet.</p>'}
</div>
<section class="model">
<h2>3D model</h2>
<iframe src="../../?embed#${esc(p.id)}" title="PolyFlora 3D model of ${esc(p.title)}" loading="lazy" allow="cross-origin-isolated; fullscreen"></iframe>
<p class="hint">Drag to orbit, scroll to zoom. The plant is generated in your browser by PolyFlora; <a href="../../#${esc(p.id)}">open it in the 3D editor</a> to change the recipe or export a GLB.</p>
</section>
</main>
<footer>
<a href="${prev.id}.html">← ${esc(prev.title)}</a>
<a href="index.html">All ${presets.length} presets</a>
<a href="${next.id}.html">${esc(next.title)} →</a>
<p>Text written for PolyFlora (MIT licence). Photo credits are given under each photo.</p>
</footer>
</body>
</html>
`;
}

function index() {
  const cards = presets.map((p) => {
    const ph = photos[p.id];
    const img = ph ? `<img src="${esc(ph.thumb.replace(/\/\d+px-/, '/250px-'))}" alt="" loading="lazy" crossorigin="anonymous">` : '<span class="noimg"></span>';
    const keys = [p.title, p.zh, p.latin, p.family, ...p.groups].join(' ').toLowerCase();
    return `<li data-k="${esc(keys)}"><a href="${p.id}.html">${img}<b>${esc(p.title)}</b> <span lang="zh">${esc(p.zh)}</span><i>${esc(p.latin)}</i></a></li>`;
  });
  const written = presets.filter((p) => photos[p.id] && existsSync(join(WIKI, 'text', `${p.id}.md`))).length;
  const notes = written === presets.length ? 'a photo, notes on the species and the procedural 3D model, generated in your browser.'
    : `the procedural 3D model, generated in your browser, and a facts table. ${written} pages also have a photo and notes on the species.`;
  return `${head(`PolyFlora Wiki · ${presets.length} procedural plants`, 'Species pages for every PolyFlora preset: a photo, notes on the plant and its 3D model.')}
<main class="index">
<h1>PolyFlora presets</h1>
<p>One page for each of the ${presets.length} presets in <a href="../../">PolyFlora</a>: ${notes}</p>
<input id="filter" type="search" placeholder="Filter by name, 中文, Latin or family…" aria-label="Filter species">
<ul class="cards">
${cards.join('\n')}
</ul>
</main>
<script>
const f = document.getElementById('filter'), items = [...document.querySelectorAll('.cards li')];
f.addEventListener('input', () => { const q = f.value.trim().toLowerCase(); for (const li of items) li.hidden = q !== '' && !li.dataset.k.includes(q); });
</script>
</body>
</html>
`;
}

const CSS = `:root { --ink: #1f2a22; --muted: #6b7568; --line: #d9ddd3; --accent: #c2185b; --panel: #f6f7f3; }
* { box-sizing: border-box; }
body { margin: 0; font: 16px/1.6 Georgia, 'Times New Roman', serif; color: var(--ink); background: #fff; }
a { color: #2b6a8f; }
main { max-width: 1100px; margin: 0 auto; padding: 8px 24px 24px; }
h1 { font-weight: normal; font-size: 30px; margin: 18px 0 0; border-bottom: 1px solid var(--line); }
h1 .zh { font-size: 22px; color: var(--muted); margin-left: 6px; }
h2 { font-weight: normal; font-size: 21px; margin: 22px 0 6px; border-bottom: 1px solid var(--line); }
.latin { margin: 4px 0 14px; color: var(--muted); }
.text p { margin: 0 0 12px; }
.missing { color: var(--muted); font-style: italic; }
figure.photo { float: left; width: 280px; margin: 4px 22px 12px 0; font: 12.5px/1.45 system-ui, sans-serif; color: var(--muted); }
figure.photo img { display: block; width: 100%; height: auto; border: 1px solid var(--line); background: var(--panel); }
figure.photo figcaption { padding: 6px 2px 0; }
table.infobox { float: right; width: 300px; margin: 4px 0 14px 22px; border: 1px solid var(--line); background: var(--panel); border-collapse: collapse; font: 13px/1.45 system-ui, sans-serif; }
.infobox th, .infobox td { text-align: left; vertical-align: top; padding: 4px 8px; }
.infobox th { width: 38%; font-weight: 600; }
.infobox th.title { text-align: center; font-size: 16px; padding: 8px; background: #e8efe4; }
.infobox th.title .zh { display: block; font-weight: normal; color: var(--muted); }
.infobox th.section { text-align: center; background: #eef1ea; font-weight: 600; }
.infobox code { font-size: 12px; }
section.model { clear: both; padding-top: 4px; }
section.model iframe { display: block; width: 100%; height: min(70vh, 600px); border: 1px solid var(--line); background: #e9ece6; }
.hint { font: 13px system-ui, sans-serif; color: var(--muted); }
footer { max-width: 1100px; margin: 0 auto; padding: 14px 24px 30px; border-top: 1px solid var(--line); display: flex; flex-wrap: wrap; gap: 8px 24px; justify-content: space-between; font: 14px system-ui, sans-serif; }
footer p { flex-basis: 100%; margin: 0; color: var(--muted); font-size: 12.5px; }
.index #filter { width: 100%; max-width: 420px; padding: 7px 10px; font: 15px system-ui, sans-serif; margin: 6px 0 16px; border: 1px solid var(--line); border-radius: 4px; }
.cards { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 14px; font: 14px/1.35 system-ui, sans-serif; }
.cards a { display: block; text-decoration: none; color: var(--ink); }
.cards a:hover b { color: var(--accent); }
.cards img, .cards .noimg { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; background: var(--panel); border: 1px solid var(--line); margin-bottom: 5px; }
.cards span { color: var(--muted); }
.cards i { display: block; color: var(--muted); font-size: 12.5px; }
@media (max-width: 760px) {
  figure.photo, table.infobox { float: none; width: 100%; margin: 8px 0 14px; }
  figure.photo img { max-width: 420px; }
}
`;

let noText = 0, noPhoto = 0;
const missing = [];
presets.forEach((p, i) => {
  const text = readText(p.id);
  if (!text) { noText++; missing.push(`${p.id}: no text`); }
  if (!photos[p.id]) { noPhoto++; missing.push(`${p.id}: no photo`); }
  if (!check) writeFileSync(join(WIKI, `${p.id}.html`), page(p, i, text));
});
if (!check) {
  // Pages of presets no longer in the catalog go.
  for (const f of readdirSync(WIKI)) if (f.endsWith('.html') && f !== 'index.html' && !byId.has(f.slice(0, -5))) unlinkSync(join(WIKI, f));
  writeFileSync(join(WIKI, 'index.html'), index());
  writeFileSync(join(WIKI, 'wiki.css'), CSS);
}
if (check && missing.length) console.log(missing.join('\n'));
console.log(`${presets.length} presets: ${presets.length - noText} with text, ${presets.length - noPhoto} with a photo${check ? '' : '; pages written to doc/wiki'}.`);
