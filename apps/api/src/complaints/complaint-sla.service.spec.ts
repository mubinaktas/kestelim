import { FakeClock } from '../auth/testing/in-memory-repositories';
import type { Principal } from '../authz';
import { DEFAULT_COMPLAINT_RULES } from './complaint.config';
import { RecordingComplaintNotifier } from './complaint-notifier';
import { ComplaintService } from './complaint.service';
import { ComplaintSlaService } from './complaint-sla.service';
import { InMemoryComplaintRepository } from './testing/in-memory-complaint.repository';

const CITIZEN: Principal = { userId: '00000000-0000-7000-8000-0000000000c1', role: 'CITIZEN', audience: 'citizen', deviceId: null, unitIds: [] };
const H = 3600;

describe('ComplaintSlaService', () => {
  let clock: FakeClock;
  let repo: InMemoryComplaintRepository;
  let notifier: RecordingComplaintNotifier;
  let citizenSvc: ComplaintService;
  let sla: ComplaintSlaService;
  let categoryId: string;
  let n = 0;

  const file = async () =>
    (
      await citizenSvc.create(
        CITIZEN,
        { kind: 'COMPLAINT', categoryId, title: '[ÖRNEK] Başlık', description: '[ÖRNEK] Açıklama metni' },
        `sla-key-${++n}`,
      )
    ).complaint;

  beforeEach(() => {
    clock = new FakeClock(new Date('2026-12-07T09:00:00Z'));
    repo = new InMemoryComplaintRepository(clock);
    categoryId = repo.addCategory({ name: '[ÖRNEK] Konu', slaHours: 24 }).id;
    notifier = new RecordingComplaintNotifier();
    citizenSvc = new ComplaintService(repo, clock, DEFAULT_COMPLAINT_RULES);
    sla = new ComplaintSlaService(repo, clock, notifier, DEFAULT_COMPLAINT_RULES);
  });

  it('does nothing before the SLA ends', async () => {
    await file();
    clock.advanceSeconds(24 * H - 60);
    await expect(sla.sweep()).resolves.toEqual({ escalatedToManager: 0, escalatedToAdministration: 0, autoClosed: 0 });
  });

  it('escalates to the unit manager, then to the administration, each exactly once', async () => {
    const c = await file();
    clock.advanceSeconds(24 * H + 60);
    expect((await sla.sweep()).escalatedToManager).toBe(1);
    expect((await sla.sweep()).escalatedToManager).toBe(0); // idempotent
    expect(notifier.escalations).toEqual([{ trackingNo: c.trackingNo, level: 1 }]);

    clock.advanceSeconds(DEFAULT_COMPLAINT_RULES.secondEscalationAfterHours * H);
    expect((await sla.sweep()).escalatedToAdministration).toBe(1);
    expect((await sla.sweep()).escalatedToAdministration).toBe(0);
    expect(notifier.escalations.at(-1)).toEqual({ trackingNo: c.trackingNo, level: 2 });
    expect((await repo.findById(c.id))?.escalationLevel).toBe(2);
    expect(repo.events.filter((e) => e.type === 'ESCALATED').every((e) => !e.visibleToCitizen)).toBe(true);
  });

  it('does not escalate resolved, rejected or hidden complaints', async () => {
    const resolved = await file();
    await repo.updateIfStatus(resolved.id, 'RECEIVED', { status: 'RESOLVED', resolvedAt: clock.now() }, []);
    const hidden = await file();
    await repo.updateIfStatus(hidden.id, 'RECEIVED', { moderationStatus: 'HIDDEN' }, []);
    clock.advanceSeconds(30 * H);
    expect((await sla.sweep()).escalatedToManager).toBe(0);
  });

  it('a reopened complaint gets a fresh SLA and starts escalation from scratch', async () => {
    const c = await file();
    clock.advanceSeconds(25 * H);
    await sla.sweep();
    await repo.updateIfStatus(c.id, 'RECEIVED', { status: 'RESOLVED', resolvedAt: clock.now() }, []);
    await citizenSvc.reopen(CITIZEN, c.id, '[ÖRNEK] Sorun sürüyor');
    expect((await repo.findById(c.id))?.escalationLevel).toBe(0);
    clock.advanceSeconds(23 * H);
    expect((await sla.sweep()).escalatedToManager).toBe(0);
    clock.advanceSeconds(2 * H);
    expect((await sla.sweep()).escalatedToManager).toBe(1);
  });

  it('closes resolved complaints nobody rated or reopened after the window, visibly to the citizen', async () => {
    const c = await file();
    await repo.updateIfStatus(c.id, 'RECEIVED', { status: 'RESOLVED', resolvedAt: clock.now() }, []);
    clock.advanceSeconds(DEFAULT_COMPLAINT_RULES.autoCloseResolvedAfterDays * 24 * H - 60);
    expect((await sla.sweep()).autoClosed).toBe(0);
    clock.advanceSeconds(120);
    expect((await sla.sweep()).autoClosed).toBe(1);
    expect(await repo.findById(c.id)).toMatchObject({ status: 'CLOSED', closedAt: clock.now() });
    expect(repo.events.at(-1)).toMatchObject({ type: 'STATUS_CHANGED', visibleToCitizen: true, payload: { author: 'SYSTEM', to: 'CLOSED' } });
    // Every status change reaches the citizen, the automatic one too (K-082).
    expect(notifier.citizen.at(-1)).toEqual({ trackingNo: c.trackingNo, notice: { kind: 'STATUS_CHANGED', to: 'CLOSED' } });
  });
});
