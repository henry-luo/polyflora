// Port of home_flora/arid_cactus.ls: TreeGen nature/arid.js. Radial and
// cylindrical areoles keep their own draws, including the extra ribs and
// spines on Close-up stems.
import * as growth from '../plant2/column_growth.js';
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import * as flora from './cactus_organs.js';
import { add, sub, mul, max, min, range } from '../lambda/core.js';

// The local normal is measured on the rib, even on elbowed branches.
function areole(p, k, pt, dir, r, n) {
  const frame = m.around(dir);
  const wool = p.f === 'wool', hook = p.f === 'fishhook';
  const color = p.f === 'saguaro' ? m.linear('#8c7458') : hook ? [0.7, 0.49, 0.28] : p.straw;
  const small = p.thin != null && k % p.thin !== 1;
  const flag = small ? b.CLOSE_ONLY : 0;
  const bud = p.batch
    ? { primitive: [1, 3, 5, flag + 2 * 64 + 4 + 4096 + 8192, 0, pt, dir, r * 0.205, r * 0.143, color] }
    : b.bead(p, pt, r * 0.205, r * 0.143, color, { axis: dir, cols: 5, rows: 3, fine: true, closeOnly: small });
  const phase = b.draw(p, k + 763) * b.TAU;
  let center = [];
  if (hook && p.close) {
    const down = m.direction(frame, phase);
    center = [b.sweep(p, (t) => add(add(pt, mul(dir, r * 1.34 * Math.sin(t * 2.31))), mul(down, r * 1.36 * t * t)), (t) => r * (0.091 - 0.088 * t), p.straw, { rows: 9, cols: 4, fine: true })];
  }
  const spines = range(0, n - 1).map((i) => {
    const x = phase + (i * b.TAU) / n + 0.19 * b.signed(p, k + i * 2);
    const side = m.direction(frame, x), length = r * (0.81 + 0.36 * b.draw(p, k + i * 2));
    const offset = add(mul(dir, 0.39 + 0.14 * Math.cos(x)), mul(side, 0.82));
    const tint = b.varied(p, k + 2 * i + 1, hook && i % 4 !== 0 ? p.ivory : p.straw);
    if (wool)
      return b.sweep(p, (t) => add(pt, mul(sub(add(add(mul(offset, t), mul(dir, 0.66 * Math.sin(Math.PI * t))), mul(side, 0.17 * t * Math.sin(9 * t + x))), mul(m.UP, (1.77 + 0.62 * Math.sin(phase + i)) * t * t)), length)),
        (t) => r * (0.036 - 0.034 * t), tint, { rows: 6, cols: 3, fine: true, closeOnly: small });
    if (p.batch) return { primitive: [2, 1, 3, flag + 64 + 3 + 4096 + 8192, 0, pt, add(pt, mul(offset, length)), 0.062 * r, 0.002 * r, tint] };
    return b.stem(p, pt, add(pt, mul(offset, length)), 0.062 * r, 0.002 * r, tint, { cols: 3, fine: true, closeOnly: small });
  });
  return [bud, ...center, ...spines];
}
function pad(p, k, pt, a, tilt, size, depth) {
  const axis = m.radial(a, Math.sin(tilt), Math.cos(tilt));
  const side = m.radial(a, Math.cos(tilt), -Math.sin(tilt)), face = m.radial(a + Math.PI / 2);
  const radius = p.w * size * (p.pear ? 1.08 + 0.083 * b.signed(p, k + 71) : 1.0), h = (p.f === 'beavertail' ? 0.29 : 0.245) * size;
  const c = b.varied(p, k, p.base);
  const center = add(pt, mul(axis, h * 0.82));
  const surface = (t, u) => {
    const z = Math.sin(t), r = radius * Math.cos(t) * (1 + (p.pear ? 0.28 : 0.17) * z + (p.pear ? 0.024 * Math.sin(13 * t + 2 * u + k) : 0.0));
    return add(add(add(center, mul(axis, h * z)), mul(side, r * Math.cos(u))), mul(face, r * 0.235 * Math.sin(u)));
  };
  const body = b.patch(p.close ? 20 : 12, p.close ? 28 : 16, 0, (u, t, j, i) => [surface((t - 0.5) * 3.135, -u * b.TAU), mul(c, 0.74 + 0.42 * t)],
    // Retain the shoulder supporting a child pad or a pair of pear fruits.
    { wrap: true, minRows: depth > 0 || p.pear ? 7 : 4, minCols: 6 });
  const spots = [];
  for (let j = -3; j <= 3; j++)
    for (let i = 0; i <= 9; i++) {
      const angle = ((i + 0.5 * (Math.abs(j) % 2)) * b.TAU) / 10;
      spots.push(b.bead(p, surface(j * 0.318, angle), radius * 0.028, radius * 0.038, p.straw, { cols: 4, rows: 3, fine: true, closeOnly: i % 2 === 0 }));
    }
  const tufts = [];
  if (p.woody)
    for (let j = -3; j <= 3; j++)
      for (let i = 0; i <= 9; i++)
        for (const sign of [-1, 1]) {
          const angle = ((i + 0.5 * (Math.abs(j) % 2)) * b.TAU) / 10, at = surface(j * 0.318, angle);
          const dir = add(add(mul(face, Math.sin(angle)), mul(side, 0.45 * Math.cos(angle))), mul(axis, sign * 0.38));
          tufts.push(b.stem(p, at, add(at, mul(dir, radius * 0.144)), radius * 0.012, 0.0002, m.linear('#e1c682'), { cols: 3, closeOnly: true }));
        }
  let children;
  if (depth === 0) children = flora.pad(p, k + 1, surface(p.woody ? 1.49 : 1.48, 0.0), axis, radius, side);
  else {
    let acc = { k: k + 1, parts: [] };
    for (const sign of [-1, 1]) {
      const z = acc.k + (depth === 1 ? 1 : 0);
      if (depth === 1 && b.draw(p, acc.k) < 0.3) {
        acc = { ...acc, k: z };
        continue;
      }
      const child = pad(p, z + 3, surface(0.91 + b.draw(p, z) * 0.2, sign === 1 ? 0.0 : Math.PI),
        a + b.signed(p, z + 1) * 0.58, tilt * 0.49 + sign * (0.36 + 0.34 * b.draw(p, z + 2)), size * 0.79, depth - 1);
      acc = { k: child.k, parts: [...acc.parts, ...child.parts] };
    }
    children = acc;
  }
  const sites = [];
  for (let j = -3; j <= 3; j++) for (let i = 0; i <= 9; i++) sites.push([(1 - (i + 0.5 * (Math.abs(j) % 2)) / 10) % 1.0, 0.5 + j * 0.318 / 3.135]);
  const skin = { ...body, spineMap: { panel: 1, style: 'pad', sites } };
  return { k: children.k, parts: [skin, ...spots, ...tufts, ...children.parts] };
}
function prickly(p) {
  const bark = m.linear('#76513b');
  const trunk = (t) => m.radial(p.phase, 0.051 * Math.sin(4 * t), 1.26 * t);
  const base = p.woody
    ? [b.sweep(p, trunk, (t) => 0.166 - 0.084 * t, bark, {
        rows: 17, cols: 23, minRows: 7, minCols: 9,
        paint: (t, a, c, pos) => mul(c, 0.764 + 0.216 * Math.sin(19 * a + 1.75 * Math.sin(t * 9)) + 0.183 * Math.cos(31 * t + 3 * a)),
      })]
    : [];
  const n = p.woody ? p.n : max(1, Math.trunc(p.n / 2));
  let acc = { k: 1, parts: base };
  for (const i of range(0, n - 1)) {
    const a = p.phase + i * m.TURN, t = (i + 0.5) / n;
    const at = trunk(0.631 + 0.369 * t);
    const tip = add(at, m.radial(a, 0.353 * (1 - t), 0.194));
    const stem = p.woody ? [b.stem(p, at, tip, 0.081, 0.059, bark)] : [];
    const branch = p.woody ? pad(p, acc.k, tip, a, 0.946 - 0.874 * t, 0.963, 2)
      : pad(p, acc.k, m.ZERO, a, i === 0 ? (p.f === 'beavertail' ? 0.38 : 0.05) : 0.76, 1 - i * 0.11, p.f === 'beavertail' ? 1 : 2);
    acc = { k: branch.k, parts: [...acc.parts, ...stem, ...branch.parts] };
  }
  return acc.parts;
}

