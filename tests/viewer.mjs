// Optional browser check. Run alongside tools/serve.mjs. With --all,
// decode every preview and check for empty images and opaque backgrounds.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const puppeteer = createRequire(import.meta.url)('puppeteer');
const args = process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader'];
const browser = await puppeteer.launch({ headless: true, args });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  await page.setViewport({ width: 1240, height: 760 });
  // Exercise the real Share and Download handlers without changing the
  // system clipboard or writing into the user's Downloads folder.
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.link = text; } } });
    window.files = {};
    HTMLAnchorElement.prototype.click = async function () {
      window.files[this.download] = await (await fetch(this.href)).blob();
    };
  });
  const site = process.env.SITE || `http://127.0.0.1:${process.env.PORT || 8080}/`;
  const offline = site.startsWith('file:');
  const publicSite = 'https://henry-luo.github.io/polyflora/';
  if (offline) {
    await page.setOfflineMode(true);
    page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
  }
  await page.goto(site + '#rose&stems=5&tint=dc3258&resolution=64');
  await page.waitForFunction(() => window.polyflora?.state.model && !document.querySelector('#export-glb').disabled);
  assert.deepEqual(await page.evaluate(() => {
    const { stage, state } = polyflora;
    return [stage.level, stage.studio.visible, stage.sun.intensity, stage.hemi.intensity, state.model.atlas.size];
  }), [0, true, 1.65, 2.35, 64]);
  if (offline) {
    assert.equal(await page.$eval('#wiki-link', a => a.href), publicSite + 'doc/wiki/rose.html');
    assert.equal(await page.$eval('[aria-label="Garden demos"]', a => a.href), publicSite + 'garden.html');
    assert.equal(await page.evaluate(() => polyflora.state.model.threads), 1);
  } else {
    // Check the generated article without loading its photos or embedded model.
    const wiki = await page.$eval('#wiki-link', async link => {
      const html = await (await fetch(link.href)).text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const editor = doc.querySelector('.editor-link');
      return [link.textContent.trim(), link.pathname.split('/').pop(),
        editor.textContent.trim(), new URL(editor.getAttribute('href'), link.href).hash];
    });
    assert.deepEqual(wiki, ['Wiki', 'rose.html', '3D editor', '#rose']);
  }
  await page.click('#share');
  assert.equal(await page.evaluate(() => window.link), offline ? publicSite + new URL(page.url()).hash : page.url());
  assert.match(page.url(), /stems=5&tint=dc3258&resolution=64/);
  await page.click('#more');
  // The transient Share confirmation must not obscure the first option.
  assert.ok(await page.$eval('#export-baked', button => {
    const r = button.getBoundingClientRect();
    return button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  }), 'Baked GLB must be clickable immediately after Share');
  await page.keyboard.press('Escape');
  assert.equal(await page.$eval('#downloads', el => el.hidden), true);

  const pose = () => page.evaluate(() => {
    const { camera, controls } = polyflora.stage;
    return [...camera.position.toArray(), ...controls.target.toArray()];
  });
  const initial = await pose();
  const counts = [];
  for (const level of [0, 1, 2]) {
    await page.click('[data-level="' + level + '"]');
    assert.deepEqual(await pose(), initial);
    counts.push(await page.evaluate(() => polyflora.stage.root.children.reduce((n, m) => n + m.geometry.index.count * m.count / 3, 0)));
  }
  assert.ok(counts[0] > counts[1] && counts[1] > counts[2]);
  // Changing the life stage should regrow the specimen with the same
  // recipe, detail level and camera. The zero-valued bud must survive Share.
  const selectedStage = () => page.$eval('#life-stage [aria-pressed=true]', b => b.textContent.trim());
  const waitForStage = tick => page.waitForFunction(t => polyflora.state.model.settings.bloomStage === t &&
    !document.querySelector('#export-glb').disabled, {}, tick);
  assert.equal(await selectedStage(), 'Bloom');
  await page.click('[data-stage="0"] svg');
  await waitForStage(0);
  assert.equal(await selectedStage(), 'Bud');
  assert.ok(await page.evaluate(() => polyflora.state.model.heads.every(h => h.stage === 'bud')));
  await page.click('#share');
  const budLink = await page.evaluate(() => window.link);
  assert.match(budLink, /stems=5&bloomStage=0&tint=dc3258&resolution=64/);
  await page.click('[data-stage="200"]');
  await waitForStage(200);
  assert.equal(await selectedStage(), 'Fruit');
  assert.ok(await page.evaluate(() => polyflora.state.model.groups.some(g => g.kind === 'fruit-hip')));
  await page.click('[data-stage="300"]');
  await waitForStage(300);
  assert.equal(await selectedStage(), 'Wither');
  assert.equal(await page.evaluate(() => polyflora.stage.level), 2);
  assert.deepEqual(await pose(), initial);
  await page.click('[data-stage="100"]');
  await waitForStage(100);
  await page.click('#focus');
  assert.notDeepEqual(await pose(), initial);
  await page.click('#frame');
  await page.click('[data-level="3"]');
  await page.click('#ground');
  // A camera-facing card with a stale texture would move the shadow alone.
  await page.evaluate(() => { polyflora.stage.controls.enableDamping = false; });
  async function image() {
    return page.evaluate(async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const stage = polyflora.stage;
      if (stage.root.visible || stage.billboard.geometry.index.count !== 6) throw Error('Expected a billboard');
      return stage.renderer.domElement.toDataURL();
    });
  }
  const views = [await image()];
  await page.mouse.move(510, 345);
  await page.mouse.down();
  await page.mouse.move(665, 345, { steps: 4 });
  views.push(await image());
  await page.mouse.move(665, 440, { steps: 4 });
  await page.mouse.up();
  views.push(await image());
  assert.equal(new Set(views).size, 3, 'The plant should change from the front, side and above');
  await page.click('#export-glb');
  await page.waitForFunction(() => Object.keys(window.files).some(name => name.endsWith('-L3.glb')));
  assert.deepEqual(await page.evaluate(async () => {
    const bytes = await Object.values(window.files)[0].arrayBuffer();
    const header = new DataView(bytes);
    const json = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, header.getUint32(12, true))));
    return [header.getUint32(0, true), json.accessors[json.meshes[0].primitives[0].indices].count, json.images.length];
  }), [0x46546c67, 6, 1]);
  await page.click('#more');
  await page.click('#export-recipe');
  await page.waitForFunction(() => Object.keys(window.files).some(name => name.endsWith('.json')));
  assert.deepEqual(await page.evaluate(async () => JSON.parse(await Object.values(window.files)[1].text())),
    await page.evaluate(() => polyflora.recipe()));

  await page.goto(offline ? site + new URL(budLink).hash : budLink);
  await waitForStage(0);
  assert.equal(await selectedStage(), 'Bud');
  await page.click('#reset');
  await waitForStage(100);
  assert.equal(await selectedStage(), 'Bloom');
  assert.equal(page.url(), site + '#rose&resolution=64');

  await page.type('#search', '月季');
  assert.ok(await page.$eval('#presets li[data-id="rose"]', li => !li.hidden));
  await page.click('#search', { clickCount: 3 });
  await page.keyboard.press('Backspace');
  await page.select('#group', 'Cones');
  await page.type('#search', 'Pinus pinea');
  await page.click('#presets li[data-id="cone-26"] img');
  await page.waitForFunction(() => polyflora.state.shown === 'cone-26');
  assert.equal(await page.evaluate(() => polyflora.stage.level), 0);
  assert.match(await page.$eval('#wiki-link', a => a.href), /wiki\/$/);
  assert.ok(await page.$eval('#life-stage', el => el.hidden));
  assert.equal(await page.$eval('#c-bloomStage', el => el.value), '200');
  await page.click('[data-level="2"]');
  await page.select('#c-section', '1');
  await page.waitForFunction(() => polyflora.state.settings.section && !document.querySelector('#export-glb').disabled);
  assert.equal(await page.evaluate(() => polyflora.stage.level), 2);
  await page.click('#more');
  await page.click('#export-baked');
  await page.waitForFunction(() => Object.keys(window.files).some(name => name.endsWith('-L2-baked.glb')));
  assert.deepEqual(await page.evaluate(async () => {
    const bytes = await Object.values(window.files)[2].arrayBuffer();
    const header = new DataView(bytes);
    const json = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, header.getUint32(12, true))));
    return [header.getUint32(0, true), json.accessors[json.meshes[0].primitives[0].indices].count];
  }), [0x46546c67, await page.evaluate(() => polyflora.stage.root.children[0].geometry.index.count)]);
  await page.click('#more');
  await page.click('#screenshot');
  await page.waitForFunction(() => Object.values(window.files).some(blob => blob.type === 'image/png' && blob.size > 1000));
  // Load the recipe exported earlier and edit the restored model.
  await page.evaluate(() => {
    const input = document.querySelector('#import-recipe');
    const [name, blob] = Object.entries(window.files).find(([key]) => key.endsWith('.flora.json'));
    const data = new DataTransfer();
    data.items.add(new File([blob], name));
    input.files = data.files;
    input.dispatchEvent(new Event('change'));
  });
  await page.waitForFunction(() => polyflora.state.shown === 'rose' && !document.querySelector('#export-glb').disabled);
  assert.equal(await page.$eval('#c-stems', input => input.value), '5');
  await page.$eval('#c-stems', input => {
    input.value = 3;
    input.dispatchEvent(new Event('change'));
  });
  await page.waitForFunction(() => polyflora.state.settings.stems === 3 && !document.querySelector('#export-glb').disabled);
  await page.click('[data-level="2"]');
  await page.click('#export-glb');
  await page.waitForFunction(() => Object.keys(window.files).some(name => name.endsWith('-L2.glb')));
  assert.ok(await page.evaluate(async () => {
    const name = Object.keys(window.files).find(n => n.endsWith('-L2.glb'));
    const bytes = await window.files[name].arrayBuffer();
    const header = new DataView(bytes);
    const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, header.getUint32(12, true))));
    return header.getUint32(0, true) === 0x46546c67 && gltf.extensionsUsed.includes('EXT_mesh_gpu_instancing');
  }));
  const checked = await page.evaluate(async (all, offline) => {
    const size = offline ? 64 : 112;
    const rows = [...document.querySelectorAll('#presets li')];
    if (rows.length !== polyflora.catalog.LIBRARY.length + polyflora.catalog.ORGANS.length) throw Error('Incomplete library');
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const images = [];
    for (const row of rows) {
      const img = row.querySelector('img');
      const correct = offline ? img.src.startsWith('data:image/webp;base64,') : img.src.endsWith('/' + row.dataset.id + '.webp');
      if (!correct) throw Error('Wrong row ' + row.dataset.id);
      if (all || row.classList.contains('active')) images.push(img);
    }
    async function check(img) {
      img.loading = 'eager';
      try { await img.decode(); }
      catch (error) { throw Error(img.closest('li').dataset.id + ' ' + error); }
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0);
      const rgba = ctx.getImageData(0, 0, size, size).data;
      let visible = 0;
      for (let i = 3; i < rgba.length; i += 4) if (rgba[i] > 24) visible++;
      if (img.naturalWidth !== size || img.naturalHeight !== size || visible < 20 || rgba[3] !== 0) throw Error(img.closest('li').dataset.id);
    }
    // Give the renderer a frame to retire each batch of decoded images.
    for (let i = 0; i < images.length; i += 12) {
      await Promise.all(images.slice(i, i + 12).map(check));
      if (offline) await new Promise(requestAnimationFrame);
    }
    return images.length;
  }, process.argv.includes('--all'), offline);
  for (const width of [320, 361, 371, 383, 390, 405, 441, 491, 541, 761, 871, 901]) {
    await page.setViewport({ width, height: 844 });
    assert.ok(await page.$eval('#more', el => el.getBoundingClientRect().right <= innerWidth), 'Download menu clipped at ' + width);
  }
  await page.goto(site + '#lily&bloomStage=250');
  await waitForStage(250);
  assert.equal(await selectedStage(), 'Wither');
  assert.ok(await page.$eval('[data-stage="200"]', button => button.disabled));
  await page.goto(site + '?embed#sunflower');
  await page.waitForFunction(() => window.polyflora?.state.shown === 'sunflower');
  assert.deepEqual(await page.evaluate(() => [
    polyflora.stage.level, document.querySelectorAll('#presets img').length,
    document.querySelector('#open-full').hash, getComputedStyle(document.querySelector('header')).display,
  ]), [0, 0, '#sunflower', 'none']);
  assert.deepEqual(errors, []);
  console.log('PASS L0–L3, orbit, focus, life stages, downloads, Share, search, cutaway, embed and', checked, 'decoded previews');
} finally { await browser.close(); }
