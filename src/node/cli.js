// The polyflora command: list and search the flora library, export models
// as GLB or PNG, and open the editor in a browser.
import { spawn } from 'node:child_process';
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import pkg from '../../package.json' with { type: 'json' };
import * as library from '../library.js';
import { fileName, hashOf, makeRecipe, unknown } from './recipe.js';
import { MAX_THREADS, grow, startThreads, stopThreads, toGLB } from './glb.js';
import { MAX_SIZE, Renderer, VIEWS } from './render.js';
import { SITE, serve } from './server.js';

class UsageError extends Error {}

const FLAGS = {
  help: ['bool', 'h'], version: ['bool', 'v'], json: ['bool'], ids: ['bool'], limit: ['int'],
  name: ['text'], alias: ['text'], group: ['text', 'g'], family: ['text'], order: ['text'], kind: ['text'],
  format: ['text', 'f'], level: ['int', 'l'], baked: ['bool'], size: ['text', 's'], out: ['text', 'o'],
  set: ['list'], seed: ['text'], stage: ['text'], tint: ['text'], standalone: ['bool'], textures: ['bool'], resolution: ['int'],
  background: ['text'], lighting: ['text'], view: ['text'], ground: ['bool'], threads: ['int'], browser: ['text'], timeout: ['int'],
  quiet: ['bool', 'q'], port: ['int', 'p'], host: ['text'], open: ['bool'],
};
const SHORT = Object.fromEntries(Object.entries(FLAGS).filter(([, f]) => f[1]).map(([k, f]) => [f[1], k]));
const FILTERS = ['name', 'alias', 'group', 'family', 'order', 'kind', 'limit', 'json', 'ids'];
const RECIPE = ['set', 'seed', 'stage', 'tint', 'standalone', 'textures', 'resolution'];
const COMMANDS = {
  list: { aliases: ['ls'], flags: FILTERS },
  query: { aliases: ['search', 'find'], flags: FILTERS },
  info: { aliases: ['show'], flags: ['json'] },
  groups: { flags: ['json'] },
  families: { flags: ['json'] },
  export: { flags: ['format', 'level', 'baked', 'size', 'out', ...RECIPE, 'background', 'lighting', 'view', 'ground', 'threads', 'browser', 'timeout', 'quiet', 'json'] },
  ui: { aliases: ['serve', 'open'], flags: ['port', 'host', 'open', ...RECIPE] },
  help: { flags: [] },
};
const COMMAND = Object.fromEntries(Object.entries(COMMANDS).flatMap(([k, c]) => [[k, k], ...(c.aliases ?? []).map((a) => [a, k])]));

export function parse(argv) {
  const opts = { set: [] }, args = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--') { args.push(...argv.slice(i + 1)); break; }
    if (!a.startsWith('-') || a === '-') { args.push(a); continue; }
    let [key, value] = a.startsWith('--') ? [a.slice(2), undefined] : [SHORT[a.slice(1)] ?? a.slice(1), undefined];
    if (key.includes('=')) [key, value] = [key.slice(0, key.indexOf('=')), key.slice(key.indexOf('=') + 1)];
    let negated = false;
    if (!FLAGS[key] && key.startsWith('no-') && FLAGS[key.slice(3)]?.[0] === 'bool') { key = key.slice(3); negated = true; }
    const flag = FLAGS[key];
    if (!flag) throw new UsageError(`Unknown option ${a}`);
    if (flag[0] === 'bool') {
      if (value != null) throw new UsageError(`--${key} takes no value`);
      opts[key] = !negated;
      continue;
    }
    if (value == null) {
      if (i + 1 >= argv.length) throw new UsageError(`--${key} needs a value`);
      value = argv[++i];
    }
    if (flag[0] === 'int') {
      if (!/^-?\d+$/.test(value)) throw new UsageError(`--${key} needs a whole number, not "${value}"`);
      opts[key] = +value;
    } else if (flag[0] === 'list') opts[key].push(value);
    else opts[key] = value;
  }
  return { opts, args };
}

