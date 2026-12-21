// Run alongside tools/serve.mjs. Set FIREFOX_BIN to a desktop Firefox
// executable to use that browser instead of Puppeteer's Chrome.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const puppeteer = createRequire(import.meta.url)('puppeteer');
const browser = await puppeteer.launch(process.env.FIREFOX_BIN
  ? { browser: 'firefox', executablePath: process.env.FIREFOX_BIN, headless: true, extraPrefsFirefox: { 'webgl.force-enabled': true } }
  : { headless: true, args: process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const site = process.env.SITE || `http://127.0.0.1:${process.env.PORT || 8080}/`;
  await page.goto(site + '#rose', { waitUntil: 'domcontentloaded' });
  const ready = async id => {
    await page.waitForFunction(expected => window.polyflora?.state.shown === expected &&
      document.querySelector('#overlay').hidden && !document.querySelector('#export-glb').disabled, {}, id);
    return page.evaluate(async () => {
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const { stage, state } = polyflora;
      const triangles = stage.root.children.reduce((n, m) => n + m.geometry.index.count / 3 * m.count, 0);
      return [state.id, location.hash, stage.level, triangles, document.querySelector('#status').textContent];
    });
  };
  const select = id => page.click('li[data-id="' + id + '"]');
  const rose = await ready('rose');
  await select('phlox');
  const phlox = await ready('phlox');
  assert.equal(phlox[2], 0);
  assert.ok(phlox[3] > 0 && phlox[3] !== rose[3]);
  await select('rose');
  assert.deepEqual(await ready('rose'), rose);

  // Cancel two real in-flight requests without waiting for the fitter.
  await page.evaluate(() => {
    for (const id of ['lavender', 'phlox', 'iris']) document.querySelector('li[data-id="' + id + '"]').click();
  });
  await ready('iris');
  await select('rose');
  assert.deepEqual(await ready('rose'), rose);
  if (process.argv.includes('--stall')) {
    // Lose one request to the already running worker. The viewer should
    // replace it and finish the very same recipe without another click.
    await page.evaluate(() => {
      const post = Worker.prototype.postMessage;
      Worker.prototype.postMessage = function (message, ...args) {
        if (message.recipe?.plant?.id === 'phlox') {
          Worker.prototype.postMessage = post;
          return;
        }
        return post.call(this, message, ...args);
      };
    });
    await select('phlox');
    assert.deepEqual(await ready('phlox'), phlox);
    assert.equal(await page.evaluate(() => polyflora.state.model.threads), 1);
    await select('rose');
    assert.deepEqual(await ready('rose'), rose);
  }
  assert.deepEqual(errors, []);
  console.log('PASS', await browser.version(), 'rose → phlox → rose, rapid selection' +
    (process.argv.includes('--stall') ? ', lost request and recovery' : ''));
} finally { await browser.close(); }
