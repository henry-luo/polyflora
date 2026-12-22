// PolyWorld's Plant inflorescence.ls. Points in metres, Y up.
import { add, cross, times, unit } from '../lambda/scene/camera.js';
const up = [0, 1, 0], deg = Math.PI / 180;
const radial = a => [Math.cos(a), 0, Math.sin(a)];
export const tilt = (a, t) => add(times(radial(a), Math.sin(t)), [0, Math.cos(t), 0]);
const lerp = (a, b, t) => a + t * (b - a);
const at = (p, a, t) => ({
  direction: tilt(a, lerp(p.angleBottom, p.angleTop, t) * deg),
  length: lerp(p.lengthBottom, p.lengthTop, t), scale: lerp(p.sizeBottom, p.sizeTop, t),
});

export function layout(origin, pattern, axis, count, yaw, step, width, depth, ratio, p, singleTilt, budget = 120, level = 0) {
  const top = add(origin, times(up, axis)), stems = [], blooms = [];
  const branch = (from, to, width) => stems.push({ from, to, width });
  const sub = { ...p, lengthBottom: p.lengthBottom * ratio, lengthTop: p.lengthTop * ratio };
  if (pattern === 0) {
    blooms.push({ at: origin, angle: yaw, direction: tilt(yaw, singleTilt * deg), scale: 1 });
  } else if (pattern === 5 || pattern === 6) {
    const fork = add(origin, times(up, axis * .45));
    branch(origin, fork, width);
    branch(fork, top, width * .83);
    blooms.push({ at: top, angle: yaw, direction: up, scale: at(p, yaw, level).scale });
    if (depth > 0) for (const extra of pattern === 5 ? [Math.PI, 0] : [0]) {
      const local = at(p, yaw + extra, level), joint = add(fork, times(local.direction, local.length));
      branch(fork, joint, width * .68);
      const child = layout(joint, pattern, axis * ratio, count, yaw + step, step, width * .65, depth - 1,
        ratio, sub, 0, budget, level + (1 - level) / depth);
      stems.push(...child.stems);
      blooms.push(...child.blooms);
    }
  } else {
    const umbel = pattern === 3 || pattern === 8, spike = pattern === 2, corymb = pattern === 4;
    const whorl = spike ? p.spikeWhorl ?? 1 : 1, groups = Math.ceil(count / whorl);
    branch(origin, top, width);
    for (let i = 0; i < count; i++) {
      const k = Math.floor(i / whorl), angle = yaw + k * step + (i % whorl) * 2 * Math.PI / whorl;
      const u = corymb ? (i + .5) / count : k / Math.max(1, groups - 1);
      const { length, direction, scale } = at(p, angle, u);
      const from = umbel ? top : add(origin, times(up, axis * (corymb ? .14 + .82 * u : .12 + .88 * u)));
      const reach = Math.max(.002, length * Math.sqrt(1 - direction[1] ** 2));
      const to = corymb ? add(top, times(radial(angle), reach))
        : add(from, spike ? times(radial(angle), width * .35) : times(direction, length));
      if (!spike) branch(from, to, width * (umbel ? p.rayWidth ?? .39 : corymb ? .55 : .54));
      blooms.push({ at: to, angle, direction: corymb ? unit(add(up, times(direction, .28))) : direction, scale });
    }
    if (pattern >= 7 && depth > 1) {
      const cap = Math.max(2, Math.floor(budget / count));
      const target = umbel ? Math.max(4, Math.floor(count * .75)) : Math.max(3, Math.floor(count / 2));
      const n = Math.min(target, depth === 2 ? cap : Math.floor(Math.sqrt(cap)));
      for (const b of blooms.splice(0)) {
        const child = layout([0, 0, 0], pattern, axis * ratio * .65, n, b.angle, step, width * .55, depth - 1, ratio, sub, 0, cap);
        const y = unit(add(up, times(b.direction, .82))), z = unit(cross([1, 0, 0], y)), x = cross(y, z);
        const rotate = v => add(add(times(x, v[0]), times(y, v[1])), times(z, v[2]));
        const point = v => add(b.at, rotate(v));
        for (const st of child.stems) branch(point(st.from), point(st.to), st.width);
        for (const q of child.blooms) blooms.push({ ...q, at: point(q.at), direction: rotate(q.direction), scale: q.scale * b.scale * .76 });
      }
    }
  }
  return { stems, blooms };
}
