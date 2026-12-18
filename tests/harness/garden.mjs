// JS mirror of Homer/home_flora/temp/h_garden.ls: generate garden presets.
import * as garden from '../../src/flora/garden.js';
const ids = process.argv[2].split(',');
const out = ids.map((id) => garden.generate(garden.DATA.find((x) => x.id === id), {}));
process.stdout.write(JSON.stringify(out));
