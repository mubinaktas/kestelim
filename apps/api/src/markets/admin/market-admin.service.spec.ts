import { ApiError } from '../../common/api-error';
import type { PrismaService } from '../../prisma/prisma.service';
import type { CreateMarketDto } from './market-admin.dto';
import { MarketAdminService, StaffActor } from './market-admin.service';

const ACTOR: StaffActor = { actorId: '0190c0de-0000-7000-8000-000000000001', ip: null, userAgent: 'jest' };

/** Validation runs before any database call, so a prisma stub that throws proves no write happened. */
function service(found = true) {
  const prisma = {
    market: { findUnique: jest.fn().mockResolvedValue(found ? { id: 'm1' } : null) },
    marketScheduleException: { findUnique: jest.fn().mockResolvedValue(null) },
    $transaction: jest.fn().mockRejectedValue(new Error('write attempted')),
  };
  return { svc: new MarketAdminService(prisma as unknown as PrismaService), prisma };
}

const base: CreateMarketDto = {
  name: 'Test Pazarı',
  address: 'Test Mah.',
  source: 'Belediye duyurusu',
  rules: [{ weekday: 1, opens: '08:00', closes: '18:00', activeFrom: '2026-01-01' }],
};

const code = async (p: Promise<unknown>) => (await p.catch((e: unknown) => e)) as ApiError;

describe('MarketAdminService validation', () => {
  it('rejects a rule that closes before it opens, without writing', async () => {
    const { svc, prisma } = service();
    const err = await code(svc.create({ ...base, rules: [{ ...base.rules[0], closes: '07:00' }] }, ACTOR));
    expect(err).toBeInstanceOf(ApiError);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects an impossible calendar date', async () => {
    const { svc, prisma } = service();
    const err = await code(svc.create({ ...base, rules: [{ ...base.rules[0], activeFrom: '2026-02-31' }] }, ACTOR));
    expect(err).toBeInstanceOf(ApiError);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects an end date before the start date', async () => {
    const { svc } = service();
    const err = await code(svc.create({ ...base, rules: [{ ...base.rules[0], activeTo: '2025-12-31' }] }, ACTOR));
    expect(err).toBeInstanceOf(ApiError);
  });

  it('requires an address when a market is moved', async () => {
    const { svc, prisma } = service();
    const err = await code(svc.addException('m1', { date: '2026-12-25', type: 'MOVED', note: 'Yol çalışması' }, ACTOR));
    expect(err).toBeInstanceOf(ApiError);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('requires valid new hours when the time changes', async () => {
    const { svc } = service();
    const err = await code(
      svc.addException('m1', { date: '2026-12-25', type: 'TIME_CHANGED', note: 'Geç açılacak', newOpens: '10:00', newCloses: '09:00' }, ACTOR),
    );
    expect(err).toBeInstanceOf(ApiError);
  });

  it('answers not found for an unknown market', async () => {
    const { svc } = service(false);
    const err = await code(svc.addException('m1', { date: '2026-12-25', type: 'CANCELLED', note: 'Bayram' }, ACTOR));
    expect(err).toBeInstanceOf(ApiError);
    expect(err.getStatus()).toBe(404);
  });
});
