// Browser benchmark. Time the page or UI event through a completed L0 draw.
// Use SITE to compare builds, FIREFOX_BIN to select Firefox instead of Chrome.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const puppeteer = createRequire(import.meta.url)('puppeteer');
const browser = await puppeteer.launch(process.env.FIREFOX_BIN
  ? { browser: 'firefox', executablePath: process.env.FIREFOX_BIN, headless: true, extraPrefsFirefox: { 'webgl.force-enabled': true } }
  : { headless: true, args: process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setViewport({ width: 1420, height: 845, deviceScaleFactor: 2 });
  const site = process.env.SITE || 'http://127.0.0.1:8080/';
  await page.goto(site + '#african-marigold&bloomStage=100', { waitUntil: 'domcontentloaded' });
  console.log(await browser.version());
  for (const edit of ['load', '0', '100', '200', '300', '100', 'color', 'leafSize', 'size', 'opening', 'reset', 'seed', 'height', 'spread']) {
    const result = await page.evaluate(async edit => {
      const el = selector => document.querySelector(selector);
      const start = edit === 'load' ? 0 : performance.now();
      const previous = window.polyflora?.state.model;
      if (edit === 'reset') el('#reset').click();
      else if (Number.isFinite(+edit)) el('[data-stage="' + edit + '"]').click();
      else if (edit !== 'load') {
        const control = el('#c-' + edit);
        if (+control.value >= +control.max) control.stepDown();
        else control.stepUp();
        control.dispatchEvent(new Event('change', { bubbles: true }));
      }
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
      while (!window.polyflora?.state.model || (edit !== 'load' && polyflora.state.model === previous) ||
             el('#export-glb').disabled || polyflora.stage.dirty) {
        if (el('#status.warn') || performance.now() - start > 30000) throw Error(edit + ' failed ' + el('#status').textContent);
        await frame();
      }
      await frame();
      const { stage, state } = polyflora;
      stage.renderer.getContext().finish();
      const elapsed = Math.round(performance.now() - start);
      return { elapsed, generation: Math.round(state.model.ms), level: stage.level, triangles: state.model.triangles,
        stage: state.model.settings.bloomStage, atlas: state.model.atlas.size, id: state.shown };
    }, edit);
    assert.equal(result.id, 'african-marigold');
    assert.equal(result.level, 0);
    assert.equal(result.atlas, 128);
    if (Number.isFinite(+edit)) assert.equal(result.stage, +edit);
    if (['load', 'reset', '100'].includes(edit)) assert.equal(result.triangles, 2014264);
    console.log(edit, result.elapsed, 'ms to frame,', result.generation, 'ms generation,', result.triangles, 'triangles');
  }
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
