// Copies the mobile app's city map to the staff panel (K-255), so both show the same borders, roads and buildings.
//   node scripts/admin-map-data.mjs        run it again whenever the mobile map's data changes
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const mobile = join(root, 'apps/mobile/composeApp/src/commonMain');
const out = join(root, 'apps/admin/public/city');
mkdirSync(out, { recursive: true });
for (const f of ['base.txt', 'relief.jpg']) copyFileSync(join(mobile, 'composeResources/files/city', f), join(out, f));

const source = readFileSync(join(mobile, 'kotlin/app/kestelim/web/source/CityMapData.kt'), 'utf8');
const rows = (name) => {
  const body = source.slice(source.indexOf(`val ${name} = listOf(`));
  return [...body.slice(0, body.indexOf('\n    )')).matchAll(/^ {8}"(.*)",?$/gm)].map((m) => m[1]);
};
const names = { hoods: rows('HOODS'), streets: rows('STREETS') };
if (names.hoods.length < 30 || names.streets.length < 100) throw new Error('CityMapData.kt could not be read');
writeFileSync(join(out, 'names.json'), JSON.stringify(names));
console.log(`${names.hoods.length} neighbourhoods, ${names.streets.length} streets`);
