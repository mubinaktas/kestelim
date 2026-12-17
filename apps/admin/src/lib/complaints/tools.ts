/**
 * Helpers for complaint entry on behalf of a citizen, staff photos and reports (K-046…K-048, K-077).
 * Limits mirror apps/api (complaint-admin.dto.ts OnBehalfComplaintDto, media MAX_PHOTOS_PER_KIND / MAX_UPLOAD_BYTES,
 * report range ≤ 366 days).
 */
import { addDays } from '../pharmacy/shifts.ts';

export type OnBehalfInput = { categoryId: string; title: string; description: string; contactName: string; contactPhone: string };
export type OnBehalfProblem = 'CATEGORY' | 'TITLE' | 'DESCRIPTION' | 'CONTACT' | 'PHONE';

/** A phone number is required unless a name is given: without either the unit cannot call back (§9). */
export function onBehalfProblems(i: OnBehalfInput): OnBehalfProblem[] {
  const out: OnBehalfProblem[] = [];
  if (!i.categoryId) out.push('CATEGORY');
  const title = i.title.trim().length;
  if (title < 5 || title > 120) out.push('TITLE');
  const desc = i.description.trim().length;
  if (desc < 10 || desc > 2000) out.push('DESCRIPTION');
  const phone = i.contactPhone.replace(/[\s()-]/g, '');
  if (!phone && !i.contactName.trim()) out.push('CONTACT');
  else if (phone && !/^(\+90|0)?\d{10}$/.test(phone)) out.push('PHONE');
  return out;
}

export const MAX_PHOTOS = 5;
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
export type PhotoProblem = 'NONE' | 'TOO_MANY' | 'TOO_BIG' | 'NOT_IMAGE';

export function photoProblem(files: ReadonlyArray<{ size: number; type: string }>): PhotoProblem | null {
  if (!files.length) return 'NONE';
  if (files.length > MAX_PHOTOS) return 'TOO_MANY';
  if (files.some((f) => !/^image\/(jpeg|png|webp|heic|heif)$/.test(f.type))) return 'NOT_IMAGE';
  if (files.some((f) => f.size > MAX_PHOTO_BYTES)) return 'TOO_BIG';
  return null;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Report window from the address bar: default the last 30 days up to today; at most 366 days, never reversed. */
export function reportRange(from: string, to: string, today: string): { from: string; to: string } {
  const end = DAY.test(to) && to <= today ? to : today;
  let start = DAY.test(from) && from <= end ? from : addDays(end, -29);
  if (start < addDays(end, -365)) start = addDays(end, -365);
  return { from: start, to: end };
}

/** 0.873 → "%87"; null → "—" (Turkish puts the sign first). */
export function percent(rate: number | null): string {
  return rate === null ? '—' : `%${Math.round(rate * 100)}`;
}

/** Hours as "2 gün 5 sa" / "5 sa" / "40 dk"; null → "—". */
export function duration(hours: number | null): string {
  if (hours === null) return '—';
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} dk`;
  const h = Math.round(hours);
  const d = Math.floor(h / 24);
  return d ? `${d} gün ${h % 24} sa` : `${h} sa`;
}