const err = (...s) => console.error(...s);
const plural = (n, word) => `${n.toLocaleString('en')} ${word}${n === 1 ? '' : 's'}`;
const mb = (n) => n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} kB`;

function table(rows, columns) {
  const width = process.stdout.isTTY ? process.stdout.columns || 120 : Infinity;
  const widths = columns.map(([, key, max]) => Math.min(max, Math.max(key.length, ...rows.map((r) => String(r[key] ?? '').length))));
  const cut = (s, w) => s.length > w ? s.slice(0, w - 1) + '…' : s.padEnd(w);
  const line = (cells) => cells.map((c, i) => cut(String(c ?? ''), widths[i])).join('  ').trimEnd().slice(0, width);
  console.log(line(columns.map(([title]) => title)));
  for (const r of rows) console.log(line(columns.map(([, key]) => r[key])));
}

function listing(rows, opts, total) {
  if (opts.json) return console.log(JSON.stringify(rows, null, 2));
  if (opts.ids) return rows.forEach((r) => console.log(r.id));
  if (!rows.length) return err('No floras match.');
  table(rows.map((r) => ({ ...r, groups: r.groups.join(', ') })), [
    ['ID', 'id', 34], ['NAME', 'title', 36], ['LATIN', 'latin', 34], ['FAMILY', 'family', 18], ['GROUPS', 'groups', 40],
  ]);
  err(`${plural(rows.length, 'flora')}${rows.length < total ? ` of ${total.toLocaleString('en')}` : ''}`);
}

function filters(opts, text) {
  if (opts.kind && !['plant', 'fungus', 'cone', 'nut'].includes(opts.kind)) throw new UsageError('--kind takes plant, fungus, cone or nut');
  if (opts.limit != null && opts.limit < 1) throw new UsageError('--limit takes a positive number');
  return { text, name: opts.name, alias: opts.alias, group: opts.group, family: opts.family, order: opts.order, kind: opts.kind, limit: opts.limit };
}

function list(args, opts) {
  if (args.length) throw new UsageError('list takes no search words: use "polyflora query"');
  listing(library.query(filters(opts)), opts, library.list().length);
}

function query(args, opts) {
  const text = args.join(' ');
  if (!text && !['name', 'alias', 'group', 'family', 'order', 'kind'].some((k) => opts[k])) {
    throw new UsageError('Give search words or a filter, such as: polyflora query rose, or polyflora query --group Cacti');
  }
  const rows = library.query(filters(opts, text));
  listing(rows, opts, library.list().length);
  if (!rows.length) process.exitCode = 1;
}

function info(args, opts) {
  if (args.length !== 1) throw new UsageError('Usage: polyflora info <id>');
  const r = library.info(args[0]);
  if (!r) throw unknown(args[0]);
  const links = { editor: `${SITE}#${r.id}`, ...(r.kind === 'cone' || r.kind === 'nut' ? {} : { wiki: `${SITE}doc/wiki/${r.id}.html` }) };
  if (opts.json) return console.log(JSON.stringify({ ...r, links }, null, 2));
  console.log([r.title, r.zh].filter(Boolean).join('  '));
  if (r.latin) console.log(r.latin);
  const rows = [
    ['ID', r.id], ['Kind', r.kind], ['Family', [r.family, r.order && `(${r.order})`].filter(Boolean).join(' ')],
    ['Groups', r.groups.join(', ')], ['Also', r.also.join(', ')], ['Type', r.type], ['Native', r.native], ['Size', r.size],
    ['Host', r.hosted ? 'grows on a whole Plant host; --standalone grows Flora\'s own specimen' : null],
    ['Cutaway', r.cutaway ? '--set section=true' : null], ['Editor', links.editor], ['Wiki', links.wiki],
  ];
  for (const [k, v] of rows) if (v) console.log(`${k.padEnd(8)}${v}`);
  console.log('\nSettings (--set key=value):');
  const width = Math.max(...r.controls.map((c) => c.key.length));
  for (const c of r.controls) {
    const range = c.choices ? c.choices.map((x) => `${x.value} ${x.title}`).join(', ')
      : c.type === 'color' ? '#rrggbb' : `${c.min}–${c.max}${c.step !== 1 ? ` by ${c.step}` : ''}`;
    console.log(`  ${c.key.padEnd(width)}  ${c.title}: ${range}`);
  }
}

function labels(rows, opts, extra) {
  if (opts.json) return console.log(JSON.stringify(rows, null, 2));
  table(rows, [['NAME', 'name', 40], ...extra, ['COUNT', 'count', 6]]);
}

function size(text = '1024') {
  const m = /^(\d+)(?:x(\d+))?$/i.exec(text);
  if (!m) throw new UsageError(`--size takes pixels such as 1024 or 1600x900, not "${text}"`);
  const [w, h] = [+m[1], +(m[2] ?? m[1])];
  if (w < 16 || h < 16 || w > MAX_SIZE || h > MAX_SIZE) throw new UsageError(`--size runs from 16 to ${MAX_SIZE} pixels`);
  return [w, h];
}

