import { FakeClock } from '../../auth/testing/in-memory-repositories';
import type { Principal } from '../../authz';
import { DEFAULT_COMPLAINT_RULES } from '../complaint.config';
import { ComplaintService } from '../complaint.service';
import { InMemoryComplaintRepository } from '../testing/in-memory-complaint.repository';
import { ComplaintReportService } from './complaint-report.service';

const UNIT_A = '00000000-0000-7000-8000-00000000000a';
const UNIT_B = '00000000-0000-7000-8000-00000000000b';
const CITIZEN: Principal = { userId: '00000000-0000-7000-8000-0000000000c1', role: 'CITIZEN', audience: 'citizen', deviceId: null, unitIds: [] };
const staffA: Principal = { userId: '00000000-0000-7000-8000-0000000000d1', role: 'STAFF', audience: 'staff', deviceId: null, unitIds: [UNIT_A] };
const admin: Principal = { userId: '00000000-0000-7000-8000-0000000000e9', role: 'ADMIN', audience: 'staff', deviceId: null, unitIds: [] };

describe('ComplaintReportService', () => {
  let clock: FakeClock;
  let repo: InMemoryComplaintRepository;
  let reports: ComplaintReportService;
  let citizenSvc: ComplaintService;
  let catA: string;
  let catB: string;
  let n = 0;

  const file = async (categoryId: string, description = '[ÖRNEK] Açıklama metni burada') =>
    citizenSvc.create(CITIZEN, { kind: 'COMPLAINT', categoryId, title: '[ÖRNEK] Başlık', description }, `rep-key-${++n}`);

  beforeEach(() => {
    clock = new FakeClock(new Date('2026-12-06T20:30:00Z')); // 23:30 on 6 Dec in Istanbul
    repo = new InMemoryComplaintRepository(clock);
    repo.units.set(UNIT_A, '[ÖRNEK] A');
    repo.units.set(UNIT_B, '[ÖRNEK] B');
    catA = repo.addCategory({ name: '[ÖRNEK] A konusu', defaultUnitId: UNIT_A }).id;
    catB = repo.addCategory({ name: '[ÖRNEK] B konusu', defaultUnitId: UNIT_B }).id;
    citizenSvc = new ComplaintService(repo, clock, DEFAULT_COMPLAINT_RULES);
    reports = new ComplaintReportService(repo, clock);
  });

  it('scopes reports to the caller’s units and counts by Istanbul day', async () => {
    await file(catA);
    await file(catB);
    clock.advanceSeconds(3600); // 00:30 on 7 Dec in Istanbul
    await file(catA);

    expect((await reports.stats(staffA, { from: '2026-12-06', to: '2026-12-06' })).total).toBe(1);
    expect((await reports.stats(staffA, { from: '2026-12-07', to: '2026-12-07' })).total).toBe(1);
    const all = await reports.stats(admin, { from: '2026-12-06', to: '2026-12-07' });
    expect(all.total).toBe(3);
    expect(all.byUnit.map((u) => [u.name, u.count])).toEqual([
      ['[ÖRNEK] A', 2],
      ['[ÖRNEK] B', 1],
    ]);
  });

  it('defaults to the last 30 days and validates the range', async () => {
    await expect(reports.stats(admin, {})).resolves.toMatchObject({ from: '2026-11-07', to: '2026-12-06' });
    for (const range of [{ from: '2026-12-08', to: '2026-12-01' }, { from: '2025-01-01', to: '2026-12-01' }, { from: '2026-02-30' }]) {
      await expect(reports.stats(admin, range)).rejects.toMatchObject({ code: 'DATE_RANGE_INVALID' });
    }
  });

  it('maps the caller’s complaints without text, flagged ones and merged duplicates', async () => {
    const mine = (await file(catA, '[ÖRNEK] Komşum Ayşe 0532 111 22 33 hep gürültü yapıyor')).complaint;
    await file(catB);
    for (const change of [{ moderationStatus: 'FLAGGED' }, { moderationStatus: 'HIDDEN' }, { duplicateOfId: mine.id }]) {
      const { id } = (await file(catA)).complaint;
      Object.assign(repo.complaints.find((c) => c.id === id)!, change);
    }
    Object.assign(repo.complaints.find((c) => c.id === mine.id)!, { moderationStatus: 'APPROVED', lat: 40.198, lng: 29.212, slaDueAt: new Date('2026-12-01T00:00:00Z') });

    const map = await reports.map(staffA, {});
    expect(map).toMatchObject({ from: '2026-11-07', to: '2026-12-06', truncated: false });
    expect(map.items).toEqual([expect.objectContaining({ id: mine.id, lat: 40.198, lng: 29.212, overdue: true, categoryName: '[ÖRNEK] A konusu', unitName: '[ÖRNEK] A' })]);
    expect(JSON.stringify(map)).not.toMatch(/0532|Ayşe|contact|userId|description/);
    expect((await reports.map(admin, {})).items).toHaveLength(2);
  });

  it('exports CSV without complaint text or personal data', async () => {
    await file(catA, '[ÖRNEK] Komşum Ayşe 0532 111 22 33 hep gürültü yapıyor');
    const { filename, csv } = await reports.exportCsv(admin, { from: '2026-12-06', to: '2026-12-06' });
    expect(filename).toBe('kestelim-sikayetler-2026-12-06_2026-12-06.csv');
    expect(csv).toContain('KST-2026-000001;2026-12-06 23:30;[ÖRNEK] A konusu;[ÖRNEK] A;;Alındı;Normal;;');
    expect(csv).not.toMatch(/0532|Ayşe|Başlık|Açıklama/);
  });
});
