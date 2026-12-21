// Port of the landscape path of garden/bed.ls. Garden coordinates are
// metres. +Z is the near edge on the plan. A marker denotes a crown, a
// flowering shoot of a shrub or a rock footprint. PolyFlora ports the three
// landscapes, studies 4 to 6; the four small studies before them are not
// ported, and their slots stay empty so the study numbers match.
import * as landscapes from './landscapes.js';

export const STUDIES = [null, null, null, null, ...landscapes.STUDIES];
export const record = (doc) => STUDIES[doc.study];
export const spec = (doc, id) => record(doc).palette.filter((sp) => sp.id === id)[0];
export const inside = (doc, p) => (doc.study >= 4 ? landscapes.inside(doc, p)
  : Math.abs(p.x) + p.r <= doc.width * 0.5 && Math.abs(p.z) + p.r <= doc.depth * 0.5);
export const apart = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 >= (a.r + b.r) ** 2;
export const counts = (doc) => record(doc).palette.map((sp) => doc.items.filter((p) => p.id === sp.id).length);

export function sow(doc) {
  const pins = doc.items.filter((p) => p.pinned);
  if (doc.study < 4) throw new Error('garden: only the landscapes (studies 4 to 6) are ported');
  const trials = landscapes.trials(doc);
  const result = trials.reduce((placed, p) =>
    (inside(doc, p) && placed.every((q) => p.key !== q.key && apart(p, q)) ? [...placed, p] : placed), pins);
  return { ...doc, items: result };
}
export function create(index, seed) {
  const study = STUDIES[index];
  return sow({ version: 1, study: index, seed, width: study.width, depth: study.depth,
    light: study.light, cover: study.cover, growth: 100, items: [], next: 1, stoneMode: 'auto' });
}
