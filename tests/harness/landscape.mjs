// JS mirror of flora/temp/h_landscape.ls: a landscape's scene tree at seed
// 20, framed by its opening camera at 1200 × 800.
import * as scene from '../../src/garden/scene.js';
import * as bed from '../../src/garden/bed.js';
const out = process.argv[2].split(',').map((id) => {
  const doc = bed.create(Number(id), 20);
  return scene.display(scene.build(doc), scene.orbit(doc, 1), 1200, 800);
});
process.stdout.write(JSON.stringify(out));
