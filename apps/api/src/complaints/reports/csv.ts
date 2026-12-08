/**
 * CSV for Excel in Turkish locale: UTF-8 BOM (so "ş, ğ, İ" open correctly), ";" separator,
 * CRLF line ends. Cells that start with = + - @ (or tab/CR) are prefixed with ' so a spreadsheet
 * never evaluates them as formulas (CSV injection).
 */
export function toCsv(header: string[], rows: (string | number | null)[][]): string {
  const cell = (v: string | number | null): string => {
    if (v === null) return '';
    let s = String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return `\uFEFF${[header, ...rows].map((r) => r.map(cell).join(';')).join('\r\n')}\r\n`;
}
