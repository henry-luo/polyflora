// Port of the element constructors of Lambda's lmd/package/scene.ls that
// the garden landscapes use. An element is a plain object in the shape of
// Lambda's JSON: {$: tag, ...attributes, _: children}. Null children are
// dropped, and an element without children has no `_`.
export function element(tag, attributes = {}, children = []) {
  const kept = children.filter((c) => c != null);
  return kept.length ? { $: tag, ...attributes, _: kept } : { $: tag, ...attributes };
}
export const geometry = (positions, options = {}) => element('geometry', { type: 'buffer', positions, ...options });
export const material = (kind = 'basic', options = {}) =>
  element('material', { type: kind, color: '#ffffff', opacity: 1.0, ...options });
export const texture = (source, options = {}) => element('texture', { src: source, ...options });
