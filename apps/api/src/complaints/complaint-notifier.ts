import { Injectable, Logger } from '@nestjs/common';
import { Clock } from '../common/clock';
import { COMPLAINT_STATUS_TR, PUSH_TR } from '../notifications/messages.tr';
import type { PushMessage } from '../notifications/push-sender';
import { UserNotifier } from '../notifications/user-notifier';
import { ComplaintRepository } from './complaint.repositories';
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

/** Push text for a notice: tracking number and status only, never the complaint text (K-082). */
export function citizenPush(c: Pick<ComplaintRecord, 'id' | 'trackingNo'>, notice: CitizenNotice): PushMessage {
  const text =
    notice.kind === 'REPLY'
      ? PUSH_TR.complaintReply(c.trackingNo)
      : notice.kind === 'MERGED'
        ? PUSH_TR.complaintMerged(c.trackingNo)
        : PUSH_TR.complaintStatus(c.trackingNo, COMPLAINT_STATUS_TR[notice.to].label, COMPLAINT_STATUS_TR[notice.to].hint);
  return { ...text, data: { type: 'complaint', id: c.id, trackingNo: c.trackingNo } };
}

/**
 * Citizen notices go out as a push to the citizen's devices (topic `complaintUpdates`, on by
 * default, K-029) and as the in-app "new" mark on their complaint list (K-082). Escalations go to
 * staff, who use the web panel without push devices: logged until e-mail delivery exists.
 * Complaints entered on behalf of a citizen without an account (phone/desk, K-048) have no user
 * and get neither. Failures never undo the status change that triggered them.
 */
@Injectable()
export class PushComplaintNotifier extends ComplaintNotifier {
  private readonly log = new Logger('ComplaintNotifier');

  constructor(
    private readonly users: UserNotifier,
    private readonly repo: ComplaintRepository,
    private readonly clock: Clock,
  ) {
    super();
  }

  async notifyCitizen(c: ComplaintRecord, notice: CitizenNotice): Promise<void> {
    if (!c.userId) return;
    try {
      await this.repo.markCitizenUpdate(c.id, this.clock.now());
    } catch (err) {
      this.log.error(`in-app mark failed complaint=${c.trackingNo}: ${err instanceof Error ? err.message : String(err)}`);
    }
    await this.users.notify([c.userId], citizenPush(c, notice), 'complaintUpdates');
  }

  notifyEscalation(c: ComplaintRecord, level: number): Promise<void> {
    this.log.warn(`SLA escalation level=${level} complaint=${c.trackingNo} unit=${c.unitId ?? '-'}`);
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
