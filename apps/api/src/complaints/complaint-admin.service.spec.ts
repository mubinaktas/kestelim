import type { Role } from '../auth/auth.types';
import { FakeClock } from '../auth/testing/in-memory-repositories';
import type { Principal } from '../authz';
import { DEFAULT_COMPLAINT_RULES } from './complaint.config';
import { ComplaintAdminService, InboxQuery } from './complaint-admin.service';
import { RecordingComplaintNotifier } from './complaint-notifier';
import { ComplaintService } from './complaint.service';
import { citizenDetailView } from './complaint.views';
import { InMemoryComplaintRepository } from './testing/in-memory-complaint.repository';

const UNIT_A = '00000000-0000-7000-8000-00000000000a';
const UNIT_B = '00000000-0000-7000-8000-00000000000b';
const CITIZEN: Principal = { userId: '00000000-0000-7000-8000-0000000000c1', role: 'CITIZEN', audience: 'citizen', deviceId: null, unitIds: [] };
const staff = (role: Role, unitIds: string[] = [], n = 1): Principal => ({
  userId: `00000000-0000-7000-8000-0000000000${role === 'STAFF' ? 'd' : 'e'}${n}`,
  role,
  audience: 'staff',
  deviceId: null,
  unitIds,
});
const STAFF_A = staff('STAFF', [UNIT_A]);
const STAFF_B = staff('STAFF', [UNIT_B], 2);
const MANAGER_A = staff('UNIT_MANAGER', [UNIT_A]);
const ADMIN = staff('ADMIN', [], 9);
const EDITOR = staff('CONTENT_EDITOR', [UNIT_A], 8);

const inbox = (over: Partial<InboxQuery> = {}): InboxQuery => ({ moderation: 'VISIBLE', page: 1, pageSize: 25, ...over });

