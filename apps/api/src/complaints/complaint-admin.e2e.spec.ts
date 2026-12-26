import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApp } from '../app.setup';
import { AuditRepository, InMemoryAuditRepository } from '../audit/audit.repository';
import { FakeClock } from '../auth/testing/in-memory-repositories';
import { InMemoryPrincipalRepository, PrincipalRepository } from '../authz/principal.repository';
import { signTestToken, TEST_JWT_SECRET, testJwt } from '../authz/testing';
import { Clock } from '../common/clock';
import { PrismaService } from '../prisma/prisma.service';
import type { StaffComplaintDetailView } from './complaint-admin.views';
import { ComplaintRepository, ReplyTemplateRepository } from './complaint.repositories';
import type { CitizenComplaintDetailView } from './complaint.views';
import { InMemoryComplaintRepository, InMemoryReplyTemplateRepository } from './testing/in-memory-complaint.repository';

const UNIT_A = '00000000-0000-7000-8000-00000000000a';
const UNIT_B = '00000000-0000-7000-8000-00000000000b';
const CITIZEN = '00000000-0000-7000-8000-0000000000c1';
const STAFF_A = '00000000-0000-7000-8000-0000000000d1';
const STAFF_B = '00000000-0000-7000-8000-0000000000d2';
const MANAGER_A = '00000000-0000-7000-8000-0000000000e1';
const EDITOR = '00000000-0000-7000-8000-0000000000e8';

