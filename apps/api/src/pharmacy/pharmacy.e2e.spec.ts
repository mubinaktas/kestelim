import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApp } from '../app.setup';
import { FakeClock } from '../auth/testing/in-memory-repositories';
import { Clock } from '../common/clock';
import { parseTurkishDateTime } from '../common/istanbul-time';
import { PrismaService } from '../prisma/prisma.service';
import { DataSourceRunRepository, PharmacyRepository } from './pharmacy.repositories';
import { PharmacySource } from './sources/pharmacy-source';
import {
  InMemoryDataSourceRunRepository,
  InMemoryPharmacyRepository,
  StubPharmacySource,
} from './testing/in-memory-pharmacy.repositories';

const t = (s: string) => parseTurkishDateTime(s)!;

describe('GET /api/v1/pharmacies (e2e, in-memory persistence)', () => {
  let app: INestApplication<App>;
  let pharmacyId: string;

  beforeAll(async () => {
    Object.assign(process.env, {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      JWT_ACCESS_SECRET: 'e2e-jwt-secret-e2e-jwt-secret-e2e-0002',
      OTP_PEPPER: 'e2e-pepper-e2e-pepper-e2e-pepper-0002',
      TOTP_ENCRYPTION_KEY: 'test-totp-key-test-totp-key-test-totp-0002',
      SMS_PROVIDER: 'console',
      JOBS_ENABLED: 'false',
    });
    const { AppModule } = await import('../app.module');
    const clock = new FakeClock(t('08.12.2026 00:30'));
    const pharmacies = new InMemoryPharmacyRepository(clock);
    pharmacyId = pharmacies.addManualShift(
      {
        name: '[ÖRNEK] GECE ECZANESİ',
        address: '[ÖRNEK] MAH. 1.SOK. NO:1',
        addressNote: '(ÖRNEK PARK YANI)',
        phones: ['0224 000 00 01'],
        lat: 40.19,
        lng: 29.21,
      },
      t('07.12.2026 18:30'),
      t('08.12.2026 08:30'),
    ).id;

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({ $queryRaw: () => Promise.resolve([{ ok: 1 }]), $disconnect: () => Promise.resolve() })
      .overrideProvider(Clock)
      .useValue(clock)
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
  });

  afterAll(async () => {
    await app.close();
  });

  it('lists pharmacies on duty now with freshness info and cache headers', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/pharmacies/duty').expect(200);
    expect(res.headers['cache-control']).toContain('max-age=300');
    expect(res.headers.etag).toBeDefined();
    expect(res.body).toMatchObject({
      mode: 'now',
      date: '2026-12-08',
      stale: false,
      source: { name: 'Örnek Kaynak' },
      pharmacies: [
        {
          id: pharmacyId,
          name: '[ÖRNEK] GECE ECZANESİ',
          phones: ['0224 000 00 01'],
          startsAt: '2026-12-07T15:30:00.000Z',
          endsAt: '2026-12-08T05:30:00.000Z',
          onDutyNow: true,
        },
      ],
    });
  });

  it('answers 304 when the client already has the same list', async () => {
    const first = await request(app.getHttpServer()).get('/api/v1/pharmacies/duty').expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/pharmacies/duty')
      .set('if-none-match', String(first.headers.etag))
      .expect(304);
  });

  it('lists a given day', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/pharmacies/duty?date=2026-12-07').expect(200);
    expect(res.body).toMatchObject({ mode: 'date', date: '2026-12-07', pharmacies: [{ id: pharmacyId }] });
  });

  it('rejects a malformed date with the standard error shape', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/pharmacies/duty?date=08.12.2026').expect(400);
    expect(res.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    await request(app.getHttpServer()).get('/api/v1/pharmacies/duty?date=2026-02-30').expect(400);
  });

  it('returns one pharmacy, 404 for an unknown id and 400 for a non-uuid', async () => {
    const one = await request(app.getHttpServer()).get(`/api/v1/pharmacies/${pharmacyId}`).expect(200);
    expect(one.body).toMatchObject({ name: '[ÖRNEK] GECE ECZANESİ', addressNote: '(ÖRNEK PARK YANI)' });
    const missing = await request(app.getHttpServer())
      .get('/api/v1/pharmacies/00000000-0000-7000-8000-000000000000')
      .expect(404);
    expect(missing.body).toMatchObject({ code: 'NOT_FOUND' });
    await request(app.getHttpServer()).get('/api/v1/pharmacies/not-a-uuid').expect(400);
  });
});
