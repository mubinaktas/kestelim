import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseAnnouncementList, parseNewsList, parseMuhtarliklar, parsePhoneDirectory, parseTurkishLongDate } from './kestel-site.parsers';

const fixture = (name: string) => readFileSync(join(__dirname, 'testing', 'fixtures', name), 'utf8');

describe('Kestel site parsers', () => {
  describe('parseMuhtarliklar', () => {
    const result = parseMuhtarliklar(fixture('muhtarliklar.html'));

    it('reads name, neighbourhood and phone and cleans non-breaking spaces', () => {
      expect(result.records[0]).toEqual({
        neighborhood: '[ÖRNEK] Bir Mahallesi',
        muhtarName: '[ÖRNEK] Ayşe ÖRNEK',
        phone: '0500 000 00 01',
        detailUrl: 'https://www.kestel.bel.tr/muhtarliklar/ornek-bir/901',
      });
    });

    it('keeps a muhtar without a phone, with phone null', () => {
      expect(result.records[1]).toMatchObject({ muhtarName: '[ÖRNEK] Mehmet DENEME', phone: null });
    });

    it('reports a card that lost its name instead of guessing', () => {
      expect(result.records).toHaveLength(2);
      expect(result.issues).toEqual([{ index: 2, reason: expect.stringContaining('muhtarName') as string }]);
    });

    it('returns nothing (not a crash) for a page with a different layout', () => {
      expect(parseMuhtarliklar('<html><body>bakım</body></html>')).toEqual({ records: [], issues: [] });
    });
  });

  describe('parsePhoneDirectory', () => {
    const result = parsePhoneDirectory(fixture('telefon-rehberi.html'));

    it('reads one or several numbers per institution', () => {
      expect(result.records[0]).toEqual({ name: '[ÖRNEK] Kurum Bir', phones: ['0224 000 00 01', '0224 000 00 02'] });
    });

    it('decodes entities', () => {
      expect(result.records[1].name).toBe('[ÖRNEK] Kurum İki & Ortakları');
    });

    it('skips a row without a number and says so', () => {
      expect(result.records).toHaveLength(2);
      expect(result.issues).toEqual([{ index: 2, reason: expect.stringContaining('phones') as string }]);
    });
  });

  describe('parseAnnouncementList', () => {
    const result = parseAnnouncementList(fixture('duyurular.html'));

    it('reads title, link and ISO date', () => {
      expect(result.records[0]).toEqual({
        title: '[ÖRNEK] Web İlanı (Örnek Mah.)',
        url: 'https://www.kestel.bel.tr/duyurular/ornek-ilan-bir',
        publishedOn: '2026-11-24',
      });
    });

    it('lists an announcement once even if the page links it twice', () => {
      expect(result.records.map((r) => r.url)).toEqual([
        'https://www.kestel.bel.tr/duyurular/ornek-ilan-bir',
        'https://www.kestel.bel.tr/duyurular/ornek-ilan-iki',
      ]);
    });

    it('does not invent a date', () => {
      expect(result.issues).toHaveLength(1);
    });
  });

  describe('parseTurkishLongDate', () => {
    it.each([
      ['24 Kasım 2026', '2026-11-24'],
      ['3 Ekim 2026', '2026-10-03'],
      ['1 Ağustos 2027', '2027-08-01'],
      ['12 Şubat 2026', '2026-02-12'],
    ])('%s → %s', (input, expected) => expect(parseTurkishLongDate(input)).toBe(expected));

    it('returns null for anything else', () => {
      expect(parseTurkishLongDate('yakında')).toBeNull();
      expect(parseTurkishLongDate('5 Foo 2026')).toBeNull();
    });
  });

  describe('parseNewsList', () => {
    const result = parseNewsList(fixture('haberler.html'));

    it('takes the full title from the image alt text, not the truncated heading', () => {
      expect(result.records[0]).toEqual({
        title: '[ÖRNEK] Tam haber başlığı burada',
        url: 'https://www.kestel.bel.tr/haberler/ornek-haber-bir',
        publishedOn: '2026-12-20',
        summary: '[ÖRNEK] Kısa özet metni & devamı...',
        imageUrl: 'https://kestel.bel.tr/storage/thumbnails/ornek.webp?crop=370x200&s=p',
      });
    });

    it('accepts a card without image or excerpt', () => {
      expect(result.records[1]).toMatchObject({ title: '[ÖRNEK] Görselsiz haber', summary: null, imageUrl: null });
    });

    it('reports a card without a link', () => {
      expect(result.records).toHaveLength(2);
      expect(result.issues).toHaveLength(1);
    });
  });
});
