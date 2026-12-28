import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApp } from '../app.setup';
import { FakeClock } from '../auth/testing/in-memory-repositories';
import { InMemoryPrincipalRepository, PrincipalRepository } from '../authz/principal.repository';
import { signTestToken, TEST_JWT_SECRET, testJwt } from '../authz/testing';
import { Clock } from '../common/clock';
import { PrismaService } from '../prisma/prisma.service';
import { ObjectStorage } from '../storage/object-storage';
import { ComplaintRepository } from './complaint.repositories';
import type { CitizenComplaintDetailView } from './complaint.views';
import { film, jpegWithPlace, PLACE } from './testing/media';
import { InMemoryComplaintRepository } from './testing/in-memory-complaint.repository';

type Sent = CitizenComplaintDetailView & { photoUploadFailed: boolean };

describe('Reports sent from the app without an account (K-279)', () => {
  let app: INestApplication<App>;
  let repo: InMemoryComplaintRepository;
  let road: string;
  const stored = new Map<string, Buffer>();
  const admin = `Bearer ${signTestToken(testJwt(), { sub: '00000000-0000-7000-8000-0000000000b1', role: 'ADMIN', typ: 'staff' })}`;

  beforeAll(async () => {
    Object.assign(process.env, {
      NODE_ENV: 'test', DATABASE_URL: 'postgresql://test:test@localhost:5432/test', JWT_ACCESS_SECRET: TEST_JWT_SECRET,
      OTP_PEPPER: 'e2e-pepper-e2e-pepper-e2e-pepper-0279', TOTP_ENCRYPTION_KEY: 'test-totp-key-test-totp-key-test-totp-0279', SMS_PROVIDER: 'console',
    });
    const { AppModule } = await import('../app.module');
    const clock = new FakeClock(new Date('2026-12-28T09:00:00Z'));
    repo = new InMemoryComplaintRepository(clock);
    const principals = new InMemoryPrincipalRepository();
    principals.users.set('00000000-0000-7000-8000-0000000000b1', { id: '00000000-0000-7000-8000-0000000000b1', role: 'ADMIN', status: 'ACTIVE', unitIds: [] });
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService).useValue({})
      .overrideProvider(Clock).useValue(clock)
      .overrideProvider(PrincipalRepository).useValue(principals)
      .overrideProvider(ComplaintRepository).useValue(repo)
      .overrideProvider(ObjectStorage)
      .useValue({ put: (k: string, d: Buffer) => Promise.resolve(void stored.set(k, d)), signedUrl: (k: string) => Promise.resolve(`https://depo.test/${k}`) })
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    road = repo.addCategory({ slug: 'yol-ve-kaldirim', name: 'Yol ve kaldırım' }).id;
    repo.addCategory({ slug: 'diger', name: 'Diğer' });
    repo.neighborhoodIds.set('Kale', '00000000-0000-7000-8000-0000000000c1');
  });
  afterAll(() => app.close());

  const send = (key: string | null, over: Record<string, string | null> = {}) => {
    const r = request(app.getHttpServer()).post('/api/v1/complaints/guest');
    if (key) r.set('X-Report-Key', key);
    const fields = { topic: 'Yol ve kaldırım', neighborhood: 'Kale', text: '[ÖRNEK] Kaldırım taşı kırık. Yaşlılar düşüyor.', name: '[ÖRNEK] Vatandaş', phone: '0555 000 00 00', ...over };
    for (const [k, v] of Object.entries(fields)) if (v !== null) r.field(k, v);
    return r;
  };

  it('lands in the panel with name, telephone, topic, neighbourhood, photo and film; nothing of the place it was taken stays', async () => {
    const key = randomUUID();
    const res = await send(key, { lat: '40.2', lng: '29.21' }).attach('files', jpegWithPlace(), 'a.jpg').attach('files', film(), 'b.mp4').expect(201);
    const sent = res.body as Sent;
    expect(sent.complaint).toMatchObject({ title: '[ÖRNEK] Kaldırım taşı kırık.', status: 'RECEIVED', category: { id: road }, lat: 40.2, lng: 29.21, neighborhoodId: '00000000-0000-7000-8000-0000000000c1' });
    expect(sent.complaint.trackingNo).toMatch(/^KST-2026-\d{6}$/);
    expect(sent.photoUploadFailed).toBe(false);
    expect(sent.photos.map((p) => p.mime)).toEqual(['image/jpeg', 'video/mp4']);
    expect([...stored.values()]).toHaveLength(2);
    for (const b of stored.values()) expect(b.includes(PLACE)).toBe(false);

    const inbox = await request(app.getHttpServer()).get('/api/v1/admin/complaints').set('Authorization', admin).expect(200);
    const row = (inbox.body as { items: { id: string }[] }).items.find((c) => c.id === sent.complaint.id);
    expect(row).toMatchObject({ channel: 'APP', contactName: '[ÖRNEK] Vatandaş', contactPhone: '+905550000000' });
  });

  it('a retry is the same report; the key alone opens its status, the tracking number does not', async () => {
    const key = randomUUID();
    const a = (await send(key).expect(201)).body as Sent;
    const b = (await send(key).expect(200)).body as Sent;
    expect(b.complaint.trackingNo).toBe(a.complaint.trackingNo);
    const http = request(app.getHttpServer());
    const seen = await http.get('/api/v1/complaints/guest').set('X-Report-Key', key).expect(200);
    expect(seen.body).toMatchObject({ complaint: { trackingNo: a.complaint.trackingNo }, actions: { canComment: false, canRate: false, canReopen: false } });
    expect(seen.headers['cache-control']).toContain('no-store');
    expect(JSON.stringify(seen.body)).not.toContain('Vatandaş"');
    await http.get('/api/v1/complaints/guest').set('X-Report-Key', randomUUID()).expect(404);
    await http.get('/api/v1/complaints/guest').expect(404);
    await http.get(`/api/v1/complaints/${a.complaint.trackingNo}`).expect(401);
  });

  it('an unknown topic goes to "Diğer", an unknown neighbourhood stays readable in the address, and an account of the same number is not touched', async () => {
    repo.usersByPhone.set('+905550000001', '00000000-0000-7000-8000-0000000000a9');
    const sent = (await send(randomUUID(), { topic: 'Uzay', neighborhood: 'Bilinmeyen', addressText: 'Park yanı', phone: '0555 000 00 01' }).expect(201)).body as Sent;
    expect(sent.complaint).toMatchObject({ category: { name: 'Diğer' }, neighborhoodId: null, addressText: 'Bilinmeyen, Park yanı' });
    expect(repo.complaints.find((c) => c.id === sent.complaint.id)!.userId).toBeNull();
    expect(((await send(randomUUID(), { topic: 'Öneri', phone: null }).expect(201)).body as Sent).complaint.kind).toBe('SUGGESTION');
  });

  it('refuses a missing key, bad fields, other files and too much', async () => {
    await send(null).expect(400);
    await send('kolay-tahmin-1').expect(400);
    await send(randomUUID(), { text: 'kısa' }).expect(400);
    await send(randomUUID(), { name: null }).expect(400);
    await send(randomUUID(), { phone: 'arama beni!' }).expect(400);
    await send(randomUUID(), { lat: '40.2' }).expect(400);
    await send(randomUUID()).attach('files', Buffer.from('<svg onload=alert(1)>'), 'a.jpg').expect(415);
    // The guard answers by the announced length, before anything is read.
    await request(app.getHttpServer()).post('/api/v1/complaints/guest').set('X-Report-Key', randomUUID()).set('Content-Length', String(30 * 1024 * 1024)).expect(413);
  });

  it('ten a day from one telephone', async () => {
    const one = () => send(randomUUID(), { phone: '0555 000 00 77' });
    for (let i = 0; i < 10; i++) await one().expect(201);
    expect((await one().expect(429)).body).toMatchObject({ code: 'COMPLAINT_RATE_LIMITED' });
  });
});