describe('ComplaintAdminService', () => {
  let clock: FakeClock;
  let repo: InMemoryComplaintRepository;
  let notifier: RecordingComplaintNotifier;
  let citizenSvc: ComplaintService;
  let svc: ComplaintAdminService;
  let catA: string;
  let catNone: string;
  let n = 0;

  const file = async (categoryId = catA, description = '[ÖRNEK] Uzun açıklama metni burada.') =>
    (await citizenSvc.create(CITIZEN, { kind: 'COMPLAINT', categoryId, title: '[ÖRNEK] Başlık', description }, `adm-key-${++n}`))
      .complaint;

  beforeEach(() => {
    clock = new FakeClock(new Date('2026-12-07T09:00:00Z'));
    repo = new InMemoryComplaintRepository(clock);
    repo.units.set(UNIT_A, '[ÖRNEK] A Müdürlüğü');
    repo.units.set(UNIT_B, '[ÖRNEK] B Müdürlüğü');
    repo.staff.set(UNIT_A, new Set([STAFF_A.userId, MANAGER_A.userId]));
    repo.staff.set(UNIT_B, new Set([STAFF_B.userId]));
    repo.contacts.set(CITIZEN.userId, { fullName: '[ÖRNEK] Vatandaş', phoneE164: '+905320000000' });
    catA = repo.addCategory({ name: '[ÖRNEK] A konusu', defaultUnitId: UNIT_A, slaHours: 24 }).id;
    catNone = repo.addCategory({ name: '[ÖRNEK] Sahipsiz konu' }).id;
    notifier = new RecordingComplaintNotifier();
    citizenSvc = new ComplaintService(repo, clock, DEFAULT_COMPLAINT_RULES);
    svc = new ComplaintAdminService(repo, clock, notifier);
  });

  describe('unit scope (IDOR)', () => {
    it('shows each unit only its own complaints; ADMIN sees all incl. unassigned', async () => {
      const a = await file();
      const none = await file(catNone);
      expect((await svc.inbox(STAFF_A, inbox())).items.map((c) => c.id)).toEqual([a.id]);
      expect((await svc.inbox(STAFF_B, inbox())).items).toEqual([]);
      expect((await svc.inbox(EDITOR, inbox())).items).toEqual([]);
      expect((await svc.inbox(ADMIN, inbox())).items.map((c) => c.id).sort()).toEqual([a.id, none.id].sort());
    });

    it('answers 404 for another unit’s or an unassigned complaint on every action', async () => {
      const a = await file();
      const none = await file(catNone);
      for (const [p, id] of [
        [STAFF_B, a.id],
        [STAFF_A, none.id],
        [EDITOR, a.id],
      ] as const) {
        await expect(svc.detail(p, id)).rejects.toMatchObject({ code: 'NOT_FOUND' });
        await expect(svc.reply(p, id, 'merhaba')).rejects.toMatchObject({ code: 'NOT_FOUND' });
        await expect(svc.note(p, id, 'not')).rejects.toMatchObject({ code: 'NOT_FOUND' });
        await expect(svc.changeStatus(p, id, 'TRIAGED')).rejects.toMatchObject({ code: 'NOT_FOUND' });
        await expect(svc.assign(p, id, {})).rejects.toMatchObject({ code: 'NOT_FOUND' });
      }
    });

    it('gives unit staff the citizen contact to call back', async () => {
      const a = await file();
      expect((await svc.detail(STAFF_A, a.id)).citizen).toEqual({ fullName: '[ÖRNEK] Vatandaş', phoneE164: '+905320000000' });
    });
  });

  describe('assign', () => {
    it('assigns to a staff member of the unit and moves RECEIVED → ASSIGNED', async () => {
      const a = await file();
      const d = await svc.assign(STAFF_A, a.id, { assigneeId: STAFF_A.userId });
      expect(d.complaint).toMatchObject({ status: 'ASSIGNED', assigneeId: STAFF_A.userId, unitId: UNIT_A });
      expect(notifier.citizen).toEqual([{ trackingNo: a.trackingNo, notice: { kind: 'STATUS_CHANGED', to: 'ASSIGNED' } }]);
      await expect(svc.assign(STAFF_A, a.id, { assigneeId: STAFF_B.userId })).rejects.toMatchObject({
        code: 'COMPLAINT_ASSIGNEE_INVALID',
      });
    });

    it('lets only managers move a complaint to another unit, which then owns it', async () => {
      const a = await file();
      await expect(svc.assign(STAFF_A, a.id, { unitId: UNIT_B })).rejects.toMatchObject({ code: 'FORBIDDEN' });
      const d = await svc.assign(MANAGER_A, a.id, { unitId: UNIT_B });
      expect(d.complaint).toMatchObject({ unitId: UNIT_B, unitName: '[ÖRNEK] B Müdürlüğü', assigneeId: null });
      await expect(svc.detail(STAFF_A, a.id)).rejects.toMatchObject({ code: 'NOT_FOUND' });
      await expect(svc.detail(STAFF_B, a.id)).resolves.toBeDefined();
    });

    it('lets ADMIN route an unassigned complaint to a unit', async () => {
      const none = await file(catNone);
      await expect(svc.assign(ADMIN, none.id, {})).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
      expect((await svc.assign(ADMIN, none.id, { unitId: UNIT_A })).complaint.unitId).toBe(UNIT_A);
    });
  });

  describe('status', () => {
    it('walks the workflow and requires an explanation for RESOLVED / REJECTED', async () => {
      const a = await file();
      await svc.changeStatus(STAFF_A, a.id, 'TRIAGED');
      await svc.changeStatus(STAFF_A, a.id, 'IN_PROGRESS');
      await expect(svc.changeStatus(STAFF_A, a.id, 'RESOLVED')).rejects.toMatchObject({ code: 'COMPLAINT_MESSAGE_REQUIRED' });
      const d = await svc.changeStatus(STAFF_A, a.id, 'RESOLVED', '[ÖRNEK] Lamba değiştirildi.');
      expect(d.complaint).toMatchObject({ status: 'RESOLVED', resolvedAt: clock.now() });
      await expect(svc.changeStatus(STAFF_A, a.id, 'TRIAGED')).rejects.toMatchObject({ code: 'COMPLAINT_STATE_INVALID' });

      // The citizen sees the explanation signed by the municipality and can now rate.
      const citizenView = citizenDetailView(await citizenSvc.detailForCitizen(CITIZEN, a.trackingNo));
      expect(citizenView.timeline.at(-1)).toMatchObject({ author: 'MUNICIPALITY', to: 'RESOLVED', text: '[ÖRNEK] Lamba değiştirildi.' });
      expect(citizenView.actions.canRate).toBe(true);
    });
  });

  describe('replies and internal notes', () => {
    it('shows replies to the citizen but never internal notes or staff ids', async () => {
      const a = await file();
      await svc.note(STAFF_A, a.id, '[ÖRNEK] Ekip yarın gidecek, iç not');
      await svc.reply(STAFF_A, a.id, '[ÖRNEK] Ekibimiz yarın bölgede olacak.');
      const staffView = await svc.detail(STAFF_A, a.id);
      expect(staffView.events.map((e) => e.type)).toEqual(['CREATED', 'COMMENT', 'COMMENT']);

      const citizenView = citizenDetailView(await citizenSvc.detailForCitizen(CITIZEN, a.trackingNo));
      expect(citizenView.timeline.map((e) => e.text)).toEqual([null, '[ÖRNEK] Ekibimiz yarın bölgede olacak.']);
      expect(JSON.stringify(citizenView)).not.toContain(STAFF_A.userId);
      expect(JSON.stringify(citizenView)).not.toContain('iç not');
      expect(notifier.citizen.at(-1)?.notice).toEqual({ kind: 'REPLY' });
    });
  });

  describe('moderation queue', () => {
    it('keeps flagged complaints away from plain staff until a manager approves', async () => {
      const flagged = await file(catA, '[ÖRNEK] Beni 0532 111 22 33 numarasından arayın');
      expect((await svc.inbox(STAFF_A, inbox())).items).toEqual([]);
      await expect(svc.inbox(STAFF_A, inbox({ moderation: 'FLAGGED' }))).rejects.toMatchObject({ code: 'FORBIDDEN' });
      await expect(svc.detail(STAFF_A, flagged.id)).rejects.toMatchObject({ code: 'NOT_FOUND' });
      expect((await svc.inbox(MANAGER_A, inbox({ moderation: 'FLAGGED' }))).items.map((c) => c.id)).toEqual([flagged.id]);
      await expect(svc.assign(MANAGER_A, flagged.id, {})).rejects.toMatchObject({ code: 'COMPLAINT_STATE_INVALID' });

      await svc.moderate(MANAGER_A, flagged.id, 'APPROVE');
      expect((await svc.inbox(STAFF_A, inbox())).items.map((c) => c.id)).toEqual([flagged.id]);
      await expect(svc.moderate(MANAGER_A, flagged.id, 'HIDE')).rejects.toMatchObject({ code: 'COMPLAINT_STATE_INVALID' });
    });

    it('hiding rejects the complaint with a polite explanation for the citizen', async () => {
      const flagged = await file(catA, '[ÖRNEK] şerefsizler hâlâ gelmedi');
      await expect(svc.moderate(STAFF_A, flagged.id, 'HIDE')).rejects.toMatchObject({ code: 'FORBIDDEN' });
      const d = await svc.moderate(MANAGER_A, flagged.id, 'HIDE');
      expect(d.complaint).toMatchObject({ moderationStatus: 'HIDDEN', status: 'REJECTED' });
      const citizenView = citizenDetailView(await citizenSvc.detailForCitizen(CITIZEN, flagged.trackingNo));
      expect(citizenView.timeline.at(-1)).toMatchObject({ to: 'REJECTED' });
      expect(citizenView.timeline.at(-1)?.text).toContain('işleme alınamadı');
    });
  });

  describe('merge', () => {
    it('closes the duplicate, links it and counts its owner as a supporter of the remaining one', async () => {
      const OTHER: Principal = { ...CITIZEN, userId: '00000000-0000-7000-8000-0000000000c2' };
      const keep = (await citizenSvc.create(OTHER, { kind: 'COMPLAINT', categoryId: catA, title: '[ÖRNEK] A', description: '[ÖRNEK] aynı sorun burada' }, 'merge-1')).complaint;
      const dup = await file();
      await expect(svc.merge(STAFF_A, dup.id, keep.id)).rejects.toMatchObject({ code: 'FORBIDDEN' });
      const d = await svc.merge(MANAGER_A, dup.id, keep.id);
      expect(d.complaint).toMatchObject({ status: 'CLOSED', duplicateOfId: keep.id });
      expect((await repo.findById(keep.id))?.supportCount).toBe(1);
      const citizenView = citizenDetailView(await citizenSvc.detailForCitizen(CITIZEN, dup.trackingNo));
      expect(citizenView.timeline.at(-1)?.text).toContain(keep.trackingNo);
      await expect(svc.merge(MANAGER_A, keep.id, dup.id)).rejects.toMatchObject({ code: 'COMPLAINT_STATE_INVALID' });
    });
  });

  it('filters the inbox by SLA breach and search, oldest SLA first', async () => {
    const first = await file();
    clock.advanceSeconds(3600);
    const second = await file();
    await repo.updateIfStatus(second.id, 'RECEIVED', { priority: 'URGENT' }, []);
    expect((await svc.inbox(STAFF_A, inbox())).items.map((c) => c.id)).toEqual([first.id, second.id]);
    expect((await svc.inbox(STAFF_A, inbox({ priority: 'URGENT' }))).items.map((c) => c.id)).toEqual([second.id]);
    expect((await svc.inbox(STAFF_A, inbox({ q: second.trackingNo }))).items.map((c) => c.id)).toEqual([second.id]);
    expect((await svc.inbox(STAFF_A, inbox({ slaBreached: true }))).items).toEqual([]);
    clock.advanceSeconds(24 * 3600 - 1800); // first is past its 24 h SLA, second is not yet
    expect((await svc.inbox(STAFF_A, inbox({ slaBreached: true }))).items.map((c) => c.id)).toEqual([first.id]);
  });
});
