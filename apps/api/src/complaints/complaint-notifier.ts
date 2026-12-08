import { Injectable, Logger } from '@nestjs/common';
import type { ComplaintRecord, ComplaintStatus } from './complaint.types';

export type CitizenNotice =
  | { kind: 'STATUS_CHANGED'; to: ComplaintStatus }
  | { kind: 'REPLY' }
  | { kind: 'MERGED' };

/**
 * Outgoing notifications of the complaint module (CLAUDE.md §6.4: push + in-app on every status
 * change; §6.4 SLA: escalate to the unit manager, then to the administration). Delivery (FCM/APNs,
 * e-mail) is plugged in by the push module; until then the logging implementation is used.
 * Implementations must never put complaint text or personal data into a notification.
 */
export abstract class ComplaintNotifier {
  abstract notifyCitizen(complaint: ComplaintRecord, notice: CitizenNotice): Promise<void>;
  /** level 1 = unit manager(s) of complaint.unitId, level 2 = administration (ADMIN). */
  abstract notifyEscalation(complaint: ComplaintRecord, level: number): Promise<void>;
}

@Injectable()
export class LoggingComplaintNotifier extends ComplaintNotifier {
  private readonly logger = new Logger('ComplaintNotifier');

  notifyCitizen(c: ComplaintRecord, notice: CitizenNotice): Promise<void> {
    this.logger.log(`citizen notice ${notice.kind} complaint=${c.trackingNo}`);
    return Promise.resolve();
  }

  notifyEscalation(c: ComplaintRecord, level: number): Promise<void> {
    this.logger.warn(`SLA escalation level=${level} complaint=${c.trackingNo} unit=${c.unitId ?? '-'}`);
    return Promise.resolve();
  }
}

/** Test double that records what would have been sent. */
export class RecordingComplaintNotifier extends ComplaintNotifier {
  readonly citizen: { trackingNo: string; notice: CitizenNotice }[] = [];
  readonly escalations: { trackingNo: string; level: number }[] = [];

  notifyCitizen(c: ComplaintRecord, notice: CitizenNotice): Promise<void> {
    this.citizen.push({ trackingNo: c.trackingNo, notice });
    return Promise.resolve();
  }

  notifyEscalation(c: ComplaintRecord, level: number): Promise<void> {
    this.escalations.push({ trackingNo: c.trackingNo, level });
    return Promise.resolve();
  }
}
