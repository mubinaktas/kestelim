import type { Clock } from '../../common/clock';
import type { PrismaService } from '../../prisma/prisma.service';
import { AppointmentReportService } from './appointment-report.service';

describe('appointment report periods (K-038)', () => {
  const clock: Clock = { now: () => new Date('2026-12-08T21:30:00Z') }; // Wednesday 00:30 in Istanbul
  const svc = new AppointmentReportService({} as PrismaService, clock);

  it('defaults to the Monday–Sunday week of today in Istanbul time', () => {
    expect(svc.range({})).toEqual({ period: 'week', from: '2026-12-07', to: '2026-12-13' });
  });

  it('week containing a Sunday starts on the Monday before', () => {
    expect(svc.range({ period: 'week', date: '2026-12-13' })).toEqual({ period: 'week', from: '2026-12-07', to: '2026-12-13' });
  });

  it('calendar months, including February and December', () => {
    expect(svc.range({ period: 'month', date: '2028-02-10' })).toEqual({ period: 'month', from: '2028-02-01', to: '2028-02-29' });
    expect(svc.range({ period: 'month', date: '2026-12-31' })).toEqual({ period: 'month', from: '2026-12-01', to: '2026-12-31' });
  });

  it('explicit ranges: both ends required, ordered, at most 366 days', () => {
    expect(svc.range({ from: '2026-01-01', to: '2026-12-31' })).toEqual({ period: 'custom', from: '2026-01-01', to: '2026-12-31' });
    expect(() => svc.range({ from: '2026-01-01' })).toThrow();
    expect(() => svc.range({ from: '2026-02-01', to: '2026-01-01' })).toThrow();
    expect(() => svc.range({ from: '2025-01-01', to: '2026-12-31' })).toThrow();
    expect(() => svc.range({ date: '2026-13-01' })).toThrow();
  });
});
