import { unzip } from '../testing/unzip';
import { safeSheetName, toXlsx } from './xlsx';

describe('toXlsx', () => {
  it('writes a valid package with inline strings, numbers and a bold header', () => {
    const buf = toXlsx([
      { name: 'Özet', rows: [['Birim', 'Randevu'], ['Zabıta Müdürlüğü', 12], ['=HYPERLINK("x")', null]] },
      { name: 'Günler', rows: [['Tarih'], ['2026-12-08']] },
    ]);
    expect(buf.subarray(0, 2).toString()).toBe('PK');
    const files = unzip(buf);
    expect([...files.keys()]).toEqual([
      '[Content_Types].xml',
      '_rels/.rels',
      'xl/workbook.xml',
      'xl/_rels/workbook.xml.rels',
      'xl/styles.xml',
      'xl/worksheets/sheet1.xml',
      'xl/worksheets/sheet2.xml',
    ]);
    expect(files.get('xl/workbook.xml')).toContain('<sheet name="Özet" sheetId="1" r:id="rId1"/>');
    const s1 = files.get('xl/worksheets/sheet1.xml')!;
    expect(s1).toContain('<c r="A1" s="1" t="inlineStr"><is><t xml:space="preserve">Birim</t></is></c>');
    expect(s1).toContain('<c r="B2"><v>12</v></c>');
    // A formula-looking text stays text: inline string, escaped, never <f>.
    expect(s1).toContain('<t xml:space="preserve">=HYPERLINK(&quot;x&quot;)</t>');
    expect(s1).not.toContain('<f>');
    expect(s1).toContain('state="frozen"');
  });

  it('drops characters XML cannot hold and cleans sheet names', () => {
    const files = unzip(toXlsx([{ name: 'a/b:c*?[d]'.repeat(5), rows: [['x\u0001y<z>&']] }]));
    expect(files.get('xl/worksheets/sheet1.xml')).toContain('xy&lt;z&gt;&amp;');
    expect(safeSheetName('a/b', 0)).toBe('a b');
    expect(safeSheetName('[]', 2)).toBe('Sayfa 3');
    expect(safeSheetName('x'.repeat(40), 0)).toHaveLength(31);
  });

  it('is deterministic', () => {
    const sheets = [{ name: 'S', rows: [['a', 1]] }];
    expect(toXlsx(sheets).equals(toXlsx(sheets))).toBe(true);
  });
});