async function exportModels(args, opts) {
  if (!args.length) throw new UsageError('Usage: polyflora export <id|recipe.json>... [options]');
  const out = opts.out;
  const ext = out && out !== '-' ? extname(out).slice(1).toLowerCase() : '';
  const format = (opts.format ?? (['glb', 'png'].includes(ext) ? ext : 'glb')).toLowerCase();
  if (!['glb', 'png'].includes(format)) throw new UsageError('--format takes glb or png');
  const level = opts.level ?? 0;
  if (![0, 1, 2, 3].includes(level)) throw new UsageError('--level takes 0 (full), 1 (game), 2 (mobile) or 3 (billboard)');
  if (opts.baked && format !== 'glb') throw new UsageError('--baked applies to GLB export');
  if (opts.baked && level === 3) throw new UsageError('A billboard (L3) is already a single mesh, so --baked does not apply');
  const threads = opts.threads ?? MAX_THREADS;
  if (threads < 1 || threads > MAX_THREADS) throw new UsageError(`--threads takes 1 to ${MAX_THREADS}`);
  const browser = format === 'png' || level === 3;
  if (!browser) {
    const ignored = ['size', 'background', 'lighting', 'view', 'ground', 'browser', 'timeout'].filter((k) => opts[k] != null);
    if (ignored.length) throw new UsageError(`${ignored.map((k) => '--' + k).join(', ')} only apply to PNG and billboard (L3) export`);
  }
  if (format === 'glb' && opts.size != null) throw new UsageError('--size applies to PNG export; a billboard image is 512 × 512');
  const [width, height] = size(opts.size);
  const view = opts.view ?? 'three-quarter';
  if (!VIEWS[view]) throw new UsageError(`--view takes ${Object.keys(VIEWS).join(', ')}`);
  const lighting = opts.lighting ?? 'open';
  if (!['open', 'forest'].includes(lighting)) throw new UsageError('--lighting takes open or forest');
  const background = opts.background ?? 'studio';
  if (!['studio', 'transparent'].includes(background) && !/^#?[0-9a-f]{6}$/i.test(background)) {
    throw new UsageError('--background takes studio, transparent or a colour such as #ffffff');
  }
  const recipeOptions = { set: opts.set, seed: opts.seed, stage: opts.stage, tint: opts.tint, standalone: opts.standalone, textures: opts.textures, resolution: opts.resolution };
  // Check every target before growing anything.
  const jobs = args.map((target) => ({ target, recipe: makeRecipe(target, recipeOptions) }));
  let dir = null;
  if (out === '-') {
    if (jobs.length > 1) throw new UsageError('Only one model can be written to standard output');
  } else if (out && (jobs.length > 1 || /[\\/]$/.test(out) || (() => { try { return statSync(out).isDirectory(); } catch { return false; } })())) {
    dir = out;
    mkdirSync(dir, { recursive: true });
  } else if (out && ext !== format) {
    throw new UsageError(`The output file ${out} should end in .${format}`);
  }
  const say = opts.quiet ? () => {} : err;
  const results = [];
  let renderer = null;
  try {
    if (browser) renderer = await Renderer.open({ browser: opts.browser, threads, timeout: opts.timeout ?? 600 });
    else await startThreads(threads);
    for (const { target, recipe } of jobs) {
      const t0 = performance.now();
      try {
        let bytes, settings, triangles;
        if (renderer) {
          ({ bytes, settings, triangles } = await renderer.render(recipe, {
            format, level, width, height, view, lighting, background: /^[0-9a-f]{6}$/i.test(background) ? '#' + background : background,
            ground: opts.ground !== false,
          }));
        } else {
          const data = grow(recipe, { level });
          bytes = await toGLB(data, { level, baked: opts.baked });
          settings = data.settings;
          triangles = data.levels[level].reduce((n, g, i) => n + g.indices.length / 3 * data.groups[i].matrices.length / 16, 0);
        }
        const name = fileName(recipe, settings, { format, level, baked: opts.baked, view: view === 'three-quarter' ? null : view });
        const file = out === '-' ? '-' : dir ? join(dir, name) : out ?? name;
        if (file === '-') process.stdout.write(bytes); else writeFileSync(file, bytes);
        const ms = performance.now() - t0;
        results.push({ id: recipe.plant.id, file, format, level, ...(format === 'glb' ? { baked: !!opts.baked } : { width, height, view }),
          seed: settings?.seed ?? null, triangles, bytes: bytes.length, seconds: +(ms / 1000).toFixed(2), recipe });
        say(`${file === '-' ? recipe.plant.id : file}  ${plural(triangles, 'triangle')} · ${mb(bytes.length)} · ${(ms / 1000).toFixed(1)} s`);
      } catch (error) {
        process.exitCode = 1;
        results.push({ id: recipe.plant.id, target, error: error.message });
        err(`${target}: ${error.message}`);
      }
    }
  } finally {
    if (renderer) await renderer.close(); else stopThreads();
  }
  if (opts.json) console.log(JSON.stringify(results, null, 2));
}

