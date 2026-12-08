import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApp } from '../../app.setup';
import { InMemoryAuditRepository } from '../../audit/audit.repository';
import type { Role } from '../../auth/auth.types';
import { FakeClock } from '../../auth/testing/in-memory-repositories';
import { InMemoryPrincipalRepository, PrincipalRepository } from '../../authz/principal.repository';
import { signTestToken } from '../../authz/testing';
import { Clock } from '../../common/clock';
import { parseTurkishDateTime } from '../../common/istanbul-time';
import { PrismaService } from '../../prisma/prisma.service';
import { DataSourceRunRepository, PharmacyRepository } from '../pharmacy.repositories';
import { PharmacySource } from '../sources/pharmacy-source';
import {
  InMemoryDataSourceRunRepository,
  InMemoryPharmacyAdminRepository,
  InMemoryPharmacyRepository,
  StubPharmacySource,
} from '../testing/in-memory-pharmacy.repositories';
import { PharmacyAdminRepository } from './pharmacy-admin.repository';

const t = (s: string) => parseTurkishDateTime(s)!;

/** Current role of each token subject, as AuthGuard reloads it on every request. */
class InMemoryPharmacyPrincipals extends InMemoryPrincipalRepository {
  add(id: string, role: Role): void {
    this.users.set(id, { id, role, status: 'ACTIVE', unitIds: [] });
  }
}