describe('Complaint panel API (e2e, in-memory persistence)', () => {
  let app: INestApplication<App>;
  let audit: InMemoryAuditRepository;
  let categoryId: string;
  const jwt = testJwt();
  const bearer = (sub: string, role: Parameters<typeof signTestToken>[1]['role'], typ?: 'staff') =>
    `Bearer ${signTestToken(jwt, { sub, role, ...(typ ? { typ } : {}) })}`;
  const citizen = bearer(CITIZEN, 'CITIZEN');
  const staffA = bearer(STAFF_A, 'STAFF', 'staff');
  const staffB = bearer(STAFF_B, 'STAFF', 'staff');
  const managerA = bearer(MANAGER_A, 'UNIT_MANAGER', 'staff');
  const editor = bearer(EDITOR, 'CONTENT_EDITOR', 'staff');

  beforeAll(async () => {
    Object.assign(process.env, {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      JWT_ACCESS_SECRET: TEST_JWT_SECRET,
      OTP_PEPPER: 'e2e-pepper-e2e-pepper-e2e-pepper-0006',
      TOTP_ENCRYPTION_KEY: 'test-totp-key-test-totp-key-test-totp-0006',
      SMS_PROVIDER: 'console',
    });
    const { AppModule } = await import('../app.module');
    const clock = new FakeClock(new Date('2026-12-07T09:00:00Z'));
    const repo = new InMemoryComplaintRepository(clock);
    repo.units.set(UNIT_A, '[ÖRNEK] A Müdürlüğü');
    repo.units.set(UNIT_B, '[ÖRNEK] B Müdürlüğü');
    repo.staff.set(UNIT_A, new Set([STAFF_A]));
    categoryId = repo.addCategory({ name: '[ÖRNEK] Konu', defaultUnitId: UNIT_A }).id;
    const principals = new InMemoryPrincipalRepository();
    principals.users.set(CITIZEN, { id: CITIZEN, role: 'CITIZEN', status: 'ACTIVE', unitIds: [] });
    principals.users.set(STAFF_A, { id: STAFF_A, role: 'STAFF', status: 'ACTIVE', unitIds: [UNIT_A] });
    principals.users.set(STAFF_B, { id: STAFF_B, role: 'STAFF', status: 'ACTIVE', unitIds: [UNIT_B] });
    principals.users.set(MANAGER_A, { id: MANAGER_A, role: 'UNIT_MANAGER', status: 'ACTIVE', unitIds: [UNIT_A] });
    principals.users.set(EDITOR, { id: EDITOR, role: 'CONTENT_EDITOR', status: 'ACTIVE', unitIds: [UNIT_A] });
    audit = new InMemoryAuditRepository();

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({ $queryRaw: () => Promise.resolve([{ ok: 1 }]), $disconnect: () => Promise.resolve() })
      .overrideProvider(Clock)
      .useValue(clock)
      .overrideProvider(PrincipalRepository)
      .useValue(principals)
      .overrideProvider(ComplaintRepository)
      .useValue(repo)
      .overrideProvider(ReplyTemplateRepository)
      .useValue(new InMemoryReplyTemplateRepository(clock))
      .overrideProvider(AuditRepository)
      .useValue(audit)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  let seq = 0;
  async function fileComplaint(): Promise<{ id: string; trackingNo: string }> {
    const res = await http()
      .post('/api/v1/complaints')
      .set('Authorization', citizen)
      .set('Idempotency-Key', `panel-e2e-${++seq}-key`)
      .send({ categoryId, title: '[ÖRNEK] Çöp alınmadı', description: '[ÖRNEK] Üç gündür çöp alınmadı, koku var.' })
      .expect(201);
    return (res.body as CitizenComplaintDetailView).complaint;
  }

  it('refuses citizen tokens, roles without complaint rights and missing tokens', async () => {
    await http().get('/api/v1/admin/complaints').expect(401);
    await http().get('/api/v1/admin/complaints').set('Authorization', citizen).expect(401);
    await http().get('/api/v1/admin/complaints').set('Authorization', editor).expect(403);
  });

  it('runs a case end to end and audits every write', async () => {
    const { id, trackingNo } = await fileComplaint();

    const list = await http().get('/api/v1/admin/complaints').set('Authorization', staffA).expect(200);
    expect((list.body as { items: { id: string }[] }).items.map((c) => c.id)).toContain(id);
    await http().get(`/api/v1/admin/complaints/${id}`).set('Authorization', staffB).expect(404);
    const opened = await http().get(`/api/v1/admin/complaints/${id}`).set('Authorization', staffA).expect(200);
    expect(opened.headers['cache-control']).toBe('private, no-store');

    await http().post(`/api/v1/admin/complaints/${id}/assign`).set('Authorization', staffA).send({ assigneeId: STAFF_A }).expect(200);
    await http().post(`/api/v1/admin/complaints/${id}/notes`).set('Authorization', staffA).send({ text: '[ÖRNEK] iç not' }).expect(200);
    await http().post(`/api/v1/admin/complaints/${id}/status`).set('Authorization', staffA).send({ to: 'IN_PROGRESS' }).expect(200);
    const missing = await http().post(`/api/v1/admin/complaints/${id}/status`).set('Authorization', staffA).send({ to: 'RESOLVED' }).expect(400);
    expect((missing.body as { code: string }).code).toBe('COMPLAINT_MESSAGE_REQUIRED');
    const resolved = await http()
      .post(`/api/v1/admin/complaints/${id}/status`)
      .set('Authorization', staffA)
      .send({ to: 'RESOLVED', message: '[ÖRNEK] Çöp alındı.' })
      .expect(200);
    const detail = resolved.body as StaffComplaintDetailView;
    expect(detail.complaint.status).toBe('RESOLVED');
    expect(detail.timeline.some((e) => !e.visibleToCitizen && e.payload.text === '[ÖRNEK] iç not')).toBe(true);
    await http().post(`/api/v1/admin/complaints/${id}/priority`).set('Authorization', staffA).send({ priority: 'HIGH' }).expect(403);

    const citizenView = await http().get(`/api/v1/complaints/${trackingNo}`).set('Authorization', citizen).expect(200);
    const body = citizenView.body as CitizenComplaintDetailView;
    expect(body.complaint.status).toBe('RESOLVED');
    expect(JSON.stringify(body)).not.toContain('iç not');

    const actions = audit.entries.filter((e) => e.entityId === id).map((e) => e.action);
    expect(actions).toEqual(
      expect.arrayContaining(['COMPLAINT_VIEWED', 'COMPLAINT_ASSIGNED', 'COMPLAINT_NOTE_ADDED', 'COMPLAINT_STATUS_CHANGED']),
    );
    expect(audit.entries.every((e) => e.actorId !== null)).toBe(true);
  });

  it('exposes the moderation queue to managers only', async () => {
    await http().get('/api/v1/admin/complaints?moderation=FLAGGED').set('Authorization', staffA).expect(403);
    await http().get('/api/v1/admin/complaints?moderation=FLAGGED').set('Authorization', managerA).expect(200);
    await http().get('/api/v1/admin/complaints?moderation=NOPE').set('Authorization', managerA).expect(400);
  });

  it('serves reply templates: managers write, staff read', async () => {
    await http()
      .post('/api/v1/admin/complaint-reply-templates')
      .set('Authorization', staffA)
      .send({ title: '[ÖRNEK] Yönlendirildi', body: '[ÖRNEK] Ekibimize iletildi.', unitId: UNIT_A })
      .expect(403);
    const created = await http()
      .post('/api/v1/admin/complaint-reply-templates')
      .set('Authorization', managerA)
      .send({ title: '[ÖRNEK] Yönlendirildi', body: '[ÖRNEK] Ekibimize iletildi.', unitId: UNIT_A })
      .expect(201);
    const list = await http().get('/api/v1/admin/complaint-reply-templates').set('Authorization', staffA).expect(200);
    expect((list.body as { id: string }[]).map((t) => t.id)).toEqual([(created.body as { id: string }).id]);
    await http().get('/api/v1/admin/complaint-reply-templates').set('Authorization', staffB).expect(200, []);
    expect(audit.entries.some((e) => e.action === 'COMPLAINT_TEMPLATE_CREATED')).toBe(true);
  });

  it('serves the summary report and a CSV export to complaint staff only', async () => {
    await fileComplaint();
    await http().get('/api/v1/admin/complaint-reports/summary').set('Authorization', editor).expect(403);
    const summary = await http().get('/api/v1/admin/complaint-reports/summary').set('Authorization', staffA).expect(200);
    expect(summary.body).toMatchObject({ from: '2026-11-08', to: '2026-12-07' });
    expect((summary.body as { total: number }).total).toBeGreaterThan(0);
    await http().get('/api/v1/admin/complaint-reports/summary?from=2026-12-07&to=2026-12-01').set('Authorization', staffA).expect(400);

    await http().get('/api/v1/admin/complaint-reports/map').set('Authorization', editor).expect(403);
    const map = await http().get('/api/v1/admin/complaint-reports/map').set('Authorization', staffA).expect(200);
    expect(map.headers['cache-control']).toBe('private, no-store');
    expect((map.body as { items: unknown[] }).items.length).toBeGreaterThan(0);

    const csv = await http().get('/api/v1/admin/complaint-reports/export.csv').set('Authorization', staffA).expect(200);
    expect(csv.headers['content-type']).toContain('text/csv');
    expect(csv.headers['content-disposition']).toContain('kestelim-sikayetler-2026-11-08_2026-12-07.csv');
    expect(csv.text.split('\r\n')[0]).toContain('Takip no;Tarih;Konu');
    expect(csv.text).not.toContain('koku var');
    expect(audit.entries.some((e) => e.action === 'COMPLAINT_EXPORTED')).toBe(true);
  });

  it('lets staff enter a phone complaint on a citizen’s behalf', async () => {
    const payload = {
      channel: 'PHONE',
      categoryId,
      title: '[ÖRNEK] Telefonla gelen şikayet',
      description: '[ÖRNEK] Vatandaş çöp konteynerinin taştığını bildirdi.',
      contactName: '[ÖRNEK] Arayan',
      contactPhone: '0224 000 00 00',
    };
    await http().post('/api/v1/admin/complaints').set('Authorization', staffA).send(payload).expect(400);
    const res = await http()
      .post('/api/v1/admin/complaints')
      .set('Authorization', staffA)
      .set('Idempotency-Key', 'phone-entry-0001')
      .send(payload)
      .expect(201);
    const view = res.body as StaffComplaintDetailView;
    expect(view.complaint).toMatchObject({ channel: 'PHONE', contactName: '[ÖRNEK] Arayan', userId: null });
    await http()
      .post('/api/v1/admin/complaints')
      .set('Authorization', staffA)
      .set('Idempotency-Key', 'phone-entry-0001')
      .send(payload)
      .expect(200);
    await http().post('/api/v1/admin/complaints').set('Authorization', citizen).set('Idempotency-Key', 'phone-entry-0002').send(payload).expect(401);
    expect(audit.entries.some((e) => e.action === 'COMPLAINT_ENTERED_ON_BEHALF' && e.entityId === view.complaint.id)).toBe(true);
  });
});