function openBrowser(url) {
  const [cmd, args] = process.platform === 'darwin' ? ['open', [url]]
    : process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]] : ['xdg-open', [url]];
  const child = spawn(cmd, args, { stdio: 'ignore', detached: true });
  child.on('error', () => err(`Open ${url} in a browser.`));
  child.unref();
}

async function ui(args, opts) {
  if (args.length > 1) throw new UsageError('Usage: polyflora ui [id|recipe.json] [options]');
  const recipeOptions = { set: opts.set, seed: opts.seed, stage: opts.stage, tint: opts.tint, standalone: opts.standalone, textures: opts.textures, resolution: opts.resolution };
  const changed = RECIPE.some((k) => k === 'set' ? opts.set.length : opts[k] != null);
  if (changed && !args.length) throw new UsageError('Name a flora to apply settings to, such as: polyflora ui rose --set stems=9');
  const hash = args.length ? hashOf(makeRecipe(args[0], recipeOptions)) : '';
  const host = opts.host ?? '127.0.0.1';
  const { url, close } = await serve({ port: opts.port ?? 8080, host, fallback: opts.port == null ? 20 : 0 });
  const link = url + hash;
  console.log(`PolyFlora ${pkg.version} editor at ${link}`);
  if (!['127.0.0.1', 'localhost', '::1'].includes(host)) {
    err('Other computers can reach this editor. Without HTTPS they grow plants on a single thread.');
  }
  console.log('Press Ctrl+C to stop.');
  if (opts.open !== false) openBrowser(link);
  await new Promise((resolve) => {
    const stop = () => { close().then(resolve); };
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
  });
}

