import { FakeClock } from '../auth/testing/in-memory-repositories';
import type { Principal } from '../authz';
import { DEFAULT_COMPLAINT_RULES } from './complaint.config';
import { ComplaintService } from './complaint.service';
import { InMemoryComplaintRepository } from './testing/in-memory-complaint.repository';

const citizen = (userId: string): Principal => ({ userId, role: 'CITIZEN', audience: 'citizen', deviceId: null, unitIds: [] });
const ALI = citizen('00000000-0000-7000-8000-0000000000a1');
const AYSE = citizen('00000000-0000-7000-8000-0000000000a2');
const UNIT = '00000000-0000-7000-8000-0000000000f1';

describe('ComplaintService (citizen side)', () => {
  let clock: FakeClock;
  let repo: InMemoryComplaintRepository;
  let service: ComplaintService;
  let categoryId: string;

  const input = (overrides = {}) => ({
    kind: 'COMPLAINT' as const,
    categoryId,
    title: '[ÖRNEK] Lamba yanmıyor',
    description: '[ÖRNEK] Sokağımızdaki lamba üç gündür yanmıyor.',
    ...overrides,
  });

  beforeEach(() => {
    clock = new FakeClock(new Date('2026-12-31T20:30:00Z')); // 23:30 in Istanbul
    repo = new InMemoryComplaintRepository(clock);
    repo.units.set(UNIT, '[ÖRNEK] Fen İşleri Müdürlüğü');
    categoryId = repo.addCategory({ name: '[ÖRNEK] Aydınlatma', defaultUnitId: UNIT, slaHours: 48 }).id;
    service = new ComplaintService(repo, clock, DEFAULT_COMPLAINT_RULES);
  });

  async function resolved(owner = ALI) {
    const { complaint } = await service.create(owner, input(), `key-${Math.random().toString(36).slice(2, 12)}`);
    await repo.updateIfStatus(complaint.id, 'RECEIVED', { status: 'RESOLVED', resolvedAt: clock.now() }, []);
    return complaint;
  }

  describe('create', () => {
    it('numbers the complaint by Istanbul year, routes it to the default unit and sets the SLA', async () => {
      const { complaint, created } = await service.create(ALI, input(), 'key-00000001');
      expect(created).toBe(true);
      expect(complaint).toMatchObject({
        trackingNo: 'KST-2026-000001',
        status: 'RECEIVED',
        unitId: UNIT,
        unitName: '[ÖRNEK] Fen İşleri Müdürlüğü',
        slaDueAt: new Date('2027-01-02T20:30:00Z'),
      });
      clock.advanceSeconds(3600); // 00:30 on 1 January in Istanbul
      const next = await service.create(ALI, input(), 'key-00000002');
      expect(next.complaint.trackingNo).toBe('KST-2027-000001');
    });

    it('returns the first complaint when the same Idempotency-Key is retried', async () => {
      const first = await service.create(ALI, input(), 'retry-key-1');
      const again = await service.create(ALI, input({ title: '[ÖRNEK] farklı başlık' }), 'retry-key-1');
      expect(again).toEqual({ complaint: first.complaint, created: false, photoUploadFailed: false });
      expect(repo.complaints).toHaveLength(1);
      // Another citizen may use the same key without colliding.
      expect((await service.create(AYSE, input(), 'retry-key-1')).created).toBe(true);
    });

    it('records a citizen-visible CREATED event', async () => {
      const { complaint } = await service.create(ALI, input(), 'key-00000003');
      const detail = await service.detailForCitizen(ALI, complaint.trackingNo);
      expect(detail.events).toEqual([expect.objectContaining({ type: 'CREATED', visibleToCitizen: true })]);
      expect(detail.actions).toEqual({ canComment: true, canRate: false, canReopen: false });
    });

    it('sends the citizen to the responsible institution for redirected categories', async () => {
      const other = repo.addCategory({
        name: '[ÖRNEK] Elektrik arızası',
        acceptsSubmissions: false,
        redirectAgency: '[ÖRNEK] Elektrik dağıtım şirketi',
        redirectPhone: '[ÖRNEK] 000',
      }).id;
      await expect(service.create(ALI, input({ categoryId: other }), 'key-00000004')).rejects.toMatchObject({
        code: 'COMPLAINT_CATEGORY_REDIRECTED',
        details: { agency: '[ÖRNEK] Elektrik dağıtım şirketi', phone: '[ÖRNEK] 000' },
      });
    });

    it('rejects inactive or unknown categories, unknown neighborhoods and half locations', async () => {
      const off = repo.addCategory({ name: '[ÖRNEK] Eski', active: false }).id;
      await expect(service.create(ALI, input({ categoryId: off }), 'key-a0000001')).rejects.toMatchObject({
        code: 'COMPLAINT_CATEGORY_INVALID',
      });
      await expect(
        service.create(ALI, input({ neighborhoodId: '00000000-0000-7000-8000-000000000999' }), 'key-a0000002'),
      ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
      await expect(service.create(ALI, input({ lat: 40.2 }), 'key-a0000003')).rejects.toMatchObject({
        code: 'VALIDATION_FAILED',
      });
    });

    it('limits submissions per citizen per rolling day', async () => {
      for (let i = 0; i < DEFAULT_COMPLAINT_RULES.maxPerUserPerDay; i++) {
        await service.create(ALI, input(), `key-limit-${i}`);
      }
      await expect(service.create(ALI, input(), 'key-limit-x')).rejects.toMatchObject({ code: 'COMPLAINT_RATE_LIMITED' });
      clock.advanceSeconds(24 * 3600 + 1);
      await expect(service.create(ALI, input(), 'key-limit-y')).resolves.toMatchObject({ created: true });
    });
  });

  describe('ownership (IDOR)', () => {
    it('hides other citizens’ complaints as NOT_FOUND for every action', async () => {
      const { complaint } = await service.create(ALI, input(), 'key-00000005');
      await expect(service.detailForCitizen(AYSE, complaint.trackingNo)).rejects.toMatchObject({ code: 'NOT_FOUND' });
      await expect(service.addCitizenComment(AYSE, complaint.id, 'merhaba')).rejects.toMatchObject({ code: 'NOT_FOUND' });
      await expect(service.rate(AYSE, complaint.id, 5)).rejects.toMatchObject({ code: 'NOT_FOUND' });
      await expect(service.reopen(AYSE, complaint.id, 'çözülmedi')).rejects.toMatchObject({ code: 'NOT_FOUND' });
      expect((await service.listMine(AYSE, 1, 20)).total).toBe(0);
    });

    it('does not accept a staff token as the owner', async () => {
      const { complaint } = await service.create(ALI, input(), 'key-00000006');
      const staff: Principal = { ...ALI, audience: 'staff', role: 'ADMIN' };
      await expect(service.detailForCitizen(staff, complaint.trackingNo)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    });
  });

  describe('rate and reopen', () => {
    it('rating a resolved complaint closes it', async () => {
      const c = await resolved();
      const detail = await service.rate(ALI, c.id, 4, '  [ÖRNEK] Teşekkürler ');
      expect(detail.complaint).toMatchObject({ status: 'CLOSED', satisfactionScore: 4, satisfactionNote: '[ÖRNEK] Teşekkürler' });
      expect(detail.events.at(-1)).toMatchObject({ type: 'RATED', payload: { score: 4, from: 'RESOLVED', to: 'CLOSED' } });
      expect(detail.actions).toEqual({ canComment: false, canRate: false, canReopen: false });
      await expect(service.rate(ALI, c.id, 5)).rejects.toMatchObject({ code: 'COMPLAINT_STATE_INVALID' });
    });

    it('cannot rate or reopen before the complaint is resolved', async () => {
      const { complaint } = await service.create(ALI, input(), 'key-00000007');
      await expect(service.rate(ALI, complaint.id, 5)).rejects.toMatchObject({ code: 'COMPLAINT_STATE_INVALID' });
      await expect(service.reopen(ALI, complaint.id, 'çözülmedi')).rejects.toMatchObject({
        code: 'COMPLAINT_STATE_INVALID',
      });
    });

    it('reopens with a fresh SLA and counts the reopen', async () => {
      const c = await resolved();
      clock.advanceSeconds(3600);
      const detail = await service.reopen(ALI, c.id, '[ÖRNEK] Lamba yine yanmıyor');
      expect(detail.complaint).toMatchObject({
        status: 'REOPENED',
        reopenCount: 1,
        resolvedAt: null,
        slaDueAt: new Date(clock.now().getTime() + 48 * 3600_000),
      });
      expect(detail.events.at(-1)).toMatchObject({ type: 'REOPENED', visibleToCitizen: true });
    });

    it('refuses to reopen after the window or too many times', async () => {
      const late = await resolved();
      clock.advanceSeconds(DEFAULT_COMPLAINT_RULES.reopenWindowDays * 86_400 + 60);
      await expect(service.reopen(ALI, late.id, 'çok geç kaldım')).rejects.toMatchObject({
        code: 'COMPLAINT_REOPEN_EXPIRED',
      });

      const c = await resolved();
      for (let i = 0; i < DEFAULT_COMPLAINT_RULES.maxReopens; i++) {
        await service.reopen(ALI, c.id, 'yine olmadı');
        await repo.updateIfStatus(c.id, 'REOPENED', { status: 'RESOLVED', resolvedAt: clock.now() }, []);
      }
      await expect(service.reopen(ALI, c.id, 'yine olmadı')).rejects.toMatchObject({ code: 'COMPLAINT_REOPEN_LIMIT' });
    });

    it('a concurrent staff change wins over a stale citizen action (no lost update)', async () => {
      const c = await resolved();
      const stale = await repo.findById(c.id);
      await repo.updateIfStatus(c.id, 'RESOLVED', { status: 'IN_PROGRESS' }, []);
      jest.spyOn(repo, 'findById').mockResolvedValueOnce(stale);
      await expect(service.rate(ALI, c.id, 5)).rejects.toMatchObject({ code: 'COMPLAINT_STATE_INVALID' });
      expect((await repo.findById(c.id))?.status).toBe('IN_PROGRESS');
    });
  });

  it('comments are allowed until the complaint is closed or rejected', async () => {
    const { complaint } = await service.create(ALI, input(), 'key-00000008');
    const detail = await service.addCitizenComment(ALI, complaint.id, '  [ÖRNEK] Gece daha kötü  ');
    expect(detail.events.at(-1)).toMatchObject({ type: 'COMMENT', payload: { author: 'CITIZEN', text: '[ÖRNEK] Gece daha kötü' } });
    await repo.updateIfStatus(complaint.id, 'RECEIVED', { status: 'REJECTED' }, []);
    await expect(service.addCitizenComment(ALI, complaint.id, 'ek bilgi')).rejects.toMatchObject({
      code: 'COMPLAINT_STATE_INVALID',
    });
  });

  it('lists my complaints newest first with paging', async () => {
    for (let i = 0; i < 3; i++) {
      await service.create(ALI, input({ title: `[ÖRNEK] Bildirim ${i}` }), `key-page-${i}`);
      clock.advanceSeconds(60);
    }
    const page = await service.listMine(ALI, 1, 2);
    expect(page.total).toBe(3);
    expect(page.items.map((c) => c.title)).toEqual(['[ÖRNEK] Bildirim 2', '[ÖRNEK] Bildirim 1']);
    expect((await service.listMine(ALI, 2, 2)).items.map((c) => c.title)).toEqual(['[ÖRNEK] Bildirim 0']);
  });
});
