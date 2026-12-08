import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApp } from '../app.setup';
import { FakeClock } from '../auth/testing/in-memory-repositories';
import { InMemoryPrincipalRepository, PrincipalRepository } from '../authz/principal.repository';
import { signTestToken, TEST_JWT_SECRET, testJwt } from '../authz/testing';
import { Clock } from '../common/clock';
import { PrismaService } from '../prisma/prisma.service';
import { ComplaintRepository } from './complaint.repositories';
import type { CategoryListView, CitizenComplaintDetailView } from './complaint.views';
import { InMemoryComplaintRepository } from './testing/in-memory-complaint.repository';

const ALI = '00000000-0000-7000-8000-0000000000a1';
const AYSE = '00000000-0000-7000-8000-0000000000a2';
const STAFF = '00000000-0000-7000-8000-0000000000b1';

describe('Complaints API (e2e, in-memory persistence)', () => {
  let app: INestApplication<App>;
  let repo: InMemoryComplaintRepository;
  let categoryId: string;
  let redirectedId: string;
  const jwt = testJwt();
  const ali = `Bearer ${signTestToken(jwt, { sub: ALI, role: 'CITIZEN' })}`;
  const ayse = `Bearer ${signTestToken(jwt, { sub: AYSE, role: 'CITIZEN' })}`;
  const staff = `Bearer ${signTestToken(jwt, { sub: STAFF, role: 'ADMIN', typ: 'staff' })}`;

  const body = () => ({
    categoryId,
    title: '[ÖRNEK] Kaldırım taşı kırık',
    description: '[ÖRNEK] Okul önündeki kaldırım taşları kırık, yaşlılar düşüyor.',
    lat: 40.2,
    lng: 29.21,
  });

  beforeAll(async () => {
    Object.assign(process.env, {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      JWT_ACCESS_SECRET: TEST_JWT_SECRET,
      OTP_PEPPER: 'e2e-pepper-e2e-pepper-e2e-pepper-0005',
      TOTP_ENCRYPTION_KEY: 'test-totp-key-test-totp-key-test-totp-0005',
      SMS_PROVIDER: 'console',
    });
    const { AppModule } = await import('../app.module');
    const clock = new FakeClock(new Date('2026-12-07T09:00:00Z'));
    repo = new InMemoryComplaintRepository(clock);
    categoryId = repo.addCategory({ name: '[ÖRNEK] Yol ve kaldırım' }).id;
    redirectedId = repo.addCategory({
      name: '[ÖRNEK] Doğalgaz',
      acceptsSubmissions: false,
      redirectAgency: '[ÖRNEK] Doğalgaz dağıtım şirketi',
      redirectPhone: '[ÖRNEK] 187',
    }).id;
    const principals = new InMemoryPrincipalRepository();
    principals.users.set(ALI, { id: ALI, role: 'CITIZEN', status: 'ACTIVE', unitIds: [] });
    principals.users.set(AYSE, { id: AYSE, role: 'CITIZEN', status: 'ACTIVE', unitIds: [] });
    principals.users.set(STAFF, { id: STAFF, role: 'ADMIN', status: 'ACTIVE', unitIds: [] });

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({ $queryRaw: () => Promise.resolve([{ ok: 1 }]), $disconnect: () => Promise.resolve() })
      .overrideProvider(Clock)
      .useValue(clock)
      .overrideProvider(PrincipalRepository)
      .useValue(principals)
      .overrideProvider(ComplaintRepository)
      .useValue(repo)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('lists categories without login, with the 112 notice and redirects', async () => {
    const res = await http().get('/api/v1/complaint-categories').expect(200);
    const list = res.body as CategoryListView;
    expect(list.emergencyNotice).toContain('112');
    expect(list.categories).toEqual([
      expect.objectContaining({ id: categoryId, acceptsSubmissions: true, redirect: null }),
      expect.objectContaining({ id: redirectedId }),
    ]);
    expect(list.categories[1].redirect).toMatchObject({ phone: '[ÖRNEK] 187' });
  });

  it('requires a citizen login and an Idempotency-Key to submit', async () => {
    await http().post('/api/v1/complaints').send(body()).expect(401);
    await http().post('/api/v1/complaints').set('Authorization', staff).send(body()).expect(401);
    const res = await http().post('/api/v1/complaints').set('Authorization', ali).send(body()).expect(400);
    expect((res.body as { code: string }).code).toBe('IDEMPOTENCY_KEY_REQUIRED');
  });

  it('creates once (201) and replays the same complaint on retry (200)', async () => {
    const first = await http()
      .post('/api/v1/complaints')
      .set('Authorization', ali)
      .set('Idempotency-Key', 'b9f3c3c2-0d0e-4bb2-9a55-111111111111')
      .send(body())
      .expect(201);
    const created = first.body as CitizenComplaintDetailView;
    expect(created.complaint.trackingNo).toMatch(/^KST-2026-\d{6}$/);
    expect(created.complaint.status).toBe('RECEIVED');
    expect(created.timeline).toEqual([expect.objectContaining({ type: 'CREATED', author: 'CITIZEN' })]);
    expect(JSON.stringify(created)).not.toMatch(/assignee|idempotency|moderationReasons|actorId/);

    const retry = await http()
      .post('/api/v1/complaints')
      .set('Authorization', ali)
      .set('Idempotency-Key', 'b9f3c3c2-0d0e-4bb2-9a55-111111111111')
      .send(body())
      .expect(200);
    expect((retry.body as CitizenComplaintDetailView).complaint.id).toBe(created.complaint.id);
  });

  it('rejects bad input with the standard error shape', async () => {
    const res = await http()
      .post('/api/v1/complaints')
      .set('Authorization', ali)
      .set('Idempotency-Key', 'key-bad-input-0001')
      .send({ ...body(), title: 'x', extra: 'not allowed' })
      .expect(400);
    expect((res.body as { code: string }).code).toBe('VALIDATION_FAILED');
    const redirected = await http()
      .post('/api/v1/complaints')
      .set('Authorization', ali)
      .set('Idempotency-Key', 'key-redirect-0001')
      .send({ ...body(), categoryId: redirectedId })
      .expect(422);
    expect(redirected.body).toMatchObject({ code: 'COMPLAINT_CATEGORY_REDIRECTED', details: { phone: '[ÖRNEK] 187' } });
  });

  it('shows a complaint only to its owner (IDOR)', async () => {
    const res = await http()
      .post('/api/v1/complaints')
      .set('Authorization', ali)
      .set('Idempotency-Key', 'key-idor-0001')
      .send(body())
      .expect(201);
    const { id, trackingNo } = (res.body as CitizenComplaintDetailView).complaint;

    await http().get(`/api/v1/complaints/${trackingNo}`).set('Authorization', ali).expect(200);
    await http().get(`/api/v1/complaints/${trackingNo}`).set('Authorization', ayse).expect(404);
    await http().get(`/api/v1/complaints/${trackingNo}`).set('Authorization', staff).expect(401);
    await http().post(`/api/v1/complaints/${id}/comments`).set('Authorization', ayse).send({ text: 'merhaba' }).expect(404);
    await http().post(`/api/v1/complaints/${id}/rate`).set('Authorization', ayse).send({ score: 1 }).expect(404);
    await http().post(`/api/v1/complaints/${id}/reopen`).set('Authorization', ayse).send({ reason: 'çözülmedi' }).expect(404);
    const mine = await http().get('/api/v1/complaints/mine').set('Authorization', ayse).expect(200);
    expect(mine.body).toMatchObject({ items: [], total: 0 });
  });

  it('runs the citizen follow-up flow: comment → (resolved) → rate', async () => {
    const res = await http()
      .post('/api/v1/complaints')
      .set('Authorization', ali)
      .set('Idempotency-Key', 'key-flow-0001')
      .send(body())
      .expect(201);
    const { id, trackingNo } = (res.body as CitizenComplaintDetailView).complaint;

    const commented = await http()
      .post(`/api/v1/complaints/${id}/comments`)
      .set('Authorization', ali)
      .send({ text: '[ÖRNEK] Fotoğrafı yarın ekleyeceğim' })
      .expect(200);
    expect((commented.body as CitizenComplaintDetailView).timeline.at(-1)).toMatchObject({ type: 'COMMENT', author: 'CITIZEN' });

    const early = await http().post(`/api/v1/complaints/${id}/rate`).set('Authorization', ali).send({ score: 5 }).expect(409);
    expect((early.body as { code: string }).code).toBe('COMPLAINT_STATE_INVALID');

    await repo.updateIfStatus(id, 'RECEIVED', { status: 'RESOLVED', resolvedAt: new Date('2026-12-07T09:00:00Z') }, []);
    const rated = await http().post(`/api/v1/complaints/${id}/rate`).set('Authorization', ali).send({ score: 5 }).expect(200);
    expect((rated.body as CitizenComplaintDetailView).complaint).toMatchObject({ status: 'CLOSED', satisfaction: { score: 5 } });

    const detail = await http().get(`/api/v1/complaints/${trackingNo}`).set('Authorization', ali).expect(200);
    expect(detail.headers['cache-control']).toBe('private, no-store');
    expect((detail.body as CitizenComplaintDetailView).actions).toEqual({ canComment: false, canRate: false, canReopen: false });
  });

  it('validates the score range', async () => {
    await http()
      .post('/api/v1/complaints/00000000-0000-7000-8000-000000000001/rate')
      .set('Authorization', ali)
      .send({ score: 6 })
      .expect(400);
  });

  it('precheck warns politely before sending', async () => {
    const res = await http()
      .post('/api/v1/complaints/precheck')
      .set('Authorization', ali)
      .send({ title: 'Lamba', description: 'Beni 0532 111 22 33 ten arayın' })
      .expect(200);
    expect(res.body).toMatchObject({ flagged: true, reasons: ['PERSONAL_DATA'] });
    await http().post('/api/v1/complaints/precheck').send({ title: '', description: '' }).expect(401);
  });

  it('suggests similar complaints and records "Ben de yaşıyorum"', async () => {
    const res = await http()
      .post('/api/v1/complaints')
      .set('Authorization', ali)
      .set('Idempotency-Key', 'key-similar-0001')
      .send(body())
      .expect(201);
    const { id } = (res.body as CitizenComplaintDetailView).complaint;

    const similar = await http()
      .get(`/api/v1/complaints/similar?categoryId=${categoryId}&lat=40.2003&lng=29.21`)
      .set('Authorization', ayse)
      .expect(200);
    const items = (similar.body as { items: { id: string; distanceMeters: number }[] }).items;
    expect(items.map((i) => i.id)).toContain(id);
    expect(JSON.stringify(similar.body)).not.toMatch(/title|description|trackingNo/);

    await http().post(`/api/v1/complaints/${id}/support`).set('Authorization', ayse).expect(200, { supportCount: 1, alreadySupported: false });
    await http().post(`/api/v1/complaints/${id}/support`).set('Authorization', ayse).expect(200, { supportCount: 1, alreadySupported: true });
    await http().post(`/api/v1/complaints/${id}/support`).set('Authorization', ali).expect(409);
    await http().get('/api/v1/complaints/similar?categoryId=x&lat=1&lng=1').set('Authorization', ayse).expect(400);
  });
});
