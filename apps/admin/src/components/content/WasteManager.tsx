'use client';

import { EmptyState } from '@/components/shell/States';
import { Button } from '@/components/ui/Button';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { TextField } from '@/components/ui/TextField';
import { bff } from '@/lib/bff-client';
import { checkSource, dayLabel, isDay, WEEKDAYS } from '@/lib/content/rules';
import type { NeighborhoodOption, WasteException, WasteSchedule } from '@/lib/content/types';
import { tr } from '@/messages/tr';
import { cardClass, Disclosure, SelectField, SourceFields, Status, text, useAction } from './kit';

const t = tr.content.waste;
const c = tr.content.common;

function ScheduleForm({ neighborhoods, hoodId }: { neighborhoods: NeighborhoodOption[]; hoodId: string }) {
  const a = useAction();
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-label={t.addSchedule}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const neighborhoodId = text(d, 'neighborhoodId');
        const activeFrom = text(d, 'activeFrom');
        const activeTo = text(d, 'activeTo');
        const source = text(d, 'source');
        const sourceCheckedOn = text(d, 'sourceCheckedOn');
        if (!neighborhoodId) return a.fail(t.problems.HOOD);
        if (!isDay(activeFrom) || (activeTo && !isDay(activeTo))) return a.fail(t.problems.DATE);
        if (activeTo && activeTo < activeFrom) return a.fail(t.problems.RANGE);
        const src = checkSource(source, sourceCheckedOn);
        if (src) return a.fail(c.problems[src]);
        const body = { neighborhoodId, type: text(d, 'type'), weekday: Number(text(d, 'weekday')), timeNote: text(d, 'timeNote') || null, note: text(d, 'note') || null, activeFrom, activeTo: activeTo || null, source, sourceCheckedOn };
        if (await a.run(() => bff('/bff/api/admin/waste-schedules', { body }), { message: c.saved })) form.reset();
      }}
    >
      <Status a={a} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField id="ws-hood" name="neighborhoodId" label={t.hood} defaultValue={hoodId}>
          <option value="">—</option>
          {neighborhoods.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name}
            </option>
          ))}
        </SelectField>
        <SelectField id="ws-type" name="type" label={t.type} defaultValue="HOUSEHOLD">
          {Object.entries(t.types).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </SelectField>
        <SelectField id="ws-day" name="weekday" label={t.weekday} defaultValue="0">
          {WEEKDAYS.map((w, i) => (
            <option key={w} value={i}>
              {w}
            </option>
          ))}
        </SelectField>
        <TextField id="ws-time" name="timeNote" label={t.timeNote} hint={t.timeNoteHint} maxLength={200} />
        <TextField id="ws-from" name="activeFrom" type="date" label={t.activeFrom} />
        <TextField id="ws-to" name="activeTo" type="date" label={t.activeTo} />
      </div>
      <TextField id="ws-note" name="note" label={t.note} maxLength={500} />
      <SourceFields idp="ws" />
      <div>
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {t.saveSchedule}
        </Button>
      </div>
    </form>
  );
}

function ExceptionForm({ neighborhoods, hoodId }: { neighborhoods: NeighborhoodOption[]; hoodId: string }) {
  const a = useAction();
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-label={t.addException}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const date = text(d, 'date');
        const kind = text(d, 'kind');
        const movedTo = text(d, 'movedTo');
        const reason = text(d, 'reason');
        if (!isDay(date)) return a.fail(t.problems.DATE);
        if (kind === 'MOVED' && !isDay(movedTo)) return a.fail(t.problems.MOVED);
        if (reason.length < 3) return a.fail(t.problems.REASON);
        const body = { neighborhoodId: text(d, 'neighborhoodId') || null, type: text(d, 'type') || null, date, kind, ...(kind === 'MOVED' ? { movedTo } : {}), reason };
        if (await a.run(() => bff('/bff/api/admin/waste-exceptions', { body }), { message: c.saved })) form.reset();
      }}
    >
      <Status a={a} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField id="wx-hood" name="neighborhoodId" label={t.exHood} hint={t.exHoodHint} defaultValue={hoodId}>
          <option value="">{t.wholeDistrict}</option>
          {neighborhoods.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name}
            </option>
          ))}
        </SelectField>
        <SelectField id="wx-type" name="type" label={t.exType} hint={t.exTypeHint} defaultValue="">
          <option value="">{t.allTypes}</option>
          {Object.entries(t.types).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </SelectField>
        <TextField id="wx-date" name="date" type="date" label={t.exDate} />
        <SelectField id="wx-kind" name="kind" label={t.exKind} defaultValue="CANCELLED">
          {Object.entries(t.kinds).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </SelectField>
        <TextField id="wx-moved" name="movedTo" type="date" label={t.movedTo} />
      </div>
      <TextField id="wx-reason" name="reason" label={t.reason} hint={t.reasonHint} maxLength={300} />
      <div>
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {t.saveException}
        </Button>
      </div>
    </form>
  );
}

