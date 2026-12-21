import { z } from 'zod';

/**
 * Parsers for the public pages of https://www.kestel.bel.tr (docs/VERI-KAYNAKLARI.md §1.4).
 * The pages are server-rendered HTML for people, not an API, so every record is validated and
 * anything unexpected becomes an issue instead of bad data: the sync job keeps the old copy
 * when a page stops matching (CLAUDE.md §6.5, same rule as the pharmacy source).
 * Structure as observed on 2026-12-21; only short facts are taken, never article bodies.
 */

export interface ParseIssue {
  index: number;
  reason: string;
}

export interface ParseResult<T> {
  records: T[];
  issues: ParseIssue[];
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };

export function htmlText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#?\w+);/g, (m, e: string) => ENTITIES[e] ?? m)
    .replace(/[\u00a0\s]+/g, ' ')
    .trim();
}

// ───────────── Muhtarlıklar (/muhtarliklar) ─────────────

export interface MuhtarRecord {
  neighborhood: string;
  muhtarName: string;
  phone: string | null;
  detailUrl: string;
}

const muhtarSchema = z.object({
  neighborhood: z.string().min(2).max(80),
  muhtarName: z.string().min(3).max(100),
  phone: z.string().regex(/^[0-9 ()+-]{7,20}$/).nullable(),
  detailUrl: z.string().url(),
});

const MUHTAR_CARD = /<div class="col-md-4 muhtarlik-buyuk-kutu"[\s\S]*?(?=<div class="col-md-4 muhtarlik-buyuk-kutu"|$)/g;

export function parseMuhtarliklar(html: string): ParseResult<MuhtarRecord> {
  const cards = html.match(MUHTAR_CARD) ?? [];
  const records: MuhtarRecord[] = [];
  const issues: ParseIssue[] = [];
  cards.forEach((card, index) => {
    const href = /<a href="([^"]+)"/.exec(card)?.[1];
    const name = /<p[^>]*font-weight:\s*800[^>]*>([\s\S]*?)<\/p>/.exec(card)?.[1];
    const hood = /<b>\s*Mahalle:\s*<\/b>([\s\S]*?)<\/p>/.exec(card)?.[1];
    const phone = /<b>\s*Telefon:\s*<\/b>([\s\S]*?)<\/p>/.exec(card)?.[1];
    const parsed = muhtarSchema.safeParse({
      neighborhood: hood ? htmlText(hood) : '',
      muhtarName: name ? htmlText(name) : '',
      phone: phone && htmlText(phone) ? htmlText(phone) : null,
      detailUrl: href ?? '',
    });
    if (parsed.success) records.push(parsed.data);
    else issues.push({ index, reason: parsed.error.issues.map((i) => i.path.join('.')).join(',') });
  });
  return { records, issues };
}

// ───────────── Telefon rehberi (/sayfa/telefon-rehberi) ─────────────

export interface DirectoryEntry {
  name: string;
  phones: string[];
}

const directorySchema = z.object({
  name: z.string().min(2).max(120),
  phones: z.array(z.string().regex(/^[0-9 ()+-]{3,20}$/)).min(1).max(4),
});

export function parsePhoneDirectory(html: string): ParseResult<DirectoryEntry> {
  // The header row has <th> only; data rows start with a <td>.
  const rows = (html.match(/<tr[^>]*role="row"[^>]*>[\s\S]*?<\/tr>/g) ?? []).filter((row) => /<td[\s>]/.test(row));
  const records: DirectoryEntry[] = [];
  const issues: ParseIssue[] = [];
  rows.forEach((row, index) => {
    const name = /<td[^>]*>([\s\S]*?)<\/td>/.exec(row)?.[1];
    const phoneCell = /<th[^>]*>([\s\S]*?)<\/th>\s*<\/tr>/.exec(row)?.[1] ?? '';
    const phones = [...phoneCell.matchAll(/<strong>([\s\S]*?)<\/strong>/g)].map((m) => htmlText(m[1])).filter(Boolean);
    const parsed = directorySchema.safeParse({ name: name ? htmlText(name) : '', phones });
    if (parsed.success) records.push(parsed.data);
    else issues.push({ index, reason: parsed.error.issues.map((i) => i.path.join('.')).join(',') });
  });
  return { records, issues };
}

