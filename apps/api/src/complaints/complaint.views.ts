import { isOpen } from './complaint-status';
import { COMPLAINT_TEXTS_TR } from './complaint.texts.tr';
import type { MediaView } from './media/complaint-media.service';
import type { CitizenActions, CitizenComplaintDetail } from './complaint.service';
import type {
  ComplaintCategoryRecord,
  ComplaintEventRecord,
  ComplaintEventType,
  ComplaintKind,
  ComplaintRecord,
  ComplaintStatus,
  EventAuthor,
} from './complaint.types';

export interface CategoryView {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  acceptsSubmissions: boolean;
  /** Set when another institution is responsible; the app shows this instead of the form. */
  redirect: { agency: string | null; phone: string | null; note: string | null } | null;
  /** Typical first-response time in hours, shown as an expectation. */
  slaHours: number;
}

export interface CategoryListView {
  emergencyNotice: string;
  categories: CategoryView[];
}

export function categoryListView(categories: ComplaintCategoryRecord[]): CategoryListView {
  return {
    emergencyNotice: COMPLAINT_TEXTS_TR.emergencyNotice,
    categories: categories.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description,
      icon: c.icon,
      acceptsSubmissions: c.acceptsSubmissions,
      redirect: c.acceptsSubmissions
        ? null
        : { agency: c.redirectAgency, phone: c.redirectPhone, note: c.redirectNote },
      slaHours: c.slaHours,
    })),
  };
}

/** Citizen-facing complaint: no assignee, no internal moderation reasons, no idempotency key. */
export interface CitizenComplaintView {
  id: string;
  trackingNo: string;
  kind: ComplaintKind;
  category: { id: string; name: string };
  title: string;
  description: string;
  status: ComplaintStatus;
  unitName: string | null;
  neighborhoodId: string | null;
  lat: number | null;
  lng: number | null;
  addressText: string | null;
  /** While the municipality is working on it: when a response is expected (SLA). */
  expectedBy: Date | null;
  supportCount: number;
  satisfaction: { score: number; note: string | null } | null;
  moderationNotice: string | null;
  createdAt: Date;
  updatedAt: Date;
  resolvedAt: Date | null;
  closedAt: Date | null;
  /** Something changed since the citizen last opened it (in-app notification mark, K-082). */
  hasUpdate: boolean;
}

export function citizenComplaintView(c: ComplaintRecord): CitizenComplaintView {
  return {
    id: c.id,
    trackingNo: c.trackingNo,
    kind: c.kind,
    category: { id: c.categoryId, name: c.categoryName },
    title: c.title,
    description: c.description,
    status: c.status,
    unitName: c.unitName,
    neighborhoodId: c.neighborhoodId,
    lat: c.lat,
    lng: c.lng,
    addressText: c.addressText,
    expectedBy: isOpen(c.status) ? c.slaDueAt : null,
    supportCount: c.supportCount,
    satisfaction: c.satisfactionScore === null ? null : { score: c.satisfactionScore, note: c.satisfactionNote },
    moderationNotice: c.moderationStatus === 'FLAGGED' ? COMPLAINT_TEXTS_TR.moderationNotice : null,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    resolvedAt: c.resolvedAt,
    closedAt: c.closedAt,
    hasUpdate: hasCitizenUpdate(c),
  };
}

export function hasCitizenUpdate(c: Pick<ComplaintRecord, 'citizenUpdateAt' | 'citizenSeenAt'>): boolean {
  return c.citizenUpdateAt !== null && (c.citizenSeenAt === null || c.citizenUpdateAt > c.citizenSeenAt);
}

export interface CitizenEventView {
  id: string;
  type: ComplaintEventType;
  createdAt: Date;
  author: EventAuthor;
  from: ComplaintStatus | null;
  to: ComplaintStatus | null;
  text: string | null;
  score: number | null;
}

/** Whitelist: whatever else a payload carries never reaches the app. */
export function citizenEventView(e: ComplaintEventRecord): CitizenEventView {
  const p = e.payload;
  return {
    id: e.id,
    type: e.type,
    createdAt: e.createdAt,
    author: p.author ?? 'MUNICIPALITY',
    from: p.from ?? null,
    to: p.to ?? null,
    text: typeof p.text === 'string' ? p.text : null,
    score: typeof p.score === 'number' ? p.score : null,
  };
}

export interface CitizenComplaintDetailView {
  complaint: CitizenComplaintView;
  timeline: CitizenEventView[];
  photos: MediaView[];
  actions: CitizenActions;
}

export function citizenDetailView(d: CitizenComplaintDetail): CitizenComplaintDetailView {
  return {
    complaint: citizenComplaintView(d.complaint),
    timeline: d.events.filter((e) => e.visibleToCitizen).map(citizenEventView),
    photos: d.media,
    actions: d.actions,
  };
}