function barrel(p) {
  const w = p.w, n = p.n, melon = p.f === 'melocactus';
  const surface = (u, t) =>
    add(m.radial(u * b.TAU + 0.26 * t, w * (1 - (melon ? 0.08 : 0.113) * (1 - Math.cos(n * u * b.TAU))) * max(0.013, Math.sin(Math.PI * t)) ** 0.68, 0.5 - 0.5 * Math.cos(t * Math.PI)),
      melon ? m.ZERO : m.radial(p.phase, 0.118 * t * t));
  const body = b.patch(p.close ? 32 : 21, n * (p.close ? 6 : 4), 0,
    (u, t, j, i) => [surface(-u, t), mul(p.base, 0.73 + 0.16 * Math.cos(n * u * b.TAU) + 0.35 * t)],
    { wrap: true, minRows: 7, minCols: melon ? n * 2 : 10 });
  const spines = p.close ? (melon ? 8 : 9) : 3;
  const ribs = [];
  for (let i = 0; i <= n - 1; i++)
    for (let j = 2; j <= 12; j++) {
      const t = (j + 0.35 * (i % 2)) / 14;
      ribs.push(...areole(p, 1 + 2 * spines * (i * 11 + j - 2), surface(i / n, t), m.unit(m.radial((i / n) * b.TAU + 0.26 * t, 1.0, 1.57 * (t - 0.5))), (melon ? 0.186 : 0.19) * w, spines));
    }
  const k = 1 + 2 * spines * n * 11;
  let top = [];
  if (melon) {
    const cap = b.patch(9, 24, 3, (u, t, j, i) => [
      add(mul(m.UP, 0.984), m.radial(b.TAU * u, w * 0.508 * max(0.004, Math.sin(t * Math.PI)) ** 0.69, 0.286 * t - 0.108)),
      mul(b.mix(p.accent, p.floss, t ** 0.58), 0.77 + 0.17 * Math.cos(7 * u * b.TAU + 34 * t)),
    ], { wrap: true, minRows: 5, minCols: 9 });
    top = [cap, ...range(0, 399).map((i) => {
      const r = Math.sqrt(i / 400), pt = m.radial(p.phase + i * m.TURN, r * w * 0.464, 1 + 0.141 * Math.sqrt(1 - r * r));
      return b.stem(p, pt, add(pt, m.radial(i, 0.013, 0.024 + 0.043 * b.draw(p, k + 2 * i))), 0.006, 0.0003, b.varied(p, k + 2 * i + 1, b.mix(p.floss, p.accent, r ** 5)),
        { cols: 3, rows: 2, fine: true, closeOnly: i % 5 !== 1 });
    })];
  } else if (p.flowering) top = flora.barrel(p, k, 5);
  const sites = [];
  for (let i = 0; i <= n - 1; i++) for (let j = 2; j <= 12; j++) sites.push([(1 - i / n) % 1.0, (j + 0.35 * (i % 2)) / 14]);
  const skin = { ...body, spineMap: { panel: 1, style: 'areole', ribs: n, sites } };
  return [skin, ...ribs, ...top];
}

