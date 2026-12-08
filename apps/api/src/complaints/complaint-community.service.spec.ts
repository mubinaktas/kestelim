import { FakeClock } from '../auth/testing/in-memory-repositories';
import type { Principal } from '../authz';
import { DEFAULT_COMPLAINT_RULES } from './complaint.config';
import { ComplaintService } from './complaint.service';
import { citizenDetailView, citizenComplaintView } from './complaint.views';
import { InMemoryComplaintRepository } from './testing/in-memory-complaint.repository';

const citizen = (n: number): Principal => ({
  userId: `00000000-0000-7000-8000-0000000000${String(n).padStart(2, '0')}`,
  role: 'CITIZEN',
  audience: 'citizen',
  deviceId: null,
  unitIds: [],
});
const OWNER = citizen(1);
const NEIGHBOUR = citizen(2);

// [ÖRNEK] coordinates near Kestel; 0.001° latitude ≈ 111 m.
const LAT = 40.2;
const LNG = 29.21;

describe('ComplaintService — moderation, similar complaints, "Ben de yaşıyorum"', () => {
  let clock: FakeClock;
  let repo: InMemoryComplaintRepository;
  let service: ComplaintService;
  let categoryId: string;
  let otherCategoryId: string;

  const create = (p: Principal, key: string, extra: Record<string, unknown> = {}) =>
    service.create(
      p,
      {
        kind: 'COMPLAINT',
        categoryId,
        title: '[ÖRNEK] Çukur var',
        description: '[ÖRNEK] Yolun ortasında derin bir çukur var.',
        lat: LAT,
        lng: LNG,
        ...extra,
      },
      key,
    );

  beforeEach(() => {
    clock = new FakeClock(new Date('2026-12-07T09:00:00Z'));
    repo = new InMemoryComplaintRepository(clock);
    categoryId = repo.addCategory({ name: '[ÖRNEK] Yol' }).id;
    otherCategoryId = repo.addCategory({ name: '[ÖRNEK] Park' }).id;
    service = new ComplaintService(repo, clock, DEFAULT_COMPLAINT_RULES);
  });

  describe('moderation pre-check', () => {
    it('holds insulting or personal-data complaints for review and tells the citizen politely', async () => {
      const { complaint } = await create(OWNER, 'mod-key-01', { description: '[ÖRNEK] Beni 0532 111 22 33 numarasından arayın' });
      expect(complaint).toMatchObject({ moderationStatus: 'FLAGGED', moderationReasons: ['PERSONAL_DATA'] });
      const view = citizenComplaintView(complaint);
      expect(view.moderationNotice).toContain('ön incelemeden');
      expect(JSON.stringify(view)).not.toContain('PERSONAL_DATA');
    });

    it('leaves ordinary complaints CLEAN', async () => {
      const { complaint } = await create(OWNER, 'mod-key-02');
      expect(complaint.moderationStatus).toBe('CLEAN');
      expect(citizenComplaintView(complaint).moderationNotice).toBeNull();
    });

    it('marks flagged comments for staff without showing the flag to the citizen', async () => {
      const { complaint } = await create(OWNER, 'mod-key-03');
      const detail = await service.addCitizenComment(OWNER, complaint.id, 'şerefsizler hâlâ gelmedi');
      expect(detail.events.at(-1)?.payload).toMatchObject({ flagged: true, moderationReasons: ['PROFANITY'] });
      expect(JSON.stringify(citizenDetailView(detail))).not.toMatch(/flagged|PROFANITY/);
    });

    it('precheck reports reasons without storing anything', () => {
      expect(service.precheck('Başlık', 'TC 10000000146')).toEqual({ flagged: true, reasons: ['PERSONAL_DATA'] });
      expect(repo.complaints).toHaveLength(0);
    });
  });

  describe('similar complaints', () => {
    it('finds open complaints of the same category within 150 m, nearest first, never my own', async () => {
      const near = (await create(OWNER, 'sim-01', { lat: LAT + 0.0005 })).complaint; // ~56 m
      const nearer = (await create(OWNER, 'sim-02', { lat: LAT + 0.0002 })).complaint; // ~22 m
      await create(OWNER, 'sim-03', { lat: LAT + 0.002 }); // ~222 m: too far
      await create(OWNER, 'sim-04', { categoryId: otherCategoryId }); // other category
      await create(NEIGHBOUR, 'sim-05'); // the caller's own

      const result = await service.similar(NEIGHBOUR, categoryId, LAT, LNG);
      expect(result.map((c) => c.id)).toEqual([nearer.id, near.id]);
      expect(result[0]).toMatchObject({ distanceMeters: 20, categoryName: '[ÖRNEK] Yol', supportedByMe: false });
      expect(Object.keys(result[0])).not.toEqual(expect.arrayContaining(['title', 'description', 'userId', 'trackingNo']));
    });

    it('ignores closed, rejected, merged, hidden and older-than-14-days complaints', async () => {
      const closed = (await create(OWNER, 'old-01')).complaint;
      await repo.updateIfStatus(closed.id, 'RECEIVED', { status: 'REJECTED' }, []);
      const hidden = (await create(OWNER, 'old-02')).complaint;
      await repo.updateIfStatus(hidden.id, 'RECEIVED', { moderationStatus: 'HIDDEN' }, []);
      const merged = (await create(OWNER, 'old-03')).complaint;
      await repo.updateIfStatus(merged.id, 'RECEIVED', { duplicateOfId: closed.id }, []);
      await create(OWNER, 'old-04');
      clock.advanceSeconds(15 * 86_400);
      expect(await service.similar(NEIGHBOUR, categoryId, LAT, LNG)).toEqual([]);
    });
  });

  describe('Ben de yaşıyorum', () => {
    it('counts one support per citizen and shows it in the similar list', async () => {
      const { complaint } = await create(OWNER, 'sup-01');
      await expect(service.support(NEIGHBOUR, complaint.id)).resolves.toEqual({ supportCount: 1, alreadySupported: false });
      await expect(service.support(NEIGHBOUR, complaint.id)).resolves.toEqual({ supportCount: 1, alreadySupported: true });
      expect((await service.similar(NEIGHBOUR, categoryId, LAT, LNG))[0]).toMatchObject({ supportCount: 1, supportedByMe: true });
      expect(repo.events.filter((e) => e.type === 'SUPPORTED')).toEqual([expect.objectContaining({ visibleToCitizen: false })]);
    });

    it('raises the priority to HIGH at the threshold, once', async () => {
      const { complaint } = await create(OWNER, 'sup-02');
      for (let i = 2; i < 2 + DEFAULT_COMPLAINT_RULES.supportsForHighPriority; i++) await service.support(citizen(i), complaint.id);
      expect((await repo.findById(complaint.id))?.priority).toBe('HIGH');
      await service.support(citizen(40), complaint.id);
      expect(repo.events.filter((e) => e.type === 'PRIORITY_CHANGED')).toHaveLength(1);
    });

    it('refuses own, closed and unknown complaints', async () => {
      const { complaint } = await create(OWNER, 'sup-03');
      await expect(service.support(OWNER, complaint.id)).rejects.toMatchObject({ code: 'COMPLAINT_STATE_INVALID' });
      await repo.updateIfStatus(complaint.id, 'RECEIVED', { status: 'REJECTED' }, []);
      await expect(service.support(NEIGHBOUR, complaint.id)).rejects.toMatchObject({ code: 'COMPLAINT_STATE_INVALID' });
      await expect(service.support(NEIGHBOUR, '00000000-0000-7000-8000-000000000999')).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
    });
  });
});
