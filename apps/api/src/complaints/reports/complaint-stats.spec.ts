import type { ReportRow } from '../complaint.repositories';
import { computeComplaintStats } from './complaint-stats';
import { toCsv } from './csv';

const T0 = new Date('2026-12-01T09:00:00Z');
const h = (hours: number) => new Date(T0.getTime() + hours * 3_600_000);
const row = (over: Partial<ReportRow>): ReportRow => ({
  trackingNo: 'KST-2026-000001',
  status: 'RECEIVED',
  priority: 'NORMAL',
  categoryId: 'cat-a',
  unitId: 'unit-a',
  neighborhoodId: null,
  createdAt: T0,
  resolvedAt: null,
  slaDueAt: h(24),
  satisfactionScore: null,
  supportCount: 0,
  ...over,
});
const names = {
  categories: new Map([
    ['cat-a', '[ÖRNEK] Aydınlatma'],
    ['cat-b', '[ÖRNEK] Çöp'],
  ]),
  units: new Map([['unit-a', '[ÖRNEK] Fen İşleri']]),
  neighborhoods: new Map([['n-1', '[ÖRNEK] Merkez']]),
};

describe('computeComplaintStats', () => {
  it('handles an empty window', () => {
    const s = computeComplaintStats([], names, h(0));
    expect(s).toMatchObject({ total: 0, resolved: 0, slaMetRate: null, resolutionHours: { average: null, median: null } });
    expect(s.satisfaction).toEqual({ count: 0, average: null, distribution: { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 } });
  });

  it('computes resolution time, SLA compliance, overdue and satisfaction', () => {
    const rows = [
      row({ status: 'CLOSED', resolvedAt: h(10), satisfactionScore: 5, neighborhoodId: 'n-1' }),
      row({ status: 'RESOLVED', resolvedAt: h(30), categoryId: 'cat-b' }), // SLA missed
      row({ status: 'CLOSED', resolvedAt: h(20), satisfactionScore: 2 }),
      row({ status: 'IN_PROGRESS' }), // open, overdue at h(48)
      row({ status: 'REJECTED' }),
    ];
    const s = computeComplaintStats(rows, names, h(48));
    expect(s.total).toBe(5);
    expect(s.byStatus).toMatchObject({ CLOSED: 2, RESOLVED: 1, IN_PROGRESS: 1, REJECTED: 1, RECEIVED: 0 });
    expect(s.resolved).toBe(3);
    expect(s.resolutionHours).toEqual({ average: 20, median: 20 });
    expect(s.slaMetRate).toBe(0.667);
    expect(s.openOverdue).toBe(1);
    expect(s.satisfaction).toEqual({ count: 2, average: 3.5, distribution: { '1': 0, '2': 1, '3': 0, '4': 0, '5': 1 } });
    expect(s.byCategory).toEqual([
      { id: 'cat-a', name: '[ÖRNEK] Aydınlatma', count: 4 },
      { id: 'cat-b', name: '[ÖRNEK] Çöp', count: 1 },
    ]);
    expect(s.byNeighborhood).toEqual([
      { id: null, name: null, count: 4 },
      { id: 'n-1', name: '[ÖRNEK] Merkez', count: 1 },
    ]);
  });

  it('uses the middle pair for an even median', () => {
    const rows = [10, 20, 30, 50].map((x) => row({ resolvedAt: h(x), status: 'RESOLVED' }));
    expect(computeComplaintStats(rows, names, h(0)).resolutionHours).toEqual({ average: 27.5, median: 25 });
  });
});

describe('toCsv', () => {
  it('writes an Excel-friendly Turkish CSV', () => {
    const csv = toCsv(['Konu', 'Sayı'], [['Çöp; konteyner', 3], ['"Tırnak"', null]]);
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv).toBe('﻿Konu;Sayı\r\n"Çöp; konteyner";3\r\n"""Tırnak""";\r\n');
  });

  it('neutralises formula injection', () => {
    const csv = toCsv(['a'], [['=HYPERLINK("http://x")'], ['+90'], ['-1'], ['@SUM(A1)']]);
    expect(csv).toContain(`"'=HYPERLINK(""http://x"")"`);
    expect(csv).toContain("'+90");
    expect(csv).toContain("'-1");
    expect(csv).toContain("'@SUM(A1)");
  });
});
