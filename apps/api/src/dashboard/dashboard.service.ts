import { Injectable } from '@nestjs/common';
import { isLocalDate, localDateOf, localDayBounds } from '../appointments/local-time';
import { Principal, unitFilter } from '../authz/principal';
import { Clock } from '../common/clock';
import { PrismaService } from '../prisma/prisma.service';

const OPEN_COMPLAINT = ['RECEIVED', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED'] as const;
const DAY_MS = 86_400_000;

/**
 * Panel home "today" snapshot (CLAUDE.md §8.1 Gösterge paneli), scoped to the caller's units
 * (K-026, K-035). Long-range complaint statistics live in /admin/complaint-reports.
 */
@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  async summary(p: Principal, date?: string) {
    const now = this.clock.now();
    const day = date && isLocalDate(date) ? date : localDateOf(now);
    const { start, end } = localDayBounds(day);
    const units = unitFilter(p);
    // Admins (null) see everything, including complaints not yet routed to a unit.
    const unitWhere = units === null ? {} : { unitId: { in: [...units] } };

    const [byStatus, received, open, overdue, flagged, satisfaction] = await Promise.all([
      this.prisma.appointment.groupBy({
        by: ['status'],
        where: { ...unitWhere, slot: { startsAt: { gte: start, lt: end } } },
        _count: { _all: true },
      }),
      this.prisma.complaint.count({ where: { ...unitWhere, deletedAt: null, createdAt: { gte: start, lt: end } } }),
      this.prisma.complaint.count({ where: { ...unitWhere, deletedAt: null, status: { in: [...OPEN_COMPLAINT] } } }),
      this.prisma.complaint.count({
        where: { ...unitWhere, deletedAt: null, status: { in: [...OPEN_COMPLAINT] }, slaDueAt: { lt: now } },
      }),
      this.prisma.complaint.count({ where: { ...unitWhere, deletedAt: null, moderationStatus: 'FLAGGED' } }),
      this.prisma.complaint.aggregate({
        where: {
          ...unitWhere,
          deletedAt: null,
          satisfactionScore: { not: null },
          resolvedAt: { gte: new Date(now.getTime() - 30 * DAY_MS) },
        },
        _avg: { satisfactionScore: true },
        _count: { satisfactionScore: true },
      }),
    ]);

    const counts = Object.fromEntries(byStatus.map((r) => [r.status, r._count._all])) as Record<string, number>;
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    return {
      date: day,
      generatedAt: now.toISOString(),
      scope: units === null ? 'ALL_UNITS' : 'OWN_UNITS',
      appointments: {
        total,
        booked: counts.BOOKED ?? 0,
        completed: counts.COMPLETED ?? 0,
        noShow: counts.NO_SHOW ?? 0,
        cancelled: (counts.CANCELLED_BY_USER ?? 0) + (counts.CANCELLED_BY_UNIT ?? 0),
      },
      complaints: {
        receivedToday: received,
        open,
        slaOverdue: overdue,
        awaitingModeration: flagged,
      },
      satisfaction: {
        last30DaysAverage:
          satisfaction._avg.satisfactionScore === null ? null : Math.round(satisfaction._avg.satisfactionScore * 10) / 10,
        ratings: satisfaction._count.satisfactionScore,
      },
    };
  }
}
