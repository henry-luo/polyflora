// JS mirror of Homer/home_flora/temp/h_stage.ls: catalog.generate per id at
// the bloom stage in STAGE (100 is full bloom, above 100 fruit, above 200 dry).
import * as catalog from '../../src/flora/catalog.js';
const ids = process.argv[2].split(','), stage = process.env.STAGE == null ? 100 : Number(process.env.STAGE);
process.stdout.write(JSON.stringify(ids.map((id) => catalog.generate({ id, bloomStage: stage }))));
