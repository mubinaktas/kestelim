/**
 * Lost & found moderation (apps/api lost-found, K-088 + citizen reports K-126; panel K-143). Pure helpers: which
 * list a tab asks for, and which moderator actions a post allows (mirrors the API's state checks so a button that
 * would only answer 409 is not shown).
 */
export type LostFoundStatus = 'PENDING_REVIEW' | 'PUBLISHED' | 'REJECTED' | 'CLOSED';
export type LostFoundPhoto = { id: string; mime: string; width: number | null; height: number | null; url: string | null; thumbUrl: string | null };
export type LostFoundReport = { reason: 'SPAM' | 'SCAM' | 'OFFENSIVE' | 'PERSONAL_DATA' | 'OTHER'; note: string | null; createdAt: string; reviewedAt: string | null };
export type AdminLostFound = {
  id: string;
  kind: 'LOST' | 'FOUND';
  category: string;
  title: string;
  description: string;
  placeText: string | null;
  neighborhoodId: string | null;
  neighborhoodName: string | null;
  eventDate: string;
  publishedAt: string | null;
  status: LostFoundStatus;
  closeReason: 'RESOLVED' | 'WITHDRAWN' | 'EXPIRED' | 'REMOVED' | null;
  photos: LostFoundPhoto[];
  contactPhone: string | null;
  moderationReasons: string[];
  rejectionReason: string | null;
  expiresAt: string;
  createdAt: string;
  userId: string | null;
  openReportCount: number;
  reports: LostFoundReport[];
};
export type LostFoundList = { items: AdminLostFound[]; total: number; page: number; limit: number };

export const LOST_FOUND_VIEWS = ['queue', 'reported', 'published', 'rejected', 'closed'] as const;
export type LostFoundView = (typeof LOST_FOUND_VIEWS)[number];
export const LOST_FOUND_CATEGORIES = ['PET', 'DOCUMENT', 'KEYS', 'PHONE', 'WALLET', 'BAG', 'JEWELRY', 'CLOTHING', 'OTHER'] as const;

export function parseView(v: string | undefined): LostFoundView {
  return (LOST_FOUND_VIEWS as readonly string[]).includes(v ?? '') ? (v as LostFoundView) : 'queue';
}

/**
 * Query of `GET /admin/lost-found` for a tab. The review queue comes oldest first from the API; "reported" lists
 * published posts with unreviewed citizen reports, most reported first (K-126).
 */
export function viewQuery(view: LostFoundView): Record<string, string> {
  switch (view) {
    case 'queue':
      return { status: 'PENDING_REVIEW' };
    case 'reported':
      return { status: 'PUBLISHED', reported: 'true' };
    case 'published':
      return { status: 'PUBLISHED' };
    case 'rejected':
      return { status: 'REJECTED' };
    case 'closed':
      return { status: 'CLOSED' };
  }
}

export type LostFoundAction = 'approve' | 'reject' | 'remove' | 'dismissReports';

/** approve / reject only while waiting for review; remove while open; dismissing reports only on a published post that has some. */
export function actionsFor(p: Pick<AdminLostFound, 'status' | 'openReportCount'>): LostFoundAction[] {
  if (p.status === 'PENDING_REVIEW') return ['approve', 'reject', 'remove'];
  if (p.status === 'PUBLISHED') return p.openReportCount > 0 ? ['dismissReports', 'remove'] : ['remove'];
  return [];
}

export const REJECT_REASON_MIN = 3;
export const REJECT_REASON_MAX = 300;

/** The rejection reason is shown to the poster: 3-300 characters after trimming (RejectLostFoundDto). */
export function rejectReasonOk(reason: string): boolean {
  const r = reason.trim();
  return r.length >= REJECT_REASON_MIN && r.length <= REJECT_REASON_MAX;
}

/** Only the reports a moderator has not looked at yet, newest first. */
export function openReports(reports: LostFoundReport[]): LostFoundReport[] {
  return reports.filter((r) => !r.reviewedAt).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

/** "+90 5xx xxx xx 12" → "+90 5** *** ** 12": phones are shown masked until the moderator asks (CLAUDE.md §10.2). */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '••';
  return `${'•'.repeat(Math.max(0, digits.length - 2))}${digits.slice(-2)}`;
}
