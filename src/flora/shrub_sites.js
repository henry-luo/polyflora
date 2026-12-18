// Port of home_flora/shrub_sites.ls. Plant2's single-flower and protea
// heads emit adjacent petals on the same terminal shoot. The first source
// slot names the complete head. Never infer these groups on arbitrary
// hosts or from a thinned buffer.
import * as a from '../plant2/attachments.js';
import * as tr from '../lambda/scene/transform.js';
import * as bot from '../botany/mesh.js';
import * as g from './geometry.js';
import { add, sub, mul } from '../lambda/core.js';

function head(host, rows, b) {
  const q = rows[0];
  const line = host.structure.axes[q.parent].line;
  const tip = q.fraction === 1 || b.flora === 'banksia' ? line[line.length - 1] : bot.at(line, q.fraction);
  const outward = bot.unit(sub(line[line.length - 1], line[line.length - 2]));
  const axis = b.pendant ? bot.unit(sub(mul(outward, 0.19), bot.UP)) : bot.unit(add(mul(outward, 0.66), bot.UP));
  const quat = axis[1] < -0.99999 ? [1.0, 0.0, 0.0, 0.0] : tr.quaternion_normalize([axis[2], 0.0, 0.0 - axis[0], 1.0 + axis[1]]);
  const roll = tr.quaternion_axis_angle(bot.UP, g.TAU * g.random(q.slot));
  return { ...q, frame: { ...q.frame, position: tip, quaternion: tr.quaternion_multiply(quat, roll) },
    members: rows.map((item) => item.slot), ranges: rows.flatMap((item) => item.ranges) };
}
export function sites(host, b, ids) {
  const cards = a.sites(host, { role: b.role });
  // A forsythia shoot and a hanging laburnum each carry several
  // independent blooms. Use the growth fraction to separate their bases.
  const starts = [];
  cards.forEach((q, i) => {
    if (i === 0 || cards[i - 1].parent !== q.parent || (b.flora !== 'banksia' && cards[i - 1].fraction !== q.fraction) || cards[i - 1].slot + 1 !== q.slot)
      starts.push(i);
  });
  const stops = [...starts, cards.length];
  return starts.flatMap((i, j) => {
    const q = cards[i], end = stops[j + 1];
    return (ids == null || ids.includes(q.slot)) && (b.cards === 0 || end - i === b.cards) ? [head(host, cards.slice(i, end), b)] : [];
  });
}
// Plant2 thins individual cards. A surviving petal still represents the
// same flower, even when its first card was dropped. Retain the original
// head ID and replace every surviving member together, otherwise partial
// native heads can reappear inside their neighbours.
export function survivors(host, b, mounted) {
  const byId = new Map(a.sites(host, { role: b.role }).map((card) => [String(card.slot), card]));
  return mounted.clusters.flatMap((cluster) => {
    const members = cluster.members.filter((id) => byId.get(String(id)) != null);
    if (members.length === 0) return [];
    const site = byId.get(String(members[0]));
    return [{ ...site, slot: cluster.slot, frame: { ...site.frame, position: cluster.tip }, members }];
  });
}
export function replace(host, sites, groups) {
  const placed = a.replace(host, { role: 'flower', slots: sites.flatMap((q) => q.members), groups });
  return { ...placed, mounted: { slots: sites.map((q) => q.slot), links: sites.map((q) => [q.slot, q.parent, q.fraction]),
    clusters: sites.map((q) => ({ slot: q.slot, members: q.members, tip: q.frame.position })) } };
}
