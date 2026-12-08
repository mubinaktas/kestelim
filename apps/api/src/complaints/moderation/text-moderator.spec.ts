import { foldForMatching, isValidTcKimlik, moderateText } from './text-moderator';

describe('moderateText', () => {
  it('lets ordinary complaints through, including words that merely contain a short root', () => {
    for (const text of [
      'Şikayetim: sokak lambası yanmıyor.',
      'Sikayet ediyorum, cop toplanmadi.',
      'Parktaki salıncak kırık, çocuklar düşüyor.',
      'Gotik mimarili binanın önü çukur.',
      'Su faturası 0224 123 45 67 numaralı hatta sorulabilir.',
      'Kapı no 12345, posta kodu 16450.',
    ]) {
      expect(moderateText(text)).toEqual({ flagged: false, reasons: [] });
    }
  });

  it('flags strong profanity even with folding, leetspeak and letter runs', () => {
    expect(moderateText('Bu ne şerefsizlik')).toEqual({ flagged: true, reasons: ['PROFANITY'] });
    expect(moderateText('0r0ospu çocukları')).toMatchObject({ flagged: true });
    expect(moderateText('ORRRRRROSPU')).toMatchObject({ flagged: true });
    expect(moderateText('amk yolu')).toMatchObject({ flagged: true });
  });

  it('flags personal data: mobiles, e-mail, IBAN and valid TC kimlik numbers', () => {
    expect(moderateText('Beni 0532 123 45 67 den arayın')).toEqual({ flagged: true, reasons: ['PERSONAL_DATA'] });
    expect(moderateText('+90 (532) 123-45-67')).toMatchObject({ flagged: true });
    expect(moderateText('ornek@ornek.com.tr adresine yazın')).toMatchObject({ flagged: true });
    expect(moderateText('IBAN TR33 0006 1005 1978 6457 8413 26')).toMatchObject({ flagged: true });
    expect(moderateText('TC: 10000000146')).toMatchObject({ flagged: true });
    expect(moderateText('Abone no 12345678901')).toEqual({ flagged: false, reasons: [] });
  });

  it('checks every part and reports both reasons', () => {
    expect(moderateText('Başlık', null, 'şerefsiz, beni 05321234567 arayın')).toEqual({
      flagged: true,
      reasons: ['PROFANITY', 'PERSONAL_DATA'],
    });
  });
});

describe('helpers', () => {
  it('folds Turkish letters with Turkish casing', () => {
    expect(foldForMatching('IŞIK İĞNE Çöp Şükür')).toBe('isik igne cop sukur');
  });

  it('validates TC kimlik check digits', () => {
    expect(isValidTcKimlik('10000000146')).toBe(true);
    expect(isValidTcKimlik('10000000147')).toBe(false);
    expect(isValidTcKimlik('00000000146')).toBe(false);
  });
});
