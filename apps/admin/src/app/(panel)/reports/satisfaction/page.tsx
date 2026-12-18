import Link from 'next/link';
import { SelectField } from '@/components/content/kit';
import { Section, Table } from '@/components/reports/kit';
import { EmptyState, Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { errorMessage } from '@/lib/api/errors';
import { canAccess } from '@/lib/nav/menu';
import { ratingLabel } from '@/lib/reports/appointments';
import { axisLabel, CHART, chartX, chartY, COUNTS, fewRatings, periodLabel, segments, SOURCES, trendQuery, windowScore, type SatisfactionTrend, type Score, type Source } from '@/lib/reports/satisfaction';
import { loadUnits } from '@/lib/server/units';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');
const t = tr.reports.trend;

/** Series colour + marker shape: identity is never colour alone (shape + legend + table). */
const SERIES: Record<Source, { color: string; shape: 'circle' | 'square' | 'triangle' }> = {
  complaints: { color: 'var(--color-chart-1)', shape: 'circle' },
  appointments: { color: 'var(--color-chart-2)', shape: 'square' },
  library: { color: 'var(--color-chart-3)', shape: 'triangle' },
};

function Marker({ shape, x, y, color }: { shape: 'circle' | 'square' | 'triangle'; x: number; y: number; color: string }) {
  const ring = { stroke: 'var(--color-surface-lowest)', strokeWidth: 2, fill: color };
  if (shape === 'circle') return <circle cx={x} cy={y} r={5} {...ring} />;
  if (shape === 'square') return <rect x={x - 4.5} y={y - 4.5} width={9} height={9} rx={1.5} {...ring} />;
  return <path d={`M${x} ${y - 6}L${x + 6} ${y + 4.5}L${x - 6} ${y + 4.5}Z`} {...ring} strokeLinejoin="round" />;
}

/** "4,3 (12 puan)", "4,0 (3 puan · az veri)", "—". */
function scoreText(s: Score): string {
  if (!s.count || s.avg === null) return '—';
  return (fewRatings(s) ? t.scoreFew : t.score).replace('{avg}', ratingLabel(s.avg)).replace('{count}', String(s.count));
}

/** Decorative line chart; the table below carries every number for screen readers (aria-hidden here). */
function TrendChart({ data }: { data: SatisfactionTrend }) {
  const n = data.periods.length;
  const shown = SOURCES.filter((s) => data.periods.some((p) => p[s].avg !== null));
  return (
    <figure className="flex flex-col gap-3">
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-on-surface" aria-hidden="true">
        {SOURCES.map((s) => (
          <li key={s} className="inline-flex items-center gap-2">
            <svg width="18" height="14" viewBox="0 0 18 14">
              <line x1="0" y1="7" x2="18" y2="7" stroke={SERIES[s].color} strokeWidth="2" />
              <Marker shape={SERIES[s].shape} x={9} y={7} color={SERIES[s].color} />
            </svg>
            {t.sources[s]}
            {shown.includes(s) ? null : <span className="text-on-surface-variant">{t.noLine}</span>}
          </li>
        ))}
      </ul>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${CHART.width} ${CHART.height}`} className="h-auto w-full min-w-[32rem]" aria-hidden="true" data-testid="trend-chart">
          {[1, 2, 3, 4, 5].map((v) => (
            <g key={v}>
              <line x1={CHART.left} x2={CHART.width - CHART.right} y1={chartY(v)} y2={chartY(v)} stroke="var(--color-outline-variant)" strokeWidth="1" />
              <text x={CHART.left - 10} y={chartY(v) + 4} textAnchor="end" fontSize="12" fill="var(--color-on-surface-variant)">
                {v}
              </text>
            </g>
          ))}
          {data.periods.map((p, i) => (
            <text key={p.from} x={chartX(i, n)} y={CHART.height - 10} textAnchor="middle" fontSize="12" fill="var(--color-on-surface-variant)">
              {axisLabel(p, data.period)}
            </text>
          ))}
          {SOURCES.map((s) =>
            segments(data.periods, s).map((seg) => (
              <g key={`${s}-${seg[0].i}`} data-series={s}>
                {seg.length > 1 ? <polyline points={seg.map((pt) => `${pt.x},${pt.y}`).join(' ')} fill="none" stroke={SERIES[s].color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /> : null}
                {seg.map((pt) => (
                  <g key={pt.i}>
                    {/* Hover target larger than the mark, with a native tooltip. */}
                    <circle cx={pt.x} cy={pt.y} r={12} fill="transparent">
                      <title>{`${t.sources[s]} · ${periodLabel(data.periods[pt.i], data.period)}: ${scoreText(data.periods[pt.i][s])}`}</title>
                    </circle>
                    <Marker shape={SERIES[s].shape} x={pt.x} y={pt.y} color={SERIES[s].color} />
                  </g>
                ))}
              </g>
            )),
          )}
        </svg>
      </div>
      <figcaption className="text-sm text-on-surface-variant">{t.chartNote}</figcaption>
    </figure>
  );
}

/** Satisfaction trend over weeks/months with unit and category breakdown (API K-115, panel K-160). */
export default async function SatisfactionTrendPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'reports')) return <Forbidden />;
  const sp = await searchParams;
  const { period, count, query } = trendQuery({ trend: one(sp.trend), n: one(sp.n), unitId: one(sp.unit) });
  const [res, units] = await Promise.all([adminGet<SatisfactionTrend>('admin/satisfaction/trend', query), loadUnits()]);
  const few = res.ok && (res.data.periods.some((p) => SOURCES.some((s) => fewRatings(p[s]))) || res.data.byUnit.some((u) => SOURCES.some((s) => fewRatings(u[s]))) || res.data.byCategory.some(fewRatings));
  const any = res.ok && SOURCES.some((s) => windowScore(res.data.periods, s).count > 0);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <Link href="/reports" className="text-base font-semibold text-primary underline">
          {t.back}
        </Link>
        <h1 className="mt-2 text-3xl font-semibold text-on-surface">{t.title}</h1>
        <p className="mt-2 max-w-3xl text-base text-on-surface-variant">{t.lead}</p>
      </div>
      <form method="get" className="flex flex-wrap items-end gap-3">
        <SelectField id="st-period" name="trend" label={t.period} defaultValue={period}>
          <option value="week">{t.periods.week}</option>
          <option value="month">{t.periods.month}</option>
        </SelectField>
        <SelectField id="st-count" name="n" label={t.count} defaultValue={String(count)}>
          {[...new Set([...COUNTS, count])].sort((a, b) => a - b).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </SelectField>
        {units.units.length > 1 ? (
          <SelectField id="st-unit" name="unit" label={tr.reports.unit} defaultValue={query.unitId ?? ''}>
            <option value="">{tr.reports.allUnits}</option>
            {units.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </SelectField>
        ) : null}
        <Button type="submit" variant="secondary">
          {tr.reports.show}
        </Button>
      </form>
      {!res.ok ? (
        <Banner tone="error" role="alert">
          {errorMessage(res.error)}
        </Banner>
      ) : (
        <>
          <p className="text-xl font-semibold text-on-surface">
            {res.data.periods.length
              ? t.range.replace('{from}', periodLabel(res.data.periods[0], res.data.period)).replace('{to}', periodLabel(res.data.periods[res.data.periods.length - 1], res.data.period))
              : t.title}
          </p>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {SOURCES.map((s) => (
              <div key={s} className="rounded-lg bg-surface-lowest p-4 shadow-sm">
                <dt className="text-sm text-on-surface-variant">{t.sources[s]}</dt>
                <dd className="text-2xl font-semibold text-on-surface tabular-nums">{scoreText(windowScore(res.data.periods, s))}</dd>
              </div>
            ))}
          </dl>
          {few ? <Banner tone="warning">{t.fewNote}</Banner> : null}
          {!any ? (
            <EmptyState>{t.none}</EmptyState>
          ) : (
            <Section id="st-trend" title={t.overTime} hint={t.overTimeHint}>
              <TrendChart data={res.data} />
              <Table
                caption={t.overTime}
                head={[t.cols.period, t.sources.complaints, t.sources.appointments, t.sources.library]}
                rows={res.data.periods.map((p) => [periodLabel(p, res.data.period), ...SOURCES.map((s) => scoreText(p[s]))])}
              />
            </Section>
          )}
          {res.data.byUnit.length ? (
            <Section id="st-units" title={t.byUnit} hint={t.windowHint}>
              <Table caption={t.byUnit} head={[t.cols.unit, t.sources.complaints, t.sources.appointments, t.sources.library]} rows={res.data.byUnit.map((u) => [u.unitName, ...SOURCES.map((s) => scoreText(u[s]))])} />
            </Section>
          ) : null}
          {res.data.byCategory.length ? (
            <Section id="st-categories" title={t.byCategory} hint={t.windowHint}>
              <Table caption={t.byCategory} head={[t.cols.category, t.cols.avg]} rows={res.data.byCategory.map((c) => [c.categoryName, scoreText(c)])} />
            </Section>
          ) : null}
          <p className="text-sm text-on-surface-variant">{t.privacy}</p>
        </>
      )}
    </div>
  );
}
