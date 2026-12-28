import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApp } from '../app.setup';
import { FakeClock } from '../auth/testing/in-memory-repositories';
import { Clock } from '../common/clock';
import { parseTurkishDateTime } from '../common/istanbul-time';
import { LocalInfoRepository } from '../local-info/local-info.repositories';
import { InMemoryLocalInfoRepository } from '../local-info/testing/in-memory-local-info.repository';
import { MarketRepository } from '../markets/markets.repositories';
import { InMemoryMarketRepository } from '../markets/testing/in-memory-market.repository';
import { DataSourceRunRepository, PharmacyRepository } from '../pharmacy/pharmacy.repositories';
import { PharmacySource } from '../pharmacy/sources/pharmacy-source';
import {
  InMemoryDataSourceRunRepository,
  InMemoryPharmacyRepository,
  StubPharmacySource,
} from '../pharmacy/testing/in-memory-pharmacy.repositories';
import { PrismaService } from '../prisma/prisma.service';

const t = (s: string) => parseTurkishDateTime(s)!;

/**
 * HTTP tests for the public local-information endpoints (markets, announcements, emergency
 * numbers, neighborhoods, gallery, home) through the real AppModule. All data is [ÖRNEK].
 */
describe('local information endpoints (e2e, in-memory persistence)', () => {
  let app: INestApplication<App>;
  let http: ReturnType<typeof request>;
  const clock = new FakeClock(t('09.12.2026 10:00')); // a Wednesday
  const markets = new InMemoryMarketRepository();
  const info = new InMemoryLocalInfoRepository();
  const pharmacies = new InMemoryPharmacyRepository(clock);
  let neighborhoodId: string;
  let announcementId: string;

  beforeAll(async () => {
    Object.assign(process.env, {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      JWT_ACCESS_SECRET: 'e2e-jwt-secret-e2e-jwt-secret-e2e-0003',
      OTP_PEPPER: 'e2e-pepper-e2e-pepper-e2e-pepper-0003',
      TOTP_ENCRYPTION_KEY: 'test-totp-key-test-totp-key-test-totp-0003',
      SMS_PROVIDER: 'console',
    });
    const { AppModule } = await import('../app.module');

    markets.add(
      {
        name: '[ÖRNEK] Çarşamba Pazarı',
        neighborhoodName: '[ÖRNEK] Merkez',
        address: '[ÖRNEK] Pazar Yeri',
        lat: 40.2,
        lng: 29.2,
        description: null,
        transportInfo: null,
      },
      [{ weekday: 2, opensAtMinute: 480, closesAtMinute: 1080, activeFrom: '2026-01-01', activeTo: null }],
      [
        {
          date: '2026-12-16',
          type: 'CANCELLED',
          note: '[ÖRNEK] Yol çalışması nedeniyle kurulmayacak',
          movedAddress: null,
          movedLat: null,
          movedLng: null,
          newOpensAtMinute: null,
          newClosesAtMinute: null,
        },
      ],
    );
    neighborhoodId = info.addNeighborhood({ name: '[ÖRNEK] Merkez', muhtarName: '[ÖRNEK] Muhtar' }).id;
    announcementId = info.addAnnouncement({
      title: '[ÖRNEK] Su kesintisi',
      body: '[ÖRNEK] 10:00-14:00',
      imageUrl: null,
      type: 'OUTAGE',
      publishStartAt: t('09.12.2026 08:00'),
      publishEndAt: t('09.12.2026 14:00'),
      targetNeighborhoodIds: [neighborhoodId],
    }).id;
    info.contacts.push({
      id: '00000000-0000-4000-8000-000000000112',
      name: 'Acil Çağrı Merkezi',
      number: '112',
      category: 'ACIL',
      sortOrder: 0,
      source: 'https://bursa.afad.gov.tr/acil-durumda-tek-numara-112-merkezicerik',
      sourceCheckedAt: t('07.12.2026 12:00'),
    });
    // Daytime: tonight's shift has not started, so home falls back to "today's shifts".
    pharmacies.addManualShift(
      { name: '[ÖRNEK] AKŞAM ECZANESİ', address: '[ÖRNEK] adres', addressNote: null, phones: [], lat: null, lng: null },
      t('09.12.2026 18:30'),
      t('10.12.2026 08:30'),
    );

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({ $queryRaw: () => Promise.resolve([{ ok: 1 }]), $disconnect: () => Promise.resolve() })
      .overrideProvider(Clock)
      .useValue(clock)
      .overrideProvider(MarketRepository)
      .useValue(markets)
      .overrideProvider(LocalInfoRepository)
      .useValue(info)
      .overrideProvider(PharmacyRepository)
      .useValue(pharmacies)
      .overrideProvider(DataSourceRunRepository)
      .useValue(new InMemoryDataSourceRunRepository())
      .overrideProvider(PharmacySource)
      .useValue(new StubPharmacySource())
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    http = request(app.getHttpServer());
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /markets/today lists today’s market as open now, cacheable', async () => {
    const res = await http.get('/api/v1/markets/today').expect(200);
    expect(res.headers['cache-control']).toContain('max-age=300');
    expect(res.headers.etag).toBeDefined();
    expect(res.body).toMatchObject({
      date: '2026-12-09',
      configured: true,
      markets: [
        {
          status: 'SCHEDULED',
          openNow: true,
          opensAtLocal: '08:00',
          closesAtLocal: '18:00',
          opensAt: '2026-12-09T05:00:00.000Z',
          market: { name: '[ÖRNEK] Çarşamba Pazarı' },
        },
      ],
    });
  });

  it('GET /markets/schedule shows next week’s cancellation with its reason', async () => {
    const res = await http.get('/api/v1/markets/schedule?from=2026-12-14&to=2026-12-20').expect(200);
    const { days } = res.body as { days: unknown[] };
    expect(days).toHaveLength(7);
    expect(days[2]).toMatchObject({
      date: '2026-12-16',
      weekday: 2,
      markets: [{ status: 'CANCELLED', opensAt: null, note: '[ÖRNEK] Yol çalışması nedeniyle kurulmayacak' }],
    });
  });

  it('GET /markets/schedule rejects malformed and too long ranges with the standard error', async () => {
    const bad = await http.get('/api/v1/markets/schedule?from=09.12.2026').expect(400);
    expect(bad.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    await http.get('/api/v1/markets/schedule?from=2026-12-01&to=2027-02-01').expect(400);
  });

  it('GET /announcements filters by neighborhood and validates paging', async () => {
    const mine = await http.get(`/api/v1/announcements?neighborhoodId=${neighborhoodId}`).expect(200);
    expect(mine.body).toMatchObject({ total: 1, items: [{ id: announcementId, type: 'OUTAGE', districtWide: false }] });
    await http.get('/api/v1/announcements?limit=500').expect(400);
    await http.get('/api/v1/announcements?neighborhoodId=not-a-uuid').expect(400);
    const unknown = await http.get('/api/v1/announcements?neighborhoodId=00000000-0000-4000-8000-000000000000').expect(404);
    expect(unknown.body).toMatchObject({ code: 'NOT_FOUND' });
  });

  it('GET /announcements/:id returns one, 404 for unknown', async () => {
    await http.get(`/api/v1/announcements/${announcementId}`).expect(200);
    await http.get('/api/v1/announcements/00000000-0000-4000-8000-000000000000').expect(404);
  });

  it('GET /emergency-contacts carries the verification source', async () => {
    const res = await http.get('/api/v1/emergency-contacts').expect(200);
    const contacts = res.body as Array<{ number: string; source: string }>;
    expect(contacts.map((c) => c.number)).toEqual(['112']);
    expect(contacts[0].source).toContain('afad.gov.tr');
  });

  it('GET /neighborhoods and /gallery answer for guests', async () => {
    const hoods = await http.get('/api/v1/neighborhoods').expect(200);
    expect(hoods.body).toMatchObject([{ name: '[ÖRNEK] Merkez', muhtar: { name: '[ÖRNEK] Muhtar' } }]);
    await http.get('/api/v1/gallery').expect(200, []);
  });

  it('GET /home sums up today in one request', async () => {
    const res = await http.get(`/api/v1/home?neighborhoodId=${neighborhoodId}`).expect(200);
    expect(res.headers['cache-control']).toContain('max-age=60');
    expect(res.body).toMatchObject({
      date: '2026-12-09',
      unavailable: [],
      markets: { configured: true, markets: [{ openNow: true }] },
      pharmacies: { mode: 'date', pharmacies: [{ name: '[ÖRNEK] AKŞAM ECZANESİ', onDutyNow: false }] },
      announcements: { total: 1, items: [{ id: announcementId }] },
      gallery: [],
    });
  });

  it('GET /home falls back to district-wide announcements for a stale neighborhood id', async () => {
    const res = await http.get('/api/v1/home?neighborhoodId=00000000-0000-4000-8000-000000000000').expect(200);
    expect(res.body).toMatchObject({ unavailable: [], announcements: { total: 1 } });
  });

  it('GET /home keeps the other sections when one source fails', async () => {
    const original = markets.findWithRules.bind(markets);
    markets.findWithRules = () => Promise.reject(new Error('db down'));
    try {
      const res = await http.get('/api/v1/home').expect(200);
      expect(res.body).toMatchObject({ markets: null, unavailable: ['markets'], pharmacies: { pharmacies: [{}] } });
    } finally {
      markets.findWithRules = original;
    }
  });
});