/** The real AppModule (routing, StaffAuth guard, validation, error format) over in-memory data. */
describe('Duty pharmacy corrections from the staff panel (e2e)', () => {
  const clock = new FakeClock(t('08.12.2026 10:00'));
  const pharmacies = new InMemoryPharmacyRepository(clock);
  const audit = new InMemoryAuditRepository();
  const principals = new InMemoryPharmacyPrincipals();
  let app: INestApplication<App>;
  let editor: string;
  let clerk: string;
  let citizen: string;

  beforeAll(async () => {
    Object.assign(process.env, {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      JWT_ACCESS_SECRET: 'e2e-jwt-secret-e2e-jwt-secret-e2e-0003',
      OTP_PEPPER: 'e2e-pepper-e2e-pepper-e2e-pepper-0003',
      TOTP_ENCRYPTION_KEY: 'test-totp-key-test-totp-key-test-totp-0003',
      SMS_PROVIDER: 'console',
      JOBS_ENABLED: 'false',
    });
    const { AppModule } = await import('../../app.module');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({ $queryRaw: () => Promise.resolve([{ ok: 1 }]), $disconnect: () => Promise.resolve() })
      .overrideProvider(Clock)
      .useValue(clock)
      .overrideProvider(PrincipalRepository)
      .useValue(principals)
      .overrideProvider(PharmacyRepository)
      .useValue(pharmacies)
      .overrideProvider(DataSourceRunRepository)
      .useValue(new InMemoryDataSourceRunRepository())
      .overrideProvider(PharmacySource)
      .useValue(new StubPharmacySource())
      .overrideProvider(PharmacyAdminRepository)
      .useValue(new InMemoryPharmacyAdminRepository(pharmacies, audit))
      .compile();
    app = moduleRef.createNestApplication<INestApplication<App>>();
    configureApp(app);
    await app.init();

    // Tokens as the staff login (password + TOTP) and citizen OTP login issue them.
    const jwt = app.get(JwtService);
    const token = (id: string, role: Role, typ: 'staff' | 'citizen') => {
      principals.add(id, role);
      return signTestToken(jwt, { sub: id, role, typ });
    };
    editor = token('0190c0de-0000-7000-8000-0000000000e1', 'CONTENT_EDITOR', 'staff');
    clerk = token('0190c0de-0000-7000-8000-0000000000c1', 'STAFF', 'staff');
    citizen = token('0190c0de-0000-7000-8000-0000000000a1', 'CITIZEN', 'citizen');
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  it('lets a content editor add a pharmacy and a night shift that the app then shows', async () => {
    const created = await http()
      .post('/api/v1/admin/pharmacies')
      .set(auth(editor))
      .send({ name: '[ÖRNEK] PANEL ECZANESİ', address: '[ÖRNEK] MAH. 3.SOK. NO:5', phones: ['0224 000 00 03'], lat: 40.2, lng: 29.21 })
      .expect(201);
    const pharmacyId = (created.body as { id: string }).id;
    expect(created.body).toMatchObject({ sourceManaged: false, active: true, addressNote: null });

    const shift = await http()
      .post('/api/v1/admin/pharmacy-shifts')
      .set(auth(editor))
      .send({ pharmacyId, startsAt: '2026-12-08T18:30:00+03:00', endsAt: '2026-12-09T08:30:00+03:00' })
      .expect(201);
    expect(shift.body).toMatchObject({ source: 'MANUAL', date: '2026-12-08' });

    const day = await http().get('/api/v1/admin/pharmacy-shifts?date=2026-12-08').set(auth(editor)).expect(200);
    expect(day.headers['cache-control']).toBe('no-store');
    expect(day.body).toHaveLength(1);

    clock.advanceSeconds(12 * 3600); // 22:00, during the shift
    const listing = await http().get('/api/v1/pharmacies/duty').expect(200);
    expect(listing.body).toMatchObject({ stale: false, pharmacies: [{ id: pharmacyId, onDutyNow: true }] });

    expect(audit.entries.filter((r) => r.action.startsWith('PHARMACY_') || r.action.startsWith('DUTY_'))).toEqual([
      expect.objectContaining({ action: 'PHARMACY_CREATED', entityId: pharmacyId }),
      expect.objectContaining({ action: 'DUTY_SHIFT_SAVED', entityId: (shift.body as { id: string }).id }),
    ]);
  });

  it('refuses staff without the content role, citizens and anonymous callers', async () => {
    const res = await http().get('/api/v1/admin/pharmacies').set(auth(clerk)).expect(403);
    expect(res.body).toMatchObject({ code: 'FORBIDDEN' });
    await http().post('/api/v1/admin/pharmacy-shifts').set(auth(clerk)).send({}).expect(403);
    // A citizen token never opens /admin, whatever role it claims.
    await http().get('/api/v1/admin/pharmacies').set(auth(citizen)).expect(401);
    await http().get('/api/v1/admin/pharmacies').expect(401);
  });

  it('cuts off an editor whose role was taken away, without waiting for the token to expire', async () => {
    const demoted = signTestToken(app.get(JwtService), { sub: 'demoted-editor', role: 'CONTENT_EDITOR', typ: 'staff' });
    principals.add('demoted-editor', 'CITIZEN');
    await http().get('/api/v1/admin/pharmacies').set(auth(demoted)).expect(401);
  });

  it('rejects times without an explicit offset and unknown fields', async () => {
    const [p] = (await http().get('/api/v1/admin/pharmacies').set(auth(editor)).expect(200)).body as { id: string }[];
    await http()
      .post('/api/v1/admin/pharmacy-shifts')
      .set(auth(editor))
      .send({ pharmacyId: p.id, startsAt: '2026-12-10T18:30', endsAt: '2026-12-11T08:30' })
      .expect(400);
    await http()
      .post('/api/v1/admin/pharmacies')
      .set(auth(editor))
      .send({ name: 'X ECZANESİ', address: 'Bir adres', phones: [], officialSourceId: 'sneaky' })
      .expect(400);
    // Swapped coordinates fall outside Turkey.
    await http()
      .post('/api/v1/admin/pharmacies')
      .set(auth(editor))
      .send({ name: 'X ECZANESİ', address: 'Bir adres', phones: [], lat: 29.21, lng: 40.2 })
      .expect(400);
  });

  it('explains in Turkish why a shift is refused', async () => {
    const [p] = (await http().get('/api/v1/admin/pharmacies').set(auth(editor)).expect(200)).body as { id: string }[];
    const res = await http()
      .post('/api/v1/admin/pharmacy-shifts')
      .set(auth(editor))
      .send({ pharmacyId: p.id, startsAt: '2026-12-10T18:30:00+03:00', endsAt: '2026-12-13T08:30:00+03:00' })
      .expect(400);
    expect(res.body).toMatchObject({ code: 'SHIFT_INVALID' });
    expect((res.body as { message: string }).message).toContain('48 saat');
  });
});
