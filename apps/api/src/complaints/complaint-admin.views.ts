import { isOpen } from './complaint-status';
import type { StaffComplaintDetail } from './complaint-admin.service';
import type { CitizenContact } from './complaint.repositories';
import type { ComplaintEventRecord, ComplaintRecord } from './complaint.types';
import type { MediaView } from './media/complaint-media.service';

export type StaffComplaintView = ComplaintRecord & { slaBreached: boolean };

export function staffComplaintView(c: ComplaintRecord, now: Date): StaffComplaintView {
  return { ...c, slaBreached: isOpen(c.status) && c.slaDueAt < now };
}

export interface StaffEventView {
  id: string;
  type: ComplaintEventRecord['type'];
  actorId: string | null;
  /** Who acted: a panel account (`actorName` is its name), the citizen, or the system (SLA jobs, anonymized accounts). */
  actorKind: 'STAFF' | 'CITIZEN' | 'SYSTEM';
  actorName: string | null;
  visibleToCitizen: boolean;
  payload: ComplaintEventRecord['payload'];
  createdAt: Date;
}

export interface StaffComplaintDetailView {
  complaint: StaffComplaintView;
  timeline: StaffEventView[];
  photos: MediaView[];
  citizen: CitizenContact | null;
}

export function staffDetailView(d: StaffComplaintDetail, now: Date): StaffComplaintDetailView {
  return {
    complaint: staffComplaintView(d.complaint, now),
    timeline: d.events.map((e) => ({
      id: e.id,
      type: e.type,
      actorId: e.actorId,
      actorKind: !e.actorId ? 'SYSTEM' : d.staffNames.has(e.actorId) ? 'STAFF' : 'CITIZEN',
      actorName: e.actorId ? (d.staffNames.get(e.actorId) ?? null) : null,
      visibleToCitizen: e.visibleToCitizen,
      payload: e.payload,
      createdAt: e.createdAt,
    })),
    photos: d.media,
    citizen: d.citizen,
  };
}
