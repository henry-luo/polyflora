// JS mirror of Homer/home_flora/temp/h_catalog.ls: catalog.generate per id.
import * as catalog from '../../src/flora/catalog.js';
const ids = process.argv[2].split(',');
process.stdout.write(JSON.stringify(ids.map((id) => catalog.generate({ id }))));
