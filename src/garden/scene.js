// Port of the landscape path of garden/scene.ls: the three supplied
// landscapes (studies 4 to 6) as a scene element tree. These studies place
// no stones and no underplanting, so the rock and grass modules that the
// small studies use are not ported. camera_pos and orbit_rotation follow
// studio/mod_stage.ls.
import * as bedding from '../flora/bedding.js';
import * as site from './site.js';
import * as bed from './bed.js';
import * as s from '../lambda/scene.js';
// The plant viewer may have cached the pre-garden module without matrix().
import * as tr from '../lambda/scene/transform.js?v=d327f65';
import { or, max, min, idiv, range } from '../lambda/core.js';

// The standalone gardens bundle Plant's horizon and the ground maps under one root.
export const ASSETS = 'assets';
const SHADOW = { 'cast-shadow': true, 'receive-shadow': true };
export const camera_pos = (o) => [o.target[0] + o.dist * Math.sin(o.polar) * Math.sin(o.yaw), o.target[1] + o.dist * Math.cos(o.polar),
  o.target[2] + o.dist * Math.sin(o.polar) * Math.cos(o.yaw)];
export const orbit_rotation = (o) => tr.quaternion_multiply(tr.quaternion_axis_angle([0.0, 1.0, 0.0], o.yaw),
  tr.quaternion_axis_angle([1.0, 0.0, 0.0], o.polar - Math.PI / 2.0));
export function orbit(doc, i) {
  const fixed = doc.study >= 4;
  if (!fixed) throw new Error('garden: only the landscapes (studies 4 to 6) are ported');
  const focus = bed.record(doc).focus;
  const dist = (max(doc.width, doc.depth) * 0.59) / Math.tan((focus.fov * Math.PI) / 360.0);
  const target = focus.target;
  const eye = i === 1 ? { ...focus, target: [target[0], target[1] * doc.growth * 0.01, target[2]] }
    : i >= 2 ? { yaw: 0.0, polar: 0.0, dist, target: [0.0, 0.0, 0.0] }
      : { yaw: 0.22, polar: 1.03, dist, target: [0.0, 0.205, 0.0] };
  return { ...eye, lo: 0.16, hi: fixed ? 18.0 : 9.0, fov: focus.fov, polar_max: 1.52 };
}
const maps = (prefix, source) =>
  ['albedo', 'normal', 'roughness'].map((channel) =>
    s.texture(ASSETS + '/ground/' + source + '_' + channel + '.png',
      { id: prefix + channel, 'wrap-s': 10497, 'wrap-t': 10497, 'min-filter': 9987,
        'color-space': channel === 'albedo' ? 'srgb' : 'linear' }));
// Hosts supplying their own soil can reuse the planting without a second floor.
export const planting_textures = () =>
  [...maps('stone', 'rock'), s.texture(ASSETS + '/leaves/grass_tuft.png', { id: 'blades', 'min-filter': 9987 })];
const finish = (prefix, tint) =>
  s.material('standard', { color: tint, texture: prefix + 'albedo', 'normal-texture': prefix + 'normal',
    'metal-rough-texture': prefix + 'roughness', metalness: 0.0, roughness: 1.0 });

const plane = (id, x, z, h, tiles, tint) =>
  s.element('mesh', { id, position: [0.0, h, 0.0], 'receive-shadow': true }, [
    s.geometry([-x, 0.0, z, x, 0.0, z, x, 0.0, -z, -x, 0.0, -z],
      { normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], indices: [0, 1, 2, 0, 2, 3],
        uvs: [0, 0, x * tiles, 0, x * tiles, z * tiles, 0, z * tiles] }),
    finish(id, tint)]);

// Each native draw accepts 16384 instances. Split large leaf sets at
// whole-crown boundaries so editing a dense drift cannot overflow it.
const batches = (groups, n) =>
  groups.flatMap((part) => {
    const step = idiv(16384, part.matrices.length);
    return range(0, idiv(n - 1, step)).map((j) => ({ ...part, batch: j, step }));
  });

// Preserve Flora's millimetre poses within one scaled group. Scaling each
// tiny organ to metres directly can trip Radiant's determinant threshold.
function flowers(plan, model) {
  const bases = plan.items.filter((p) => p.id === model.id).map((p) => {
    const k = p.size * plan.growth * 0.01;
    return tr.matrix([p.x * 1000.0, or(p.soilY, 0.0) * 1000.0 - 2.0, p.z * 1000.0], [0.0, p.yaw, 0.0], [k, k, k]);
  });
  return batches(model.groups, bases.length).map((g, i) => {
    const m = g.mesh;
    const tint = g.kind === 'collar' ? '#ffff91' : '#ffffff';
    const instances = [];
    for (const b of bases.slice(g.batch * g.step, min(bases.length, (g.batch + 1) * g.step)))
      for (const a of g.matrices) instances.push(tr.multiply(b, a));
    return s.element('mesh', { id: model.id + '-' + String(i), ...SHADOW, instances }, [
      s.geometry(m.positions, { normals: m.normals, colors: m.colors, indices: m.indices }),
      s.material('standard', { color: tint, roughness: or(g.roughness, 0.84), metalness: 0.0, side: 'double', foliage: 0.12 })]);
  });
}

