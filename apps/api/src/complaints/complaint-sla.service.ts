import { Inject, Injectable, Logger } from '@nestjs/common';
import { Clock } from '../common/clock';
import { COMPLAINT_RULES, ComplaintRules } from './complaint.config';
import { ComplaintNotifier } from './complaint-notifier';
import { ComplaintRepository } from './complaint.repositories';

const HOUR_MS = 3_600_000;
const BATCH = 200;

export interface SweepResult {
  escalatedToManager: number;
  escalatedToAdministration: number;
  autoClosed: number;
}

/**
 * Periodic SLA job (CLAUDE.md §6.4 "SLA ve yükseltme"):
 *  1. SLA missed → level 1, the unit manager is notified;
 *  2. still open `secondEscalationAfterHours` later → level 2, the administration is notified;
 *  3. RESOLVED but neither rated nor reopened within the reopen window → CLOSED by the system.
 * Idempotent and safe to run concurrently (compare-and-set on level / status); run it every few
 * minutes from the scheduler (`npm run complaints:sweep`).
 */
@Injectable()
export class ComplaintSlaService {
  private readonly logger = new Logger(ComplaintSlaService.name);

  constructor(
    private readonly repo: ComplaintRepository,
    private readonly clock: Clock,
    private readonly notifier: ComplaintNotifier,
    @Inject(COMPLAINT_RULES) private readonly rules: ComplaintRules,
  ) {}

  async sweep(): Promise<SweepResult> {
    const now = this.clock.now();
    const result: SweepResult = { escalatedToManager: 0, escalatedToAdministration: 0, autoClosed: 0 };

    for (const c of await this.repo.findOverdue(0, now, BATCH)) {
      const updated = await this.repo.escalate(c.id, 0, 1, {
        actorId: null,
        type: 'ESCALATED',
        payload: { author: 'SYSTEM', level: 1, slaDueAt: c.slaDueAt.toISOString() },
        visibleToCitizen: false,
      });
      if (!updated) continue;
      result.escalatedToManager++;
      await this.notifier.notifyEscalation(updated, 1);
    }

    const secondDue = new Date(now.getTime() - this.rules.secondEscalationAfterHours * HOUR_MS);
    for (const c of await this.repo.findOverdue(1, secondDue, BATCH)) {
      const updated = await this.repo.escalate(c.id, 1, 2, {
        actorId: null,
        type: 'ESCALATED',
        payload: { author: 'SYSTEM', level: 2, slaDueAt: c.slaDueAt.toISOString() },
        visibleToCitizen: false,
      });
      if (!updated) continue;
      result.escalatedToAdministration++;
      await this.notifier.notifyEscalation(updated, 2);
    }

    const closeBefore = new Date(now.getTime() - this.rules.autoCloseResolvedAfterDays * 24 * HOUR_MS);
    for (const c of await this.repo.findResolvedBefore(closeBefore, BATCH)) {
      const updated = await this.repo.updateIfStatus(c.id, 'RESOLVED', { status: 'CLOSED', closedAt: now }, [
        {
          actorId: null,
          type: 'STATUS_CHANGED',
          payload: { author: 'SYSTEM', from: 'RESOLVED', to: 'CLOSED' },
          visibleToCitizen: true,
        },
      ]);
      if (updated) {
        result.autoClosed++;
        await this.notifier.notifyCitizen(updated, { kind: 'STATUS_CHANGED', to: 'CLOSED' });
      }
    }

    if (result.escalatedToManager || result.escalatedToAdministration || result.autoClosed) {
      this.logger.log(
        `SLA sweep: escalated L1=${result.escalatedToManager} L2=${result.escalatedToAdministration} autoClosed=${result.autoClosed}`,
      );
    }
    return result;
  }
}
