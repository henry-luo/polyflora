// PolyFlora for Node: search the flora library, grow models and export them
// as GLB or PNG. The generator modules themselves (compose.js and below)
// also run in the browser; import them from polyflora/src/... there.
import { makeRecipe } from './node/recipe.js';
import { grow, toGLB } from './node/glb.js';
import { Renderer } from './node/render.js';

export { list, query, suggest, find, info, groups, families } from './library.js';
export * as compose from './compose.js';
export { makeRecipe, hashOf, fileName, STAGES } from './node/recipe.js';
export { grow, toGLB, startThreads, stopThreads, MAX_THREADS } from './node/glb.js';
export { Renderer, VIEWS } from './node/render.js';
export { findBrowser } from './node/chrome.js';
export { serve } from './node/server.js';

/**
 * Grow a preset ID, recipe object or recipe file and return a GLB in
 * metres. Options: level (0–3), baked, and the recipe changes of
 * makeRecipe (set, seed, stage, tint, standalone, textures, resolution).
 * Level 3, a billboard, is drawn in a headless browser.
 */
export async function exportGLB(target, { level = 0, baked = false, browser = null, ...changes } = {}) {
  const recipe = makeRecipe(target, changes);
  if (level !== 3) return toGLB(grow(recipe, { level }), { level, baked });
  const renderer = await Renderer.open({ browser });
  try {
    return new Uint8Array((await renderer.render(recipe, { format: 'glb', level })).bytes);
  } finally {
    await renderer.close();
  }
}

/**
 * Render a preset ID, recipe object or recipe file as a PNG in a headless
 * browser. Options: width, height, background, lighting, view, ground,
 * level, browser, and the recipe changes of makeRecipe. Render several
 * models with one Renderer to start the browser only once.
 */
export async function exportPNG(target, { width, height, background, lighting, view, ground, level, browser = null, ...changes } = {}) {
  const recipe = makeRecipe(target, changes);
  const renderer = await Renderer.open({ browser });
  try {
    return (await renderer.render(recipe, { format: 'png', width, height, background, lighting, view, ground, level })).bytes;
  } finally {
    await renderer.close();
  }
}