// The landscapes' organ meshes come from Flora's bedding forms.
const generate = (plan, sp) => ({ id: sp.id, groups: bedding.groups(sp, plan.seed) });
export function build(source) {
  const plan = source;
  const models = bed.record(plan).palette.filter((sp) => sp.id !== 'stone' && plan.items.some((p) => p.id === sp.id))
    .map((sp) => generate(plan, sp));
  const planting = s.element('group', { id: 'planting' }, [
    s.element('group', { id: 'flora', scale: [0.001, 0.001, 0.001] }, models.flatMap((model) => flowers(plan, model)))]);
  return { plan, models, rockMaps: [], content: planting, site: site.build(bed.record(plan)) };
}
const lens = (w, h) => (w >= 1.35 * h ? 35.0
  : min(100.0, (360.0 / Math.PI) * Math.atan2(Math.tan((Math.PI * 35.0) / 360.0) * 1.35 * h, w)));
// Parallel to the soil, the top-down camera maps metres to a constant
// number of pixels across the plane. The large plan uses the same lens.
export const field = (eye, w, h) =>
  eye.fov == null ? lens(w, h) : w >= h ? eye.fov
    : min(104.0, (360.0 / Math.PI) * Math.atan2(Math.tan((eye.fov * Math.PI) / 360.0) * h, w));
export function display(built, eye, w, h) {
  const doc = built.plan;
  const light = doc.light;
  const shade = light === 1;
  const dusk = light === 2;
  const dry = doc.study === 3;
  const fixed = doc.study >= 4;
  return s.element('scene', { id: 'bed', camera: 'camera', width: w, height: h, style: 'display:block;touch-action:none',
    background: fixed ? '#98c7f1' : '#d6e1de', 'tone-mapping': 'aces', exposure: doc.study === 1 ? 0.87 : shade || dry ? 0.75 : 0.87 }, [
    s.element('group', { id: 'orbit', position: camera_pos(eye), quaternion: orbit_rotation(eye) }, [
      s.element('camera', { id: 'camera', type: 'perspective', fov: field(eye, w, h), near: 0.015, far: fixed ? 70.0 : 32.0 })]),
    s.element('fog', { type: 'linear', color: '#d6e1de', near: fixed ? 24.0 : 6.5, far: fixed ? 57.0 : 18.0 }),
    s.element('light', { type: 'hemisphere', color: '#edf5ff', 'ground-color': '#ac986a',
      intensity: doc.study === 1 ? 1.12 : shade ? 0.92 : dry ? 0.6 : 0.94 }),
    s.element('light', { type: 'directional', position: dusk ? [4.2, 1.9, -1.6] : [-3.5, 4.4, 1.6], target: [0.0, 0.0, 0.0],
      color: dusk ? '#ffbd79' : shade ? '#fffefa' : '#fff0cd', intensity: shade ? 0.96 : dusk ? 2.54 : 1.73,
      'cast-shadow': true, 'shadow-map-size': 2048, 'shadow-extent': max(doc.width, doc.depth) * 0.7,
      'shadow-bias': -0.00014, 'shadow-normal-bias': 0.0007 }),
    s.element('light', { type: 'directional', color: '#fffde7', intensity: dry ? 1.52 : 0.66, position: [1.0, 2.0, -3.0], target: [0.0, 0.0, 0.0] }),
    s.element('resources', {}, [...(fixed ? site.resources(ASSETS) : []), ...built.rockMaps,
      ...maps('soil', 'desert_ground'), ...maps('lawn', 'grass'), ...planting_textures()]),
    doc.study === 5 ? s.element('mesh', { id: 'drive', 'receive-shadow': true }, [
      s.geometry([-20, -0.006, 12, 20, -0.006, 12, 20, -0.006, -20, -20, -0.006, -20],
        { normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], indices: [0, 1, 2, 0, 2, 3], uvs: [0, 0, 64, 0, 64, 51, 0, 51] }),
      s.material('standard', { texture: 'stonealbedo', color: '#a4a6b9', roughness: 0.99 })])
      : doc.study === 6 ? site.lawn()
        : doc.study === 4 ? plane('lawn', 38.0, 38.0, -0.008, 0.98, '#d9d287')
          : plane('lawn', 18.0, 18.0, -0.002, 1.7, dry ? '#221b18' : '#819171'),
    fixed ? built.site : plane('soil', doc.width * 0.5, doc.depth * 0.5, 0.0, 3.0, dry ? '#463732' : '#534237'),
    built.content]);
}
