import { businessErrors, normalizeBusinessPhone, websiteValid } from './directory-rules';

const ok = { name: '[ÖRNEK] Kestel Fırını', address: 'Çarşı Mah. 1. Sok. No:3', phone: null, website: null, lat: null, lng: null, sourceNote: 'İşletme sahibi onayı', sourceCheckedOn: '2026-12-10' };

describe('directory rules', () => {
  it('normalizes landline, mobile and short numbers', () => {
    expect(normalizeBusinessPhone('0224 371 12 34')).toBe('+902243711234');
    expect(normalizeBusinessPhone('+90 (224) 371-12-34')).toBe('+902243711234');
    expect(normalizeBusinessPhone('224 371 12 34')).toBe('+902243711234');
    expect(normalizeBusinessPhone('0532 123 45 67')).toBe('+905321234567');
    expect(normalizeBusinessPhone('444 12 34')).toBe('4441234');
    expect(normalizeBusinessPhone('112')).toBeNull();
    expect(normalizeBusinessPhone('+49 30 123456')).toBeNull();
    expect(normalizeBusinessPhone('0224 371 12')).toBeNull();
    expect(normalizeBusinessPhone('abc')).toBeNull();
  });

  it('accepts only http(s) websites with a host', () => {
    expect(websiteValid('https://kestelfirin.example')).toBe(true);
    expect(websiteValid('javascript:alert(1)')).toBe(false);
    expect(websiteValid('kestelfirin.example')).toBe(false);
    expect(websiteValid('http://localhost')).toBe(false);
  });

  it('reports every wrong field and the source rule', () => {
    expect(businessErrors(ok, '2026-12-17')).toEqual([]);
    expect(businessErrors({ ...ok, name: ' a ', address: 'x', phone: '12', website: 'nope', lat: 41, lng: null, sourceNote: '', sourceCheckedOn: '2026-12-18' }, '2026-12-17')).toEqual([
      'name',
      'address',
      'phone',
      'website',
      'lat',
      'lng',
      'sourceNote',
      'sourceCheckedOn',
    ]);
    expect(businessErrors({ ...ok, sourceCheckedOn: '2026-02-30' }, '2026-12-17')).toEqual(['sourceCheckedOn']);
    expect(businessErrors({ ...ok, lat: 10, lng: 29.2 }, '2026-12-17')).toEqual(['lat']);
  });
});
