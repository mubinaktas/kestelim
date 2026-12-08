import { FakeClock } from '../../auth/testing/in-memory-repositories';
import { parseTurkishDateTime } from '../../common/istanbul-time';
import { createStaffTestApp } from '../../staff/testing/staff-test-app';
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

describe('Duty pharmacy corrections from the staff panel (e2e)', () => {
  const clock = new FakeClock(t('08.12.2026 10:00'));
  const pharmacies = new InMemoryPharmacyRepository(clock);
  let ctx: Awaited<ReturnType<typeof createStaffTestApp>>;
  let editor: string;
  let clerk: string;

  beforeAll(async () => {
    ctx = await createStaffTestApp(clock, (builder, shared) =>
      builder
        .overrideProvider(PharmacyRepository)
        .useValue(pharmacies)
        .overrideProvider(DataSourceRunRepository)
        .useValue(new InMemoryDataSourceRunRepository())
        .overrideProvider(PharmacySource)
        .useValue(new StubPharmacySource())
        .overrideProvider(PharmacyAdminRepository)
        .useValue(new InMemoryPharmacyAdminRepository(pharmacies, shared.audit)),
    );
    editor = (await ctx.enrolStaff('editor@example.test', 'CONTENT_EDITOR')).accessToken;
    clerk = (await ctx.enrolStaff('clerk@example.test', 'STAFF')).accessToken;
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  it('lets a content editor add a pharmacy and a night shift that the app then shows', async () => {
    const created = await ctx
      .http()
      .post('/api/v1/admin/pharmacies')
      .set(auth(editor))
      .send({ name: '[ÖRNEK] PANEL ECZANESİ', address: '[ÖRNEK] MAH. 3.SOK. NO:5', phones: ['0224 000 00 03'], lat: 40.2, lng: 29.21 })
      .expect(201);
    const pharmacyId = (created.body as { id: string }).id;
    expect(created.body).toMatchObject({ sourceManaged: false, active: true, addressNote: null });

    const shift = await ctx
      .http()
      .post('/api/v1/admin/pharmacy-shifts')
      .set(auth(editor))
      .send({ pharmacyId, startsAt: '2026-12-08T18:30:00+03:00', endsAt: '2026-12-09T08:30:00+03:00' })
      .expect(201);
    expect(shift.body).toMatchObject({ source: 'MANUAL', date: '2026-12-08' });

    const day = await ctx.http().get('/api/v1/admin/pharmacy-shifts?date=2026-12-08').set(auth(editor)).expect(200);
    expect(day.headers['cache-control']).toBe('no-store');
    expect(day.body).toHaveLength(1);

    clock.advanceSeconds(12 * 3600); // 22:00, during the shift
    const listing = await ctx.http().get('/api/v1/pharmacies/duty').expect(200);
    expect(listing.body).toMatchObject({ stale: false, pharmacies: [{ id: pharmacyId, onDutyNow: true }] });

    expect(ctx.audit.rows.filter((r) => r.action.startsWith('PHARMACY_') || r.action.startsWith('DUTY_'))).toEqual([
      expect.objectContaining({ action: 'PHARMACY_CREATED', entityId: pharmacyId }),
      expect.objectContaining({ action: 'DUTY_SHIFT_SAVED', entityId: (shift.body as { id: string }).id }),
    ]);
  });

  it('refuses staff without the content role, and citizens', async () => {
    const res = await ctx.http().get('/api/v1/admin/pharmacies').set(auth(clerk)).expect(403);
    expect(res.body).toMatchObject({ code: 'FORBIDDEN' });
    await ctx.http().get('/api/v1/admin/pharmacies').expect(401);
  });

  it('rejects times without an explicit offset and unknown fields', async () => {
    const [p] = (await ctx.http().get('/api/v1/admin/pharmacies').set(auth(editor)).expect(200)).body as { id: string }[];
    await ctx
      .http()
      .post('/api/v1/admin/pharmacy-shifts')
      .set(auth(editor))
      .send({ pharmacyId: p.id, startsAt: '2026-12-10T18:30', endsAt: '2026-12-11T08:30' })
      .expect(400);
    await ctx
      .http()
      .post('/api/v1/admin/pharmacies')
      .set(auth(editor))
      .send({ name: 'X ECZANESİ', address: 'Bir adres', phones: [], officialSourceId: 'sneaky' })
      .expect(400);
    // Swapped coordinates fall outside Turkey.
    await ctx
      .http()
      .post('/api/v1/admin/pharmacies')
      .set(auth(editor))
      .send({ name: 'X ECZANESİ', address: 'Bir adres', phones: [], lat: 29.21, lng: 40.2 })
      .expect(400);
  });

  it('explains in Turkish why a shift is refused', async () => {
    const [p] = (await ctx.http().get('/api/v1/admin/pharmacies').set(auth(editor)).expect(200)).body as { id: string }[];
    const res = await ctx
      .http()
      .post('/api/v1/admin/pharmacy-shifts')
      .set(auth(editor))
      .send({ pharmacyId: p.id, startsAt: '2026-12-10T18:30:00+03:00', endsAt: '2026-12-13T08:30:00+03:00' })
      .expect(400);
    expect(res.body).toMatchObject({ code: 'SHIFT_INVALID' });
    expect((res.body as { message: string }).message).toContain('48 saat');
  });
});