function Remove({ label, question, path }: { label: string; question: string; path: string }) {
  const a = useAction();
  return (
    <div className="flex flex-col gap-2">
      <Status a={a} />
      <ConfirmAction label={label} question={question} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(path, { method: 'DELETE' })))} />
    </div>
  );
}

export function WasteManager({ schedules, exceptions, neighborhoods, hoodId }: { schedules: WasteSchedule[]; exceptions: WasteException[]; neighborhoods: NeighborhoodOption[]; hoodId: string }) {
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="waste-schedules" className="flex flex-col gap-4">
        <h2 id="waste-schedules" className="text-2xl font-semibold text-on-surface">
          {t.schedulesTitle}
        </h2>
        {schedules.length ? (
          <ul className="flex flex-col gap-3">
            {schedules.map((s) => (
              <li key={s.id} className={cardClass}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-base font-semibold text-on-surface">{t.scheduleLine.replace('{hood}', s.neighborhood.name).replace('{type}', t.types[s.type] ?? s.type).replace('{day}', WEEKDAYS[s.weekday] ?? '?')}</p>
                    <p className="text-sm text-on-surface">{[s.timeNote, s.note, `${dayLabel(s.activeFrom)} → ${s.activeTo ? dayLabel(s.activeTo) : '∞'}`].filter(Boolean).join(' · ')}</p>
                    <p className="text-sm text-on-surface-variant">{c.checkedLine.replace('{source}', s.source).replace('{date}', dayLabel(s.sourceCheckedOn))}</p>
                  </div>
                  <Remove label={t.deleteSchedule} question={t.deleteScheduleConfirm} path={`/bff/api/admin/waste-schedules/${s.id}`} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState>{t.noSchedules}</EmptyState>
        )}
        <Disclosure summary={t.addSchedule}>
          <ScheduleForm neighborhoods={neighborhoods} hoodId={hoodId} />
        </Disclosure>
      </section>

      <section aria-labelledby="waste-exceptions" className="flex flex-col gap-4">
        <h2 id="waste-exceptions" className="text-2xl font-semibold text-on-surface">
          {t.exceptionsTitle}
        </h2>
        {exceptions.length ? (
          <ul className="flex flex-col gap-3">
            {exceptions.map((x) => (
              <li key={x.id} className="flex flex-wrap items-start justify-between gap-3 rounded-md bg-warning-container px-4 py-3 text-on-warning-container">
                <p className="text-base">
                  <strong>
                    {t.exceptionLine
                      .replace('{date}', dayLabel(x.date))
                      .replace('{kind}', t.kinds[x.kind] ?? x.kind)
                      .replace('{scope}', `${x.neighborhood?.name ?? t.wholeDistrict}, ${x.type ? (t.types[x.type] ?? x.type) : t.allTypes}`)}
                  </strong>
                  <br />
                  {x.reason}
                  {x.movedTo ? (
                    <>
                      <br />
                      {t.movedLine.replace('{date}', dayLabel(x.movedTo))}
                    </>
                  ) : null}
                </p>
                <Remove label={t.deleteException} question={t.deleteExceptionConfirm} path={`/bff/api/admin/waste-exceptions/${x.id}`} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState>{t.noExceptions}</EmptyState>
        )}
        <Disclosure summary={t.addException}>
          <ExceptionForm neighborhoods={neighborhoods} hoodId={hoodId} />
        </Disclosure>
      </section>
    </div>
  );
}
