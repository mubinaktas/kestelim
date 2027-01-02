/**
 * A duty list pasted from a letter, a PDF or a spreadsheet (K-303): one line per duty, a date and the pharmacy's name in any order.
 * Hours that stand in a line are used; otherwise the two that the staff member typed above. Nothing is guessed: a line that
 * cannot be read or a name that fits no or several pharmacies is shown, not saved.
 */
import { addDays } from './shifts.ts';

export type Named = { id: string; name: string };
export type PastedDuty = { line: number; text: string; date: string; startTime: string; endTime: string; pharmacyId: string };
export type PastedList = { duties: PastedDuty[]; unread: { line: number; text: string }[] };

export const MAX_LINES = 400;
const MONTHS = ['ocak', 'subat', 'mart', 'nisan', 'mayis', 'haziran', 'temmuz', 'agustos', 'eylul', 'ekim', 'kasim', 'aralik'];
const FOLD: Record<string, string> = { ı: 'i', ş: 's', ğ: 'g', ü: 'u', ö: 'o', ç: 'c', â: 'a', î: 'i', û: 'u' };

export const fold = (s: string) => s.toLocaleLowerCase('tr').replace(/[ışğüöçâîû]/g, (c) => FOLD[c] ?? c);

/** What tells pharmacies apart: without "Eczanesi" and signs. */
export const pharmacyKey = (name: string) => fold(name).replace(/\becz(ane(si)?)?\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();

function calendarDay(y: number, m: number, d: number): string | null {
  const t = new Date(Date.UTC(y, m - 1, d));
  return y >= 2020 && y < 2100 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : null;
}

/** The line's first date; without a year the one of `today` that lies nearest. */
export function dateIn(text: string, today: string): string | null {
  const t = fold(text);
  const iso = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(t);
  if (iso) return calendarDay(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const dotted = /\b(\d{1,2})[./](\d{1,2})[./](\d{4}|\d{2})\b/.exec(t);
  if (dotted) return calendarDay(Number(dotted[3]!.length === 2 ? `20${dotted[3]}` : dotted[3]), Number(dotted[2]), Number(dotted[1]));
  const worded = new RegExp(`\\b(\\d{1,2})\\s+(${MONTHS.join('|')})(?:\\s+(\\d{4}))?\\b`).exec(t);
  if (!worded) return null;
  const month = MONTHS.indexOf(worded[2]!) + 1;
  if (worded[3]) return calendarDay(Number(worded[3]), month, Number(worded[1]));
  const year = Number(today.slice(0, 4));
  const near = [year - 1, year, year + 1].map((y) => calendarDay(y, month, Number(worded[1]))).filter((d): d is string => d !== null);
  const away = (d: string) => Math.abs(Date.parse(d) - Date.parse(today));
  return near.sort((a, b) => away(a) - away(b))[0] ?? null;
}

/** The hours of a line: two times written with a colon, or none. */
export function hoursIn(text: string): [string, string] | null {
  const all = [...text.matchAll(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g)].map((m) => `${m[1]!.padStart(2, '0')}:${m[2]}`);
  return all.length === 2 ? [all[0]!, all[1]!] : null;
}

/** The pharmacies whose whole name stands in the line; of "Ay" and "Ay Işığı" only the longer one. */
function named(text: string, pharmacies: { id: string; key: string }[]): string[] {
  const line = ` ${pharmacyKey(text)} `;
  const hits = pharmacies.filter((p) => p.key && line.includes(` ${p.key} `));
  return hits.filter((p) => !hits.some((o) => o.key !== p.key && ` ${o.key} `.includes(` ${p.key} `))).map((p) => p.id);
}

export function readPastedList(text: string, pharmacies: Named[], today: string, startTime: string, endTime: string): PastedList {
  const keyed = pharmacies.map((p) => ({ id: p.id, key: pharmacyKey(p.name) }));
  const out: PastedList = { duties: [], unread: [] };
  const seen = new Set<string>();
  text.split(/\r?\n/).slice(0, MAX_LINES).forEach((raw, i) => {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (!line) return;
    const date = dateIn(line, today);
    const ids = date ? named(line, keyed) : [];
    // Two pharmacies of the same name are one hit each: which one is meant only a person can say.
    const twins = new Set(keyed.filter((p) => ids.includes(p.id)).map((p) => p.key)).size !== ids.length;
    if (!date || (!ids.length && !/[a-z]{3}/.test(fold(line)))) {
      if (/\d/.test(line)) out.unread.push({ line: i + 1, text: line });
      return;
    }
    const [from, to] = hoursIn(line) ?? [startTime, endTime];
    for (const id of ids.length && !twins ? ids : ['']) {
      const key = `${date} ${from} ${id || line}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.duties.push({ line: i + 1, text: line, date, startTime: from, endTime: to, pharmacyId: id });
    }
  });
  return out;
}

/** A duty that ends at or before the hour it began ends on the next day. */
export const endDay = (d: Pick<PastedDuty, 'date' | 'startTime' | 'endTime'>) => (d.endTime <= d.startTime ? addDays(d.date, 1) : d.date);

/** Days between the first and the last duty for which the list names nobody. */
export function missingDays(duties: Pick<PastedDuty, 'date'>[]): string[] {
  const days = [...new Set(duties.map((d) => d.date))].sort();
  const out: string[] = [];
  const last = days.at(-1);
  if (!last) return out;
  for (let d = days[0]!; d < last && out.length < 62; d = addDays(d, 1)) if (!days.includes(d)) out.push(d);
  return out;
}
