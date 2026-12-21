// Run with tools/serve.mjs. Check the low orbit after a large right-drag.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const puppeteer = createRequire(import.meta.url)('puppeteer');
const base = process.env.SITE ?? 'http://127.0.0.1:' + (process.env.PORT ?? 8080) + '/';
const args = process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader'];
const browser = await puppeteer.launch({ headless: true, args });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const ready = id => page.waitForSelector('html[data-ready="' + id + '"]', { timeout: 60000 });
  await page.goto(base + 'garden.html#ribbon');
  for (const id of ['ribbon', 'island', 'walk']) {
    if (id !== 'ribbon') await page.click('#tabs [href="#' + id + '"]');
    await ready(id);
    for (const width of [360, 1200]) {
      await page.setViewport({ width, height: 720 });
      assert(await page.$eval('#orbit-tip', tip => {
        const r = tip.getBoundingClientRect(), key = document.querySelector('#key').getBoundingClientRect();
        return tip.textContent === 'Drag to orbit, scroll to zoom' && r.right === innerWidth - 12 &&
          r.bottom === innerHeight - 12 && (r.left > key.right || r.top > key.bottom) &&
          document.elementFromPoint(r.left + 5, r.top + 5).id === 'view';
      }), 'Tip must be visible and pass drags through to the canvas');
    }
    await page.evaluate(() => { garden.controls.enableDamping = false; });
    await page.mouse.move(600, 640);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(600, 100, { steps: 4 });
    await page.mouse.up({ button: 'right' });
    const clearance = await page.evaluate(async () => {
      const { Vector3, Raycaster } = await import('three');
      const { controls, shown } = garden, p = controls.object.position;
      p.copy(controls.target);
      p.z -= controls.maxDistance;
      p.y -= 2;
      controls.update();
      const turf = shown.scene.getObjectByName('turf');
      const ray = new Raycaster(new Vector3(p.x, 10, p.z), new Vector3(0, -1, 0));
      return p.y - (turf ? ray.intersectObject(turf)[0]?.point.y ?? 0 : 0);
    });
    assert(clearance > .05, id + ' camera must stay above the ground');
  }
  await page.goto(base + 'garden.html?capture#walk');
  await ready('walk');
  assert(await page.$eval('#orbit-tip', el => !el.offsetWidth));
  assert.deepEqual(errors, []);
  console.log('PASS garden camera limits, desktop and mobile tips, and capture mode');
} finally { await browser.close(); }
