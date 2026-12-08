import { FakeClock } from '../../auth/testing/in-memory-repositories';
import { InMemoryAuditRepository } from '../../audit/audit.repository';
import { ApiError } from '../../common/api-error';
import { parseTurkishDateTime } from '../../common/istanbul-time';
import type { DutyRecord } from '../sources/pharmacy-source';
import { InMemoryPharmacyAdminRepository, InMemoryPharmacyRepository } from '../testing/in-memory-pharmacy.repositories';
import { PharmacyAdminService, StaffActor } from './pharmacy-admin.service';

const t = (s: string) => parseTurkishDateTime(s)!;
const ACTOR: StaffActor = { actorId: '0190c0de-0000-7000-8000-000000000001', ip: '203.0.113.9', userAgent: 'jest' };

function setup() {
  const clock = new FakeClock(t('08.12.2026 10:00'));
  const base = new InMemoryPharmacyRepository(clock);
  const audit = new InMemoryAuditRepository();
  const service = new PharmacyAdminService(new InMemoryPharmacyAdminRepository(base, audit), clock);
  return { clock, base, audit, service };
}

const INPUT = {
  name: '  [ÖRNEK] YENİ ECZANE ',
  address: '[ÖRNEK] MAH. 2.SOK. NO:3',
  addressNote: '  ',
  phones: ['0224 000 00 02', ' 0224  000 00 02', ''],
  lat: 40.2,
  lng: 29.21,
};

const scraped = (startsAt: Date, endsAt: Date): DutyRecord => ({
  name: '[ÖRNEK] KAYNAK ECZANESİ',
  district: 'KESTEL',
  address: '[ÖRNEK] MAH. 1.SOK. NO:1',
  addressNote: null,
  phones: ['0224 000 00 01'],
  lat: 40.19,
  lng: 29.2,
  startsAt,
  endsAt,
});

async function scrape(base: InMemoryPharmacyRepository, startsAt: Date, endsAt: Date) {
  await base.saveScrapedSnapshot({
    sourceId: 'stub-source',
    fetchedAt: t('08.12.2026 08:00'),
    contentHash: 'h1',
    shifts: [{ officialSourceId: 'stub-source#KESTEL#KAYNAK', record: scraped(startsAt, endsAt) }],
  });
  return base.pharmacies.find((p) => p.officialSourceId)!;
}

async function expectCode(promise: Promise<unknown>, code: string): Promise<void> {
  const err = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(ApiError);
  expect((err as ApiError).code).toBe(code);
}

describe('PharmacyAdminService — pharmacies', () => {
  it('adds a pharmacy the source does not list, tidied, with an audit row', async () => {
    const { service, audit } = setup();
    const created = await service.createPharmacy(INPUT, ACTOR);
    expect(created).toMatchObject({
      name: '[ÖRNEK] YENİ ECZANE',
      addressNote: null,
      phones: ['0224 000 00 02'],
      active: true,
      sourceManaged: false,
    });
    expect(audit.entries).toEqual([
      expect.objectContaining({ action: 'PHARMACY_CREATED', entity: 'pharmacy', entityId: created.id, actorId: ACTOR.actorId, ip: ACTOR.ip }),
    ]);
  });

  it('records only what changed, and nothing when nothing changed', async () => {
    const { service, audit } = setup();
    const created = await service.createPharmacy(INPUT, ACTOR);
    await service.updatePharmacy(created.id, { name: '[ÖRNEK] YENİ ECZANE', phones: ['0224 000 00 09'] }, ACTOR);
    expect(audit.entries[1]).toMatchObject({
      action: 'PHARMACY_UPDATED',
      // Phone numbers are masked in audit rows like everywhere else (AuditService, CLAUDE.md §10.2).
      diff: { before: { phones: ['*********02'] }, after: { phones: ['*********09'] } },
    });
    await service.updatePharmacy(created.id, { phones: ['0224 000 00 09'] }, ACTOR);
    expect(audit.entries).toHaveLength(2);
  });

  it('leaves source data to the source but lets staff hide a pharmacy', async () => {
    const { service, base } = setup();
    const p = await scrape(base, t('08.12.2026 18:30'), t('09.12.2026 08:30'));
    await expectCode(service.updatePharmacy(p.id, { phones: ['0224 999 99 99'] }, ACTOR), 'PHARMACY_SOURCE_MANAGED');
    await expect(service.updatePharmacy(p.id, { active: false }, ACTOR)).resolves.toMatchObject({ active: false });
    // The next scrape refreshes details but does not bring it back.
    await scrape(base, t('08.12.2026 18:30'), t('09.12.2026 08:30'));
    expect(base.pharmacies.find((x) => x.id === p.id)?.active).toBe(false);
    await expectCode(service.updatePharmacy('0190c0de-0000-7000-8000-00000000dead', { active: false }, ACTOR), 'NOT_FOUND');
  });
});