const station = (t) => (t < 0.8 ? (t * 0.903) / 0.8 : 0.903 + 0.097 * Math.sin((t - 0.8) * Math.PI * 2.5));
function column(p, k, source, r, n, main) {
  const path = p.f !== 'pipe' ? source : (t) => {
    const root = source(0.0), end = source(1.0);
    const bow = 0.61 * (1 - (1 - t) ** 3);
    return add(root, mul(sub(end, root), [bow, t, bow]));
  };
  const c = b.varied(p, k, p.base);
  const tuft = (t) => (main ? min(0.97, max(0.0, (t - 0.58) * 3.38)) : 0.06 * t ** 4);
  const joint = (t) => 0.926 - 0.272 * (main && t < 0.37 ? 0.0 : max(0.0, Math.cos(b.TAU * t * (main ? 4.65 : 1.27 + (2.19 * r) / p.w))) ** 3);
  const radius = (t) => r * (p.jointed ? joint(t) : 0.91 + 0.09 * Math.sin(Math.PI * t)) * Math.sqrt(max(0.0003, 1 - min(1.0, max(0.0, (t - 0.903) / 0.097)) ** 2));
  const skin = b.sweep(p, (t) => path(station(t)), (t) => radius(station(t)), c, {
    cols: p.ribs * (p.close ? 4 : 3), rows: p.close ? 46 : 29, minRows: p.stations, minCols: 9,
    sculpt: (pt, o, t, a, axis, u, v) => b.mix(o, pt, 1 - p.flute * (1 - Math.cos(p.ribs * a))),
    paint: (t, a, c, pos) => {
      const tone = p.lava ? b.mix(c, p.accent, tuft(t))
        : p.jointed ? mul(b.mix(p.bark, c, min(1.0, max(0.0, 2.9 * (pos[1] - 0.28)))), joint(station(t)))
        : p.f === 'wool' ? b.mix(c, p.straw, 0.18 + 0.46 * t ** 3) : c;
      return mul(tone, 0.81 + 0.24 * t + p.shade * Math.cos(p.ribs * a) + p.grain * Math.sin(16 * t + 3 * a) * Math.sin(7 * a - 41 * t));
    },
  });
  // The high flag bits carry the rib count for aligned distance rings.
  const body = p.aligned ? {
    ...skin, flags: skin.flags + 32768 * p.ribs,
    spineMap: { panel: 1, style: p.f === 'wool' || p.f === 'torch' ? 'wool' : 'areole', ribs: p.ribs, stations: n, rows: skin.rows },
  } : skin;
  const spines = p.f === 'wool' ? 5 : p.f === 'torch' ? 7 : p.close ? 4 : p.lava || p.jointed ? 1 : 0;
  const details = [];
  if (spines !== 0)
    for (let j = 1; j <= n - 1; j++)
      for (let i = 0; i <= p.ribs - 1; i++) {
        const row = Math.trunc(Math.floor(((j + 0.4 * (i % 2)) * body.rows) / n + 0.5));
        const pos = body.points[row * (body.cols + 1) + i * Math.trunc(body.cols / p.ribs)].p;
        const normal = m.unit(sub(pos, path(station(row / body.rows))));
        details.push(...areole(p.lava ? { ...p, straw: b.mix(p.straw, p.accent, tuft(row / body.rows)) } : p,
          k + 1 + 2 * spines * ((j - 1) * p.ribs + i), pos, normal, r * (p.spineScale ?? 0.195), spines));
      }
  const end = k + 1 + 2 * spines * (n - 1) * p.ribs;
  const head = p.f === 'cereus' ? { parts: flora.apples(p, end, body, r), k: end + 3 }
    : p.f === 'torch' ? { parts: flora.torch(p, end, body, r), k: end + 3 }
    : p.f === 'saguaro' && main ? { parts: p.flowering ? flora.saguaro(p, end) : [], k: end + 105 }
    : { parts: [], k: end };
  return { k: head.k, parts: [body, ...details, ...head.parts] };
}
export function grow(settings) {
  const f = settings.m.form;
  const p = {
    ...settings, f, w: settings.m.width, n: settings.m.count, woody: f === 'galapageia',
    lava: f === 'nesioticus', jointed: f === 'thouarsii', blue: f === 'pachycladus', brazil: ['mandacaru', 'pachycladus'].includes(f),
    ribs: f === 'pachycladus' ? 9 : ['mandacaru', 'cereus'].includes(f) ? 7 : 14,
    straw: m.linear(f === 'wool' ? '#eeeadd' : f === 'fishhook' ? '#9b4422' : '#eed499'),
  };
  const L = m.linear;
  if (f === 'pear') return prickly({ ...p, pear: true, base: L('#749346'), straw: L('#916437') });
  if (f === 'beavertail') return prickly({ ...p, base: L('#679048'), straw: L('#b78443') });
  if (f === 'galapageia') return prickly({ ...p, base: L('#738845'), straw: L('#664c2e') });
  if (f === 'fishhook') return barrel({ ...p, ivory: L('#ebcd98'), thin: 5, base: L('#60754a') });
  if (f === 'melocactus') return barrel({ ...p, floss: L('#f7e9d6'), straw: L('#cd9056'), thin: 3, accent: L('#a95432') });
  if (f === 'saguaro') return growth.columns({ ...p, flute: 0.104, grain: 0.094, shade: 0.25, stations: 14, thin: 3, base: L('#6f914e'), straw: L('#b6a47f') }, column);
  if (f === 'pipe') return growth.columns({ ...p, flute: 0.126, shade: 0.234, grain: 0.085, stations: 11, thin: 3, ribs: 12, spineScale: 0.347, base: L('#507344'), straw: L('#845c40') }, column);
  if (f === 'cereus') return growth.columns({ ...p, flute: 0.195, shade: 0.312, grain: 0.082, stations: 11, thin: 3, spineScale: 0.38, straw: L('#8a644c'), base: L('#728f74') }, column);
  if (f === 'wool') return growth.columns({ ...p, flute: 0.093, shade: 0.172, grain: 0.13, stations: 11, thin: 3, spineScale: 0.58, base: L('#919e7b') }, column);
  if (f === 'torch') return growth.columns({ ...p, flute: 0.06, shade: 0.11, grain: 0.1, stations: 11, thin: 3, spineScale: 0.48, base: L('#b4ba9d'), straw: L('#f4eedb'), accent: L('#d52660') }, column);
  if (f === 'mandacaru') return growth.columns({ ...p, flute: 0.209, shade: 0.29, grain: 0.088, stations: 11, thin: 3, ribs: 6, spineScale: 0.42, base: L('#467445'), straw: L('#ae9873') }, column);
  if (f === 'pachycladus') return growth.columns({ ...p, flute: 0.131, shade: 0.23, grain: 0.077, stations: 11, thin: 3, spineScale: 0.41, base: L('#6698b3'), straw: L('#efd695') }, column);
  if (f === 'thouarsii') return growth.columns({ ...p, flute: 0.093, shade: 0.241, grain: 0.128, stations: 12, thin: 3, spineScale: 0.58, base: L('#75804a'), straw: L('#cd9155'), bark: L('#685547') }, column);
  if (f === 'nesioticus') return growth.columns({ ...p, flute: 0.052, shade: 0.093, grain: 0.093, stations: 11, thin: 3, spineScale: 0.42, base: L('#535454'), straw: L('#d1ccbd'), accent: L('#e19032') }, column);
  throw new Error('Unknown transferred cactus ' + f);
}
