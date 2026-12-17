// Prints a per-role, per-risk table of ZAP alerts from traditional-json reports (K-123).
//   node infra/zap/summarize.mjs infra/zap/reports/zap-*.json
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const RISK = { 3: 'Yüksek', 2: 'Orta', 1: 'Düşük', 0: 'Bilgi' };
let highOrMedium = 0;
for (const file of process.argv.slice(2)) {
  const report = JSON.parse(readFileSync(file, 'utf8'));
  const alerts = (report.site ?? []).flatMap((s) => s.alerts ?? []);
  console.log(`\n## ${basename(file)} — ${alerts.length} uyarı türü`);
  for (const a of alerts.sort((x, y) => Number(y.riskcode) - Number(x.riskcode))) {
    const risk = Number(a.riskcode);
    if (risk >= 2) highOrMedium += 1;
    console.log(`- [${RISK[risk]}] ${a.name} (plugin ${a.pluginid}, ${a.count ?? a.instances?.length ?? '?'} örnek)`);
  }
}
console.log(`\nYüksek+Orta uyarı türü: ${highOrMedium}`);
process.exitCode = highOrMedium > 0 ? 1 : 0;
