import { checkPassword } from './password-policy';

describe('panel password policy', () => {
  it.each([
    ['Kestel-Masa-Lamba-42', []],
    ['dört kelimelik uzun bir cümle', []],
    ['Kısa1!', ['TOO_SHORT']],
    ['abcdefghijkl', ['TOO_SIMPLE']],
    ['aaaaaaaaaaaaaaaaaaaa', ['TOO_SIMPLE']],
    ['Password123!', ['COMMON']],
    ['Kestelim2026!', ['COMMON']],
    ['Galatasaray1905', ['COMMON']],
  ])('%s → %j', (pw, expected) => {
    expect(checkPassword(pw).sort()).toEqual([...expected].sort());
  });

  it('rejects passwords containing the e-mail name or the person’s name', () => {
    expect(checkPassword('Ahmet.Yilmaz-2026x', { email: 'ahmet.yilmaz@example.org' })).toContain('CONTAINS_PERSONAL_INFO');
    expect(checkPassword('Zeynep-Kuşlar-7788', { fullName: 'Zeynep Demir' })).toContain('CONTAINS_PERSONAL_INFO');
  });

  it('caps the length (argon2 DoS guard)', () => {
    expect(checkPassword(`Aa1!${'x'.repeat(200)}`)).toContain('TOO_LONG');
  });
});
