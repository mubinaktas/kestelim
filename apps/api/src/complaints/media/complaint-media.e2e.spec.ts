import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApp } from '../../app.setup';
import { AuditRepository, InMemoryAuditRepository } from '../../audit/audit.repository';
import { FakeClock } from '../../auth/testing/in-memory-repositories';
import { InMemoryPrincipalRepository, PrincipalRepository } from '../../authz/principal.repository';
import { signTestToken, TEST_JWT_SECRET, testJwt } from '../../authz/testing';
import { Clock } from '../../common/clock';
import { PrismaService } from '../../prisma/prisma.service';
import { InMemoryObjectStorage, ObjectStorage } from '../../storage/object-storage';
import type { StaffComplaintDetailView } from '../complaint-admin.views';
import { ComplaintRepository } from '../complaint.repositories';
import type { CitizenComplaintDetailView } from '../complaint.views';
import { InMemoryComplaintRepository } from '../testing/in-memory-complaint.repository';

const UNIT = '00000000-0000-7000-8000-00000000000a';
const ALI = '00000000-0000-7000-8000-0000000000a1';
const AYSE = '00000000-0000-7000-8000-0000000000a2';
const STAFF = '00000000-0000-7000-8000-0000000000d1';
const jpg = readFileSync(join(__dirname, 'fixtures', 'with-gps.jpg'));
const png = readFileSync(join(__dirname, 'fixtures', 'with-text.png'));
const gif = readFileSync(join(__dirname, 'fixtures', 'plain.gif'));

type CreateResponse = CitizenComplaintDetailView & { photoUploadFailed: boolean };

