import { expiryOf, noticeErrors, textFieldErrors } from './obituary-rules';

const DAY = 86_400_000;
const d = (s: string) => new Date(`${s}T10:00:00Z`);

describe('obituary rules', () => {
  it('expires 3 days after the funeral, at most 14 days after publishing, at least a day', () => {
    expect(expiryOf(d('2026-12-20'), d('2026-12-18')).toISOString()).toBe(d('2026-12-23').toISOString());
    expect(+expiryOf(d('2027-02-01'), d('2026-12-18')) - +d('2026-12-18')).toBe(14 * DAY);
    expect(+expiryOf(null, d('2026-12-18')) - +d('2026-12-18')).toBe(7 * DAY);
    expect(+expiryOf(d('2026-12-01'), d('2026-12-18')) - +d('2026-12-18')).toBe(DAY); // late entry
  });

  it('keeps contact details and insults out of free text, names the field', () => {
    expect(textFieldErrors({ message: 'Allah rahmet eylesin.', condolencePlace: 'Kestel Belediyesi Kültür Merkezi' })).toEqual([]);
    expect(textFieldErrors({ message: 'Başsağlığı için 0532 123 45 67', condolencePlace: null })).toEqual(['message']);
    expect(textFieldErrors({ message: 'x', condolencePlace: 'aile@example.com' })).toEqual(['condolencePlace']);
  });

  it('requires a name and a dated family request', () => {
    const ok = { deceasedName: '[ÖRNEK] Ahmet Yılmaz', birthYear: 1950, familyConsentNote: 'Aile başvurusu 2026/12', familyConsentOn: '2026-12-17' };
    expect(noticeErrors(ok, '2026-12-17')).toEqual([]);
    expect(noticeErrors({ ...ok, deceasedName: 'A', birthYear: 1800, familyConsentNote: '', familyConsentOn: '2026-12-18' }, '2026-12-17')).toEqual([
      'deceasedName',
      'birthYear',
      'familyConsentNote',
      'familyConsentOn',
    ]);
    expect(noticeErrors({ ...ok, birthYear: null }, '2026-12-17')).toEqual([]);
  });
});
