import { z } from 'zod';
import { parseTurkishDateTime } from '../../common/istanbul-time';
import { isValidWindow } from '../duty-window';
import { DutyRecord, ParseIssue } from './pharmacy-source';

/**
 * Parser for the Bursa Eczacı Odası duty page (https://www.beo.org.tr/nobetci-eczaneler).
 * The page is HTML meant for people, not an API, so every record is validated and anything
 * unexpected becomes a ParseIssue; the ingestion job decides whether that blocks an update.
 * Structure as observed on 2026-12-08 (docs/VERI-KAYNAKLARI.md §1.1):
 *
 *   <div class="col-md-12 nobetci"> … <h4 class="red"><strong>NAME</strong> - DISTRICT</h4>
 *   <p><i class='fa fa-home …'></i> ADDRESS<br>(NOTE) <br><i class='fa fa-phone …'></i>
 *   <a href="tel:…">…</a> [/ <a href="tel:…">…</a>] <br> … <a href="https://www.google.com/maps?q=LAT,LNG">
 *   … <i class='fa fa-clock-o …'></i> <span class="red">dd.MM.yyyy HH:mm / dd.MM.yyyy HH:mm</span> nöbetçidir.
 */

const BLOCK_MARKER = /class="col-md-12 nobetci"/;
const HEADER = /<h4[^>]*>\s*<strong>([\s\S]*?)<\/strong>\s*-\s*([\s\S]*?)<\/h4>/;
const ADDRESS = /fa-home[^>]*>\s*<\/i>([\s\S]*?)<i[^>]*fa-phone/;
const PHONE = /href="tel:([^"]*)"/g;
const COORDS = /google\.com\/maps\?q=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/;
const RANGE = /fa-clock-o[^>]*>\s*<\/i>\s*<span[^>]*>([\s\S]*?)<\/span>/;

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };

function text(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#?\w+);/g, (m, e: string) => ENTITIES[e] ?? m)
    .replace(/\s+/g, ' ')
    .trim();
}

/** Turkish-aware upper case for comparing district names ("Kestel" → "KESTEL"). */
export function normalizeDistrict(name: string): string {
  return text(name).toLocaleUpperCase('tr-TR');
}

const phoneSchema = z.string().regex(/^[0-9 ()+-]{7,20}$/);

const recordSchema = z
  .object({
    name: z.string().min(3).max(120),
    district: z.string().min(2).max(40),
    address: z.string().min(3).max(300),
    addressNote: z.string().max(300).nullable(),
    phones: z.array(phoneSchema).max(4),
    lat: z.number().min(35).max(43).nullable(),
    lng: z.number().min(25).max(45).nullable(),
    startsAt: z.date(),
    endsAt: z.date(),
  })
  .refine((r) => isValidWindow(r), { message: 'duty window is reversed, empty or longer than allowed' })
  .refine((r) => (r.lat === null) === (r.lng === null), { message: 'coordinates must come as a pair' });

export interface ParsedDutyPage {
  records: DutyRecord[];
  issues: ParseIssue[];
  blockCount: number;
}

export function parseBeoDutyPage(html: string): ParsedDutyPage {
  const blocks = html.split(BLOCK_MARKER).slice(1);
  const records: DutyRecord[] = [];
  const issues: ParseIssue[] = [];

  blocks.forEach((block, index) => {
    const header = HEADER.exec(block);
    if (!header) {
      issues.push({ index, district: null, message: 'name/district header not found' });
      return;
    }
    const district = normalizeDistrict(header[2]);

    const addressHtml = ADDRESS.exec(block)?.[1] ?? '';
    const [addressPart, ...noteParts] = addressHtml.split(/<br\s*\/?>/i);
    const note = text(noteParts.join(' '));

    const phones = [...block.matchAll(PHONE)].map((m) => text(m[1])).filter(Boolean);
    const coords = COORDS.exec(block);
    const range = RANGE.exec(block)?.[1];
    const [startText, endText] = range ? text(range).split('/') : [];
    const startsAt = startText ? parseTurkishDateTime(startText) : null;
    const endsAt = endText ? parseTurkishDateTime(endText) : null;
    if (!startsAt || !endsAt) {
      issues.push({ index, district, message: 'duty time range missing or not in "dd.MM.yyyy HH:mm / dd.MM.yyyy HH:mm" form' });
      return;
    }

    const candidate = {
      name: text(header[1]),
      district,
      address: text(addressPart ?? ''),
      addressNote: note || null,
      phones,
      lat: coords ? Number(coords[1]) : null,
      lng: coords ? Number(coords[2]) : null,
      startsAt,
      endsAt,
    };
    const parsed = recordSchema.safeParse(candidate);
    if (!parsed.success) {
      const detail = parsed.error.issues.map((i) => `${i.path.join('.') || 'record'}: ${i.message}`).join('; ');
      issues.push({ index, district, message: detail });
      return;
    }
    records.push(parsed.data);
  });

  return { records, issues, blockCount: blocks.length };
}
