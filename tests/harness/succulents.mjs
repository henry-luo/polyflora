// JS mirror of Homer/home_flora/temp/h_succ.ls: generate succulent presets.
import * as succ from '../../src/flora/succulents.js';
const ids = process.argv[2].split(',');
const out = ids.map((id) => succ.generate(succ.DATA.find((x) => x.id === id), {}));
process.stdout.write(JSON.stringify(out));
