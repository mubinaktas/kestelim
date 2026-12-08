import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FakeClock } from '../../auth/testing/in-memory-repositories';
import { parseBeoDutyPage } from './beo-duty-page.parser';
import { BeoPharmacySource, FetchFn } from './beo-pharmacy.source';
import { SourceUnavailableError } from './pharmacy-source';

const fixture = readFileSync(join(__dirname, '../testing/fixtures/beo-duty-page.html'), 'utf8');

function htmlResponse(body: string, init: { status?: number; contentType?: string } = {}): Response {
  return new Response(body, {
    status: init.status ?? 200,
    headers: { 'content-type': init.contentType ?? 'text/html; charset=UTF-8' },
  });
}

describe('parseBeoDutyPage', () => {
  const page = parseBeoDutyPage(fixture);

  it('reads every well-formed record', () => {
    expect(page.blockCount).toBe(4);
    expect(page.records.map((r) => `${r.name} - ${r.district}`)).toEqual([
      '[ÖRNEK] A ECZANESİ - NİLÜFER',
      '[ÖRNEK] B ECZANESİ - KESTEL',
      '[ÖRNEK] C ECZANESİ - KESTEL',
    ]);
  });

  it('splits address and directions, decodes entities and keeps every phone', () => {
    const b = page.records[1];
    expect(b.address).toBe('ÖRNEK MAH. ÖRNEK CAD. NO:5 & 7');
    expect(b.addressNote).toBe('(ÖRNEK PARK YANI)');
    expect(b.phones).toEqual(['0224 000 00 02', '0500 000 00 03']);
    expect([b.lat, b.lng]).toEqual([40.198, 29.21]);
  });

  it('reads the duty window as Istanbul time, including shifts past midnight', () => {
    const b = page.records[1];
    expect(b.startsAt.toISOString()).toBe('2026-12-07T15:30:00.000Z');
    expect(b.endsAt.toISOString()).toBe('2026-12-08T05:30:00.000Z');
  });

  it('accepts a record without a map link or directions', () => {
    const c = page.records[2];
    expect(c.addressNote).toBeNull();
    expect([c.lat, c.lng]).toEqual([null, null]);
  });

  it('reports a record it cannot read, with its district, instead of guessing', () => {
    expect(page.issues).toEqual([expect.objectContaining({ index: 3, district: 'OSMANGAZİ' })]);
  });

  it('reports blocks whose header changed as an issue with unknown district', () => {
    const broken = fixture.replace('<h4 class="red"><strong>[ÖRNEK] B ECZANESİ</strong> - KESTEL</h4>', '<h3>B</h3>');
    const result = parseBeoDutyPage(broken);
    expect(result.issues).toContainEqual(expect.objectContaining({ index: 1, district: null }));
  });

  it('finds nothing in a page with a different layout', () => {
    expect(parseBeoDutyPage('<html><body><table><tr><td>x</td></tr></table></body></html>')).toEqual({
      records: [],
      issues: [],
      blockCount: 0,
    });
  });
});

describe('BeoPharmacySource', () => {
  const clock = new FakeClock(new Date('2026-12-07T22:00:00Z'));
  const options = { userAgent: 'KESTELIM-test/0.1', district: 'Kestel' };

  it('keeps only the target district and reports the whole-page count', async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const fetchFn: FetchFn = (url, init) => {
      calls.push({ url, init });
      return Promise.resolve(htmlResponse(fixture));
    };
    const snap = await new BeoPharmacySource(options, clock, fetchFn).fetchSnapshot();

    expect(snap.records.map((r) => r.name)).toEqual(['[ÖRNEK] B ECZANESİ', '[ÖRNEK] C ECZANESİ']);
    expect(snap.totalRecordCount).toBe(3);
    expect(snap.issues).toEqual([expect.objectContaining({ district: 'OSMANGAZİ', affectsTarget: false })]);
    expect(snap.contentHash).toMatch(/^[0-9a-f]{64}$/);
    expect(snap.fetchedAt.toISOString()).toBe('2026-12-07T22:00:00.000Z');
    expect(calls[0].url).toBe('https://www.beo.org.tr/nobetci-eczaneler');
    expect((calls[0].init.headers as Record<string, string>)['user-agent']).toBe('KESTELIM-test/0.1');
  });

  it('includes sub-areas written as "KESTEL - AREA" but not other districts that merely start alike', async () => {
    const html = fixture
      .replace('<strong>[ÖRNEK] C ECZANESİ</strong> - KESTEL', '<strong>[ÖRNEK] C ECZANESİ</strong> - KESTEL - ÖRNEK KÖYÜ')
      .replace('<strong>[ÖRNEK] A ECZANESİ</strong> - NİLÜFER', '<strong>[ÖRNEK] A ECZANESİ</strong> - KESTELLİ');
    const snap = await new BeoPharmacySource(options, clock, () => Promise.resolve(htmlResponse(html))).fetchSnapshot();
    expect(snap.records.map((r) => r.district)).toEqual(['KESTEL', 'KESTEL - ÖRNEK KÖYÜ']);
  });

  it.each([
    ['an HTTP error', () => Promise.resolve(htmlResponse('', { status: 503 }))],
    ['a non-HTML answer', () => Promise.resolve(htmlResponse('{}', { contentType: 'application/json' }))],
    ['a network failure', () => Promise.reject(new Error('ECONNRESET'))],
  ])('turns %s into SourceUnavailableError', async (_label, fetchFn: FetchFn) => {
    await expect(new BeoPharmacySource(options, clock, fetchFn).fetchSnapshot()).rejects.toBeInstanceOf(
      SourceUnavailableError,
    );
  });
});