// ───────────── Duyurular (/duyurular) ─────────────

export interface AnnouncementListItem {
  title: string;
  url: string;
  /** ISO date (yyyy-MM-dd) of the date printed on the card. */
  publishedOn: string;
}

const MONTHS: Record<string, string> = {
  ocak: '01', şubat: '02', mart: '03', nisan: '04', mayıs: '05', haziran: '06',
  temmuz: '07', ağustos: '08', eylül: '09', ekim: '10', kasım: '11', aralık: '12',
};

/** "24 Kasım 2026" → "2026-11-24"; null if it is not a Turkish long date. */
export function parseTurkishLongDate(text: string): string | null {
  const m = /^(\d{1,2})\s+(\p{L}+)\s+(\d{4})$/u.exec(htmlText(text));
  if (!m) return null;
  const month = MONTHS[m[2].toLocaleLowerCase('tr-TR')];
  if (!month) return null;
  return `${m[3]}-${month}-${m[1].padStart(2, '0')}`;
}

const announcementSchema = z.object({
  title: z.string().min(3).max(300),
  url: z.string().url(),
  publishedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export function parseAnnouncementList(html: string): ParseResult<AnnouncementListItem> {
  const blocks = html.match(/<a href="https:\/\/www\.kestel\.bel\.tr\/duyurular\/[^"]+"[\s\S]*?<\/a>/g) ?? [];
  const records: AnnouncementListItem[] = [];
  const issues: ParseIssue[] = [];
  const seen = new Set<string>();
  blocks.forEach((block, index) => {
    const url = /<a href="([^"]+)"/.exec(block)?.[1] ?? '';
    if (seen.has(url)) return;
    const title = /duyurubaslik[^>]*>([\s\S]*?)<\/div>/.exec(block)?.[1];
    const date = /<span>([\s\S]*?)<\/span>/.exec(block)?.[1];
    const parsed = announcementSchema.safeParse({
      title: title ? htmlText(title) : '',
      url,
      publishedOn: (date && parseTurkishLongDate(date)) || '',
    });
    if (parsed.success) {
      seen.add(url);
      records.push(parsed.data);
    } else issues.push({ index, reason: parsed.error.issues.map((i) => i.path.join('.')).join(',') });
  });
  return { records, issues };
}

// ───────────── Haberler (/haberler) ─────────────

export interface NewsListItem {
  title: string;
  url: string;
  publishedOn: string;
  summary: string | null;
  imageUrl: string | null;
}

const newsSchema = z.object({
  title: z.string().min(3).max(300),
  url: z.string().url(),
  publishedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  summary: z.string().max(600).nullable(),
  imageUrl: z.string().url().nullable(),
});

export function parseNewsList(html: string): ParseResult<NewsListItem> {
  const cards = html.match(/<div class="haberkategori[\s\S]*?(?=<div class="haberkategori|$)/g) ?? [];
  const records: NewsListItem[] = [];
  const issues: ParseIssue[] = [];
  cards.forEach((card, index) => {
    const url = /<a href="(https:\/\/www\.kestel\.bel\.tr\/haberler\/[^"]+)"/.exec(card)?.[1] ?? '';
    // The heading is cut with "..." on the page; the image's alt text carries the full title.
    const alt = /<img[^>]*\salt="([^"]*)"/.exec(card)?.[1];
    const heading = /<h3[^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/.exec(card)?.[1];
    const title = htmlText(alt || heading || '');
    const date = /<div class="post-date">\s*<p>([\s\S]*?)<\/p>/.exec(card)?.[1];
    const excerpt = /post-inner-content[^>]*>([\s\S]*?)<\/p>/.exec(card)?.[1];
    const img = /data-src="(https?:\/\/[^"]+)"/.exec(card)?.[1];
    const parsed = newsSchema.safeParse({
      title,
      url,
      publishedOn: (date && parseTurkishLongDate(date)) || '',
      summary: excerpt && htmlText(excerpt) ? htmlText(excerpt) : null,
      imageUrl: img ? htmlText(img) : null,
    });
    if (parsed.success) records.push(parsed.data);
    else issues.push({ index, reason: parsed.error.issues.map((i) => i.path.join('.')).join(',') });
  });
  return { records, issues };
}