describe('PharmacyAdminService — shifts', () => {
  it('enters a shift by hand that the public listing then shows', async () => {
    const { service, base, audit } = setup();
    const p = await service.createPharmacy(INPUT, ACTOR);
    const shift = await service.createShift({ pharmacyId: p.id, startsAt: t('08.12.2026 18:30'), endsAt: t('09.12.2026 08:30') }, ACTOR);
    expect(shift).toMatchObject({ source: 'MANUAL', date: '2026-12-08', pharmacy: { id: p.id } });

    const onDuty = await base.findShiftsCovering(t('09.12.2026 02:00'));
    expect(onDuty.map((s) => s.pharmacy.id)).toEqual([p.id]);
    expect(await base.latestManualChangeAt()).toEqual(t('08.12.2026 10:00'));
    expect(audit.entries.at(-1)).toMatchObject({ action: 'DUTY_SHIFT_SAVED', entity: 'pharmacy_duty_day', entityId: shift.id });
  });

  it('takes over a wrong scraped shift; the scraper then leaves it alone', async () => {
    const { service, base, audit } = setup();
    const p = await scrape(base, t('08.12.2026 18:30'), t('09.12.2026 08:30'));
    const fixed = await service.createShift({ pharmacyId: p.id, startsAt: t('08.12.2026 18:30'), endsAt: t('09.12.2026 09:00') }, ACTOR);
    expect(fixed.source).toBe('MANUAL');
    expect(audit.entries.at(-1)?.diff).toMatchObject({
      tookOverFromSource: { endsAt: t('09.12.2026 08:30').toISOString() },
    });

    await scrape(base, t('08.12.2026 18:30'), t('09.12.2026 08:30'));
    expect(base.shifts).toHaveLength(1);
    expect(base.shifts[0]).toMatchObject({ source: 'MANUAL', endsAt: t('09.12.2026 09:00') });
  });

  it('does not overwrite a colleague’s manual entry', async () => {
    const { service } = setup();
    const p = await service.createPharmacy(INPUT, ACTOR);
    const window = { pharmacyId: p.id, startsAt: t('08.12.2026 18:30'), endsAt: t('09.12.2026 08:30') };
    await service.createShift(window, ACTOR);
    await expectCode(service.createShift({ ...window, endsAt: t('09.12.2026 09:00') }, ACTOR), 'SHIFT_CONFLICT');
  });

  it.each([
    ['ends before it starts', '08.12.2026 18:30', '08.12.2026 18:00'],
    ['is longer than 48 hours', '08.12.2026 18:30', '10.12.2026 19:00'],
    ['is in the wrong year', '08.12.2062 18:30', '09.12.2062 08:30'],
    ['is long past', '01.10.2026 18:30', '02.10.2026 08:30'],
  ])('refuses a shift that %s', async (_label, start, end) => {
    const { service } = setup();
    const p = await service.createPharmacy(INPUT, ACTOR);
    await expectCode(service.createShift({ pharmacyId: p.id, startsAt: t(start), endsAt: t(end) }, ACTOR), 'SHIFT_INVALID');
  });

  it('refuses a shift for an unknown pharmacy', async () => {
    const { service } = setup();
    await expectCode(
      service.createShift(
        { pharmacyId: '0190c0de-0000-7000-8000-00000000dead', startsAt: t('08.12.2026 18:30'), endsAt: t('09.12.2026 08:30') },
        ACTOR,
      ),
      'NOT_FOUND',
    );
  });

  it('edits and deletes manual shifts only', async () => {
    const { service, base, audit } = setup();
    const scrapedPharmacy = await scrape(base, t('08.12.2026 18:30'), t('09.12.2026 08:30'));
    const scrapedShift = base.shifts[0];
    await expectCode(service.updateShift(scrapedShift.id, { endsAt: t('09.12.2026 09:00') }, ACTOR), 'SHIFT_NOT_MANUAL');
    await expectCode(service.deleteShift(scrapedShift.id, ACTOR), 'SHIFT_NOT_MANUAL');

    const p = await service.createPharmacy(INPUT, ACTOR);
    const a = await service.createShift({ pharmacyId: p.id, startsAt: t('08.12.2026 18:30'), endsAt: t('09.12.2026 08:30') }, ACTOR);
    const b = await service.createShift({ pharmacyId: p.id, startsAt: t('09.12.2026 18:30'), endsAt: t('10.12.2026 08:30') }, ACTOR);
    await expectCode(service.updateShift(b.id, { startsAt: t('08.12.2026 18:30') }, ACTOR), 'SHIFT_CONFLICT');

    const moved = await service.updateShift(b.id, { startsAt: t('09.12.2026 19:00') }, ACTOR);
    expect(moved).toMatchObject({ date: '2026-12-09', startsAt: t('09.12.2026 19:00'), endsAt: t('10.12.2026 08:30') });
    expect(audit.entries.at(-1)).toMatchObject({
      action: 'DUTY_SHIFT_UPDATED',
      diff: { before: { startsAt: t('09.12.2026 18:30').toISOString() }, after: { startsAt: t('09.12.2026 19:00').toISOString() } },
    });

    await service.deleteShift(a.id, ACTOR);
    expect(base.shifts.map((s) => s.id)).not.toContain(a.id);
    expect(audit.entries.at(-1)).toMatchObject({ action: 'DUTY_SHIFT_DELETED', entityId: a.id });
    expect(scrapedPharmacy.active).toBe(true);
  });

  it('lists a day’s shifts with where they came from', async () => {
    const { service, base } = setup();
    await scrape(base, t('08.12.2026 18:30'), t('09.12.2026 08:30'));
    const p = await service.createPharmacy(INPUT, ACTOR);
    await service.createShift({ pharmacyId: p.id, startsAt: t('08.12.2026 19:00'), endsAt: t('09.12.2026 09:00') }, ACTOR);
    const day = await service.listShifts('2026-12-08');
    expect(day.map((s) => s.source)).toEqual(['SCRAPER', 'MANUAL']);
    await expect(service.listShifts('2026-12-09')).resolves.toEqual([]);
    await expectCode(service.listShifts('2026-02-30'), 'VALIDATION_FAILED');
  });
});
