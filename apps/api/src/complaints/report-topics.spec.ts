import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { guestTitle } from './complaint.service';
import { REPORT_TOPICS } from './report-topics';

describe('Subjects of the app’s form (K-279)', () => {
  it('are the ones the app offers, in its order', () => {
    const app = readFileSync(join(__dirname, '../../../mobile/composeApp/src/commonMain/kotlin/app/kestelim/web/ui/ReportScreen.kt'), 'utf8');
    const listed = /REPORT_TOPICS = listOf\(([^)]*)\)/.exec(app)![1].match(/"([^"]+)"/g)!.map((s) => s.slice(1, -1));
    expect(REPORT_TOPICS.map((t) => t.name)).toEqual(listed);
  });

  it('the title is the first sentence, cut between words', () => {
    expect(guestTitle('Zabıta', 'Taş kırık. Yaşlılar düşüyor.')).toBe('Taş kırık.');
    expect(guestTitle('Zabıta', 'Su!\nÇok akıyor burada')).toBe('Zabıta');
    const long = guestTitle('Zabıta', 'uzun kelimeler '.repeat(20));
    expect(long.length).toBeLessThanOrEqual(81);
    expect(long).toMatch(/(uzun|kelimeler)…$/);
  });
});
