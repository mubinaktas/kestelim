import { FakeClock } from '../auth/testing/in-memory-repositories';
import type { Principal } from '../authz';
import { DEFAULT_COMPLAINT_RULES } from './complaint.config';
import { ComplaintAdminService, OnBehalfInput } from './complaint-admin.service';
import { RecordingComplaintNotifier } from './complaint-notifier';
import { ComplaintService } from './complaint.service';
import { citizenComplaintView } from './complaint.views';
import { InMemoryComplaintRepository } from './testing/in-memory-complaint.repository';

const UNIT_A = '00000000-0000-7000-8000-00000000000a';
const UNIT_B = '00000000-0000-7000-8000-00000000000b';
const APP_USER = '00000000-0000-7000-8000-0000000000c1';
const operatorB: Principal = { userId: '00000000-0000-7000-8000-0000000000d2', role: 'STAFF', audience: 'staff', deviceId: null, unitIds: [UNIT_B] };
const citizen: Principal = { userId: APP_USER, role: 'CITIZEN', audience: 'citizen', deviceId: null, unitIds: [] };

describe('ComplaintAdminService.createOnBehalf (phone / walk-in)', () => {
  let repo: InMemoryComplaintRepository;
  let svc: ComplaintAdminService;
  let citizenSvc: ComplaintService;
  let categoryId: string;

  const input = (over: Partial<OnBehalfInput> = {}): OnBehalfInput => ({
    channel: 'PHONE',
    kind: 'COMPLAINT',
    categoryId,
    title: '[ÖRNEK] Sokak lambası yanmıyor',
    description: '[ÖRNEK] Arayan vatandaş: iki gündür lamba yanmıyor.',
    ...over,
  });

  beforeEach(() => {
    const clock = new FakeClock(new Date('2026-12-07T09:00:00Z'));
    repo = new InMemoryComplaintRepository(clock);
    repo.units.set(UNIT_A, '[ÖRNEK] A');
    repo.usersByPhone.set('+905321112233', APP_USER);
    categoryId = repo.addCategory({ name: '[ÖRNEK] Aydınlatma', defaultUnitId: UNIT_A, slaHours: 48 }).id;
    svc = new ComplaintAdminService(repo, clock, new RecordingComplaintNotifier());
    citizenSvc = new ComplaintService(repo, clock, DEFAULT_COMPLAINT_RULES);
  });

  it('links a caller whose mobile has an app account, so they can follow it in the app', async () => {
    const { detail, created } = await svc.createOnBehalf(operatorB, input({ contactPhone: '0532 111 22 33', contactName: 'X' }), 'phone-key-1');
    expect(created).toBe(true);
    expect(detail.complaint).toMatchObject({
      userId: APP_USER,
      channel: 'PHONE',
      enteredById: operatorB.userId,
      contactName: null,
      contactPhone: null,
      unitId: UNIT_A,
      trackingNo: 'KST-2026-000001',
    });
    const mine = await citizenSvc.listMine(citizen, 1, 20);
    expect(mine.items.map((c) => c.id)).toEqual([detail.complaint.id]);
    expect(detail.events[0].payload).toMatchObject({ author: 'MUNICIPALITY', channel: 'PHONE' });
  });

  it('keeps name and phone (also landlines) for call-backs when there is no account, never in citizen views', async () => {
    const { detail } = await svc.createOnBehalf(
      operatorB,
      input({ channel: 'WALK_IN', contactPhone: '0224 372 00 00', contactName: '[ÖRNEK] Hasan Amca' }),
      'walkin-key-1',
    );
    expect(detail.complaint).toMatchObject({ userId: null, contactName: '[ÖRNEK] Hasan Amca', contactPhone: '02243720000' });
    expect(JSON.stringify(citizenComplaintView(detail.complaint))).not.toMatch(/Hasan|02243720000|contact/);
  });

  it('is idempotent per operator and key', async () => {
    const first = await svc.createOnBehalf(operatorB, input(), 'retry-key-9');
    const again = await svc.createOnBehalf(operatorB, input({ title: '[ÖRNEK] Başka başlık' }), 'retry-key-9');
    expect(again.created).toBe(false);
    expect(again.detail.complaint.id).toBe(first.detail.complaint.id);
    expect(repo.complaints).toHaveLength(1);
  });

  it('applies the same category rules as the app', async () => {
    const redirect = repo.addCategory({ name: '[ÖRNEK] Doğalgaz', acceptsSubmissions: false, redirectPhone: '[ÖRNEK] 187' }).id;
    await expect(svc.createOnBehalf(operatorB, input({ categoryId: redirect }), 'redir-key-1')).rejects.toMatchObject({
      code: 'COMPLAINT_CATEGORY_REDIRECTED',
    });
    await expect(svc.createOnBehalf(operatorB, input({ lat: 40.2 }), 'half-loc-key')).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  });
});