const HELP = {
  main: `PolyFlora ${pkg.version}: procedural flowers, succulents and garden plants

Usage: polyflora <command> [options]

Commands:
  list                      List all ${library.list().length.toLocaleString('en')} floras (filters as for query)
  query <words>             Find floras by name, other name, group or family
  info <id>                 Show a flora's names, facts and recipe settings
  groups                    List groups such as Floristry, Cacti and Orchids
  families                  List botanical families
  export <id>...            Export models as GLB or PNG
  ui [id]                   Open the viewer and editor in a browser

Run "polyflora help <command>" for its options.

Examples:
  polyflora query rose
  polyflora query --group cacti --family cactaceae --ids
  polyflora export rose --level 1 -o rose.glb
  polyflora export lavender --format png --size 2048 --background transparent
  polyflora ui sunflower`,
  list: `Usage: polyflora list [filters] [--json | --ids]

List every flora, sorted by name. Takes the filters of "polyflora query".`,
  query: `Usage: polyflora query [words] [filters] [--json | --ids]

Words match the start of any word in a flora's ID, English, Chinese or Latin
name, other common names, family, order or groups. Case and accents are
ignored, and Chinese names match anywhere.

Filters:
  --name <words>      ID, English, Chinese (中文) or Latin name only
  --alias <words>     Other common names only, such as "mum" or "Jerusalem sage"
  -g, --group <name>  A group such as Floristry, Cacti, Orchids, Wildflowers or Cones
  --family <name>     A botanical family, such as Rosaceae ("rosa" also works)
  --order <name>      A botanical order, such as Asparagales
  --kind <kind>       plant, fungus, cone or nut
  --limit <n>         At most n results

Output:
  --json              Full records as JSON
  --ids               One ID per line, for scripts

Groups and families match a whole name or its start, in either number:
"cactus" finds Cacti and "orchid" finds Orchids. The best name matches come first.`,
  info: `Usage: polyflora info <id> [--json]

Show a flora's names, facts, links and the recipe settings that
"polyflora export --set" and "polyflora ui --set" accept.`,
  groups: 'Usage: polyflora groups [--json]\n\nList the groups that are not botanical families, with their model counts.',
  families: 'Usage: polyflora families [--json]\n\nList the botanical families and their orders, with model counts.',
  export: `Usage: polyflora export <id|recipe.json>... [options]

Grow each model and write it as binary glTF (GLB) or a PNG image. GLB export at
L0–L2 runs in Node. PNG images and L3 billboards are drawn by the editor in a
headless Chrome, Chromium or Edge.

Output:
  -f, --format <glb|png>   File type (default: from --out, else glb)
  -o, --out <path>         File, directory (for several models) or - for stdout
                           Default: <id>-<seed>[-L<level>][-baked].glb in this folder
  -l, --level <0-3>        Level of detail: 0 full, 1 game, 2 mobile, 3 billboard
  --baked                  GLB: merge instances, for tools without EXT_mesh_gpu_instancing
  --json                   Print a JSON summary of the files written
  -q, --quiet              No progress lines

Recipe:
  --set <key=value>        Change a setting; repeat for more ("polyflora info <id>" lists them)
  --seed <n>               Random seed
  --stage <stage>          bud, bloom, fruit or wither (or 0–300)
  --tint <rrggbb>          Recolour petals and bracts
  --standalone             Grow a Plant-hosted preset as Flora's own specimen
  --no-textures            Turn off the tissue atlas
  --resolution <n>         Atlas size: 64, 128 (default), 256 or 512

PNG and billboard:
  -s, --size <n|wxh>       Image size in pixels (default 1024; at most ${MAX_SIZE})
  --background <b>         studio (default), transparent or a colour such as #ffffff
  --lighting <l>           open (default) or forest
  --view <v>               three-quarter (default), front, side, back or top
  --no-ground              No floor shadow or ground
  --browser <path>         Browser executable (or set POLYFLORA_BROWSER)
  --timeout <s>            Longest time to grow one model (default 600)

  --threads <1-${MAX_THREADS}>          Fitter threads (default ${MAX_THREADS}); the models are identical on any count

Examples:
  polyflora export rose
  polyflora export rose --stage fruit --set stems=9 --seed 42 --level 2 --baked
  polyflora export queen-agave golden-barrel --format png --view front -o previews/
  polyflora query --group orchids --ids | xargs polyflora export --format png -o orchids/
  polyflora export my-rose.flora.json -o my-rose.glb`,
  ui: `Usage: polyflora ui [id|recipe.json] [options]

Serve the PolyFlora viewer and editor from this package and open it in your
browser. It works offline. The species wiki and garden links open the public site.

  -p, --port <n>       Port (default 8080, or the next free one)
  --host <address>     Address to listen on (default 127.0.0.1)
  --no-open            Do not open a browser
  Recipe options as for export, such as --set stems=9 or --stage bud`,
};
HELP.help = HELP.main;

/** Run the command line with these arguments. */
export async function main(argv = process.argv.slice(2)) {
  try {
    const { opts, args } = parse(argv);
    if (opts.version) return console.log(pkg.version);
    const word = args.shift();
    if (!word) return console.log(HELP.main);
    const command = COMMAND[word];
    if (!command) throw new UsageError(`Unknown command "${word}". Run "polyflora help".`);
    if (command === 'help') return console.log(HELP[COMMAND[args[0]] ?? 'main']);
    if (opts.help) return console.log(HELP[command]);
    const allowed = new Set(['help', 'version', ...COMMANDS[command].flags]);
    const wrong = Object.keys(opts).filter((k) => k === 'set' ? opts.set.length && !allowed.has(k) : !allowed.has(k));
    if (wrong.length) throw new UsageError(`${command} does not take ${wrong.map((k) => '--' + k).join(', ')}`);
    if (opts.json && opts.ids) throw new UsageError('Choose --json or --ids');
    switch (command) {
      case 'list': return list(args, opts);
      case 'query': return query(args, opts);
      case 'info': return info(args, opts);
      case 'groups': return labels(library.groups(), opts, []);
      case 'families': return labels(library.families(), opts, [['ORDER', 'order', 20]]);
      case 'export': return await exportModels(args, opts);
      case 'ui': return await ui(args, opts);
    }
  } catch (error) {
    err(`polyflora: ${error.message}`);
    process.exitCode = error instanceof UsageError ? 2 : 1;
  }
}
