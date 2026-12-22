// Normalise the export from PolyWorld's Flora v2 tools/floraison.ls.
// Keep source IDs out of the whole-plant alias lookup.
import { readFileSync, writeFileSync } from 'node:fs';
const data = JSON.parse(readFileSync(process.argv[2], 'utf8'));
for (const s of data) {
  s.legacyId = s.source;
  delete s.source;
  delete s.owner;
  s.groups = ['Floraison'];
  s.fields = s.controls.filter(c => !['Inflorescence', 'Branch profile'].includes(c.group));
  delete s.controls;
}
writeFileSync(new URL('../data/flora/floraison.json', import.meta.url), JSON.stringify(data) + '\n');