describe('Complaint photos (e2e, multipart)', () => {
  let app: INestApplication<App>;
  let storage: InMemoryObjectStorage;
  let categoryId: string;
  const jwt = testJwt();
  const ali = `Bearer ${signTestToken(jwt, { sub: ALI, role: 'CITIZEN' })}`;
  const ayse = `Bearer ${signTestToken(jwt, { sub: AYSE, role: 'CITIZEN' })}`;
  const staff = `Bearer ${signTestToken(jwt, { sub: STAFF, role: 'STAFF', typ: 'staff' })}`;
  let seq = 0;

  beforeAll(async () => {
    Object.assign(process.env, {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      JWT_ACCESS_SECRET: TEST_JWT_SECRET,
      OTP_PEPPER: 'e2e-pepper-e2e-pepper-e2e-pepper-0007',
      TOTP_ENCRYPTION_KEY: 'test-totp-key-test-totp-key-test-totp-0007',
      SMS_PROVIDER: 'console',
    });
    const { AppModule } = await import('../../app.module');
    const clock = new FakeClock(new Date('2026-12-07T09:00:00Z'));
    const repo = new InMemoryComplaintRepository(clock);
    repo.units.set(UNIT, '[ÖRNEK] Birim');
    categoryId = repo.addCategory({ name: '[ÖRNEK] Konu', defaultUnitId: UNIT }).id;
    storage = new InMemoryObjectStorage();
    const principals = new InMemoryPrincipalRepository();
    principals.users.set(ALI, { id: ALI, role: 'CITIZEN', status: 'ACTIVE', unitIds: [] });
    principals.users.set(AYSE, { id: AYSE, role: 'CITIZEN', status: 'ACTIVE', unitIds: [] });
    principals.users.set(STAFF, { id: STAFF, role: 'STAFF', status: 'ACTIVE', unitIds: [UNIT] });

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({ $queryRaw: () => Promise.resolve([{ ok: 1 }]), $disconnect: () => Promise.resolve() })
      .overrideProvider(Clock)
      .useValue(clock)
      .overrideProvider(PrincipalRepository)
      .useValue(principals)
      .overrideProvider(ComplaintRepository)
      .useValue(repo)
      .overrideProvider(ObjectStorage)
      .useValue(storage)
      .overrideProvider(AuditRepository)
      .useValue(new InMemoryAuditRepository())
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const multipartCreate = () =>
    http()
      .post('/api/v1/complaints')
      .set('Authorization', ali)
      .set('Idempotency-Key', `photo-key-${++seq}-xyz`)
      .field('categoryId', categoryId)
      .field('title', '[ÖRNEK] Devrilmiş ağaç')
      .field('description', '[ÖRNEK] Fırtınada ağaç yola devrildi.')
      .field('lat', '40.2')
      .field('lng', '29.21');

  it('accepts a multipart complaint with photos and stores them without EXIF/GPS', async () => {
    const res = await multipartCreate()
      .attach('photos', jpg, { filename: 'IMG_0001.jpg', contentType: 'image/jpeg' })
      .attach('photos', png, { filename: 'ekran.png', contentType: 'image/png' })
      .expect(201);
    const body = res.body as CreateResponse;
    expect(body.photoUploadFailed).toBe(false);
    expect(body.complaint.lat).toBe(40.2);
    expect(body.photos).toHaveLength(2);
    expect(body.photos[0]).toMatchObject({ kind: 'CITIZEN', mime: 'image/jpeg', width: 16, height: 12, scanStatus: 'PENDING' });
    expect(body.photos[0].url).toMatch(/^memory:\/\/complaints\//);
    expect(body.timeline.map((e) => e.type)).toEqual(['CREATED', 'MEDIA_ADDED']);

    const stored = [...storage.objects.values()];
    expect(stored).toHaveLength(2);
    for (const o of stored) expect(/ORNEK|Exif|GPS/.test(o.body.toString('latin1'))).toBe(false);
    // Object keys carry no file names or personal data.
    expect([...storage.objects.keys()].join()).not.toMatch(/IMG_0001|ekran/);
  });

  it('rejects disguised or unsupported files before creating anything (415)', async () => {
    const before = storage.objects.size;
    const res = await multipartCreate().attach('photos', gif, { filename: 'foto.jpg', contentType: 'image/jpeg' }).expect(415);
    expect((res.body as { code: string }).code).toBe('MEDIA_TYPE_UNSUPPORTED');
    expect(storage.objects.size).toBe(before);
    const mine = await http().get('/api/v1/complaints/mine').set('Authorization', ali).expect(200);
    expect((mine.body as { total: number }).total).toBe(1);
  });

  it('rejects files over 8 MB (413) and more than 5 photos', async () => {
    const big = Buffer.concat([jpg, Buffer.alloc(8 * 1024 * 1024)]);
    const res = await multipartCreate().attach('photos', big, { filename: 'buyuk.jpg', contentType: 'image/jpeg' }).expect(413);
    expect((res.body as { code: string }).code).toBe('MEDIA_TOO_LARGE');
    let req = multipartCreate();
    for (let i = 0; i < 6; i++) req = req.attach('photos', jpg, { filename: `f${i}.jpg`, contentType: 'image/jpeg' });
    await req.expect(400);
  });

  it('keeps the complaint when storage fails and asks the app to retry the photos', async () => {
    storage.failPuts = true;
    const res = await multipartCreate().attach('photos', jpg, { filename: 'a.jpg', contentType: 'image/jpeg' }).expect(201);
    storage.failPuts = false;
    const body = res.body as CreateResponse;
    expect(body.photoUploadFailed).toBe(true);
    expect(body.photos).toEqual([]);

    const retry = await http()
      .post(`/api/v1/complaints/${body.complaint.id}/photos`)
      .set('Authorization', ali)
      .attach('photos', jpg, { filename: 'a.jpg', contentType: 'image/jpeg' })
      .expect(200);
    expect((retry.body as CitizenComplaintDetailView).photos).toHaveLength(1);
    await http()
      .post(`/api/v1/complaints/${body.complaint.id}/photos`)
      .set('Authorization', ayse)
      .attach('photos', jpg, { filename: 'a.jpg', contentType: 'image/jpeg' })
      .expect(404);
  });

  it('lets unit staff add before/after photos that the citizen sees', async () => {
    const created = (await multipartCreate().expect(201)).body as CreateResponse;
    await http()
      .post(`/api/v1/admin/complaints/${created.complaint.id}/photos?kind=DURING`)
      .set('Authorization', staff)
      .attach('photos', jpg, { filename: 'b.jpg', contentType: 'image/jpeg' })
      .expect(400);
    const res = await http()
      .post(`/api/v1/admin/complaints/${created.complaint.id}/photos?kind=AFTER`)
      .set('Authorization', staff)
      .attach('photos', jpg, { filename: 'b.jpg', contentType: 'image/jpeg' })
      .expect(200);
    expect((res.body as StaffComplaintDetailView).photos.map((m) => m.kind)).toEqual(['AFTER']);
    const citizenView = await http().get(`/api/v1/complaints/${created.complaint.trackingNo}`).set('Authorization', ali).expect(200);
    const view = citizenView.body as CitizenComplaintDetailView;
    expect(view.photos.map((m) => m.kind)).toEqual(['AFTER']);
    expect(view.timeline.at(-1)).toMatchObject({ type: 'MEDIA_ADDED', author: 'MUNICIPALITY' });
  });

  it('limits photos to 5 per complaint', async () => {
    const created = (await multipartCreate().expect(201)).body as CreateResponse;
    const url = `/api/v1/complaints/${created.complaint.id}/photos`;
    let req = http().post(url).set('Authorization', ali);
    for (let i = 0; i < 5; i++) req = req.attach('photos', jpg, { filename: `f${i}.jpg`, contentType: 'image/jpeg' });
    await req.expect(200);
    const res = await http().post(url).set('Authorization', ali).attach('photos', jpg, { filename: 'x.jpg', contentType: 'image/jpeg' }).expect(409);
    expect((res.body as { code: string }).code).toBe('MEDIA_LIMIT_REACHED');
  });
});
