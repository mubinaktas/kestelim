'use client';

import { useState } from 'react';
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

/** Add a collection day, or edit one (`PATCH /admin/waste-schedules/{id}`, K-147) when `schedule` is given. */
function ScheduleForm({ neighborhoods, hoodId, schedule, onDone }: { neighborhoods: NeighborhoodOption[]; hoodId: string; schedule?: WasteSchedule; onDone?: () => void }) {
  const a = useAction();
  const idp = schedule ? `ws-ed-${schedule.id}` : 'ws';
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-label={schedule ? t.editSchedule : t.addSchedule}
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
        const ok = await a.run(() => (schedule ? bff(`/bff/api/admin/waste-schedules/${schedule.id}`, { method: 'PATCH', body }) : bff('/bff/api/admin/waste-schedules', { body })), { message: c.saved });
        if (ok) {
          if (!schedule) form.reset();
          onDone?.();
        }
      }}
    >
      <Status a={a} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField id={`${idp}-hood`} name="neighborhoodId" label={t.hood} defaultValue={schedule?.neighborhood.id ?? hoodId}>
          <option value="">—</option>
          {neighborhoods.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name}
            </option>
          ))}
        </SelectField>
        <SelectField id={`${idp}-type`} name="type" label={t.type} defaultValue={schedule?.type ?? 'HOUSEHOLD'}>
          {Object.entries(t.types).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </SelectField>
        <SelectField id={`${idp}-day`} name="weekday" label={t.weekday} defaultValue={String(schedule?.weekday ?? 0)}>
          {WEEKDAYS.map((w, i) => (
            <option key={w} value={i}>
              {w}
            </option>
          ))}
        </SelectField>
        <TextField id={`${idp}-time`} name="timeNote" label={t.timeNote} hint={t.timeNoteHint} maxLength={200} defaultValue={schedule?.timeNote ?? ''} />
        <TextField id={`${idp}-from`} name="activeFrom" type="date" label={t.activeFrom} defaultValue={schedule?.activeFrom ?? ''} />
        <TextField id={`${idp}-to`} name="activeTo" type="date" label={t.activeTo} defaultValue={schedule?.activeTo ?? ''} />
      </div>
      <TextField id={`${idp}-note`} name="note" label={t.note} maxLength={500} defaultValue={schedule?.note ?? ''} />
      <SourceFields idp={idp} source={schedule?.source} checkedAt={schedule?.sourceCheckedOn} />
      {schedule ? <p className="text-sm text-on-surface-variant">{t.editSourceHint}</p> : null}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {schedule ? t.saveScheduleEdit : t.saveSchedule}
        </Button>
        {schedule && onDone ? (
          <Button variant="secondary" onClick={onDone}>
            {c.cancel}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

/**
 * Add a day change, or correct one in place (`PATCH /admin/waste-exceptions/{id}`, API K-116, panel K-161) when
 * `exception` is given — one audited step instead of delete + re-add (the citizen calendar never goes blank).
 */
function ExceptionForm({ neighborhoods, hoodId, exception, onDone }: { neighborhoods: NeighborhoodOption[]; hoodId: string; exception?: WasteException; onDone?: () => void }) {
  const a = useAction();
  const idp = exception ? `wx-ed-${exception.id}` : 'wx';
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-label={exception ? t.editException : t.addException}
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
        const ok = await a.run(() => (exception ? bff(`/bff/api/admin/waste-exceptions/${exception.id}`, { method: 'PATCH', body }) : bff('/bff/api/admin/waste-exceptions', { body })), { message: c.saved });
        if (ok) {
          if (!exception) form.reset();
          onDone?.();
        }
      }}
    >
      <Status a={a} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField id={`${idp}-hood`} name="neighborhoodId" label={t.exHood} hint={t.exHoodHint} defaultValue={exception ? (exception.neighborhood?.id ?? '') : hoodId}>
          <option value="">{t.wholeDistrict}</option>
          {neighborhoods.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name}
            </option>
          ))}
        </SelectField>
        <SelectField id={`${idp}-type`} name="type" label={t.exType} hint={t.exTypeHint} defaultValue={exception?.type ?? ''}>
          <option value="">{t.allTypes}</option>
          {Object.entries(t.types).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </SelectField>
        <TextField id={`${idp}-date`} name="date" type="date" label={t.exDate} defaultValue={exception?.date ?? ''} />
        <SelectField id={`${idp}-kind`} name="kind" label={t.exKind} defaultValue={exception?.kind ?? 'CANCELLED'}>
          {Object.entries(t.kinds).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </SelectField>
        <TextField id={`${idp}-moved`} name="movedTo" type="date" label={t.movedTo} hint={t.movedToHint} defaultValue={exception?.movedTo ?? ''} />
      </div>
      <TextField id={`${idp}-reason`} name="reason" label={t.reason} hint={t.reasonHint} maxLength={300} defaultValue={exception?.reason ?? ''} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {exception ? t.saveExceptionEdit : t.saveException}
        </Button>
        {exception && onDone ? (
          <Button variant="secondary" onClick={onDone}>
            {c.cancel}
          </Button>
        ) : null}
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
  const [editing, setEditing] = useState<string | null>(null);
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
                  {editing === s.id ? null : (
                    <div className="flex flex-wrap items-start gap-2">
                      <Button variant="secondary" onClick={() => setEditing(s.id)} aria-label={`${c.edit}: ${s.neighborhood.name}, ${t.types[s.type] ?? s.type}, ${WEEKDAYS[s.weekday] ?? ''}`}>
                        {c.edit}
                      </Button>
                      <Remove label={t.deleteSchedule} question={t.deleteScheduleConfirm} path={`/bff/api/admin/waste-schedules/${s.id}`} />
                    </div>
                  )}
                </div>
                {editing === s.id ? <ScheduleForm neighborhoods={neighborhoods} hoodId={hoodId} schedule={s} onDone={() => setEditing(null)} /> : null}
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
        <p className="text-sm text-on-surface-variant">{t.exceptionEditHint}</p>
        {exceptions.length ? (
          <ul className="flex flex-col gap-3">
            {exceptions.map((x) => (
              <li key={x.id} className="flex flex-col gap-3 rounded-md bg-warning-container px-4 py-3 text-on-warning-container">
                <div className="flex flex-wrap items-start justify-between gap-3">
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
                {editing === x.id ? null : (
                  <div className="flex flex-wrap items-start gap-2">
                    <Button variant="secondary" onClick={() => setEditing(x.id)} aria-label={`${c.edit}: ${dayLabel(x.date)}, ${x.neighborhood?.name ?? t.wholeDistrict}`}>
                      {c.edit}
                    </Button>
                    <Remove label={t.deleteException} question={t.deleteExceptionConfirm} path={`/bff/api/admin/waste-exceptions/${x.id}`} />
                  </div>
                )}
                </div>
                {editing === x.id ? (
                  <div className="rounded-md bg-surface-lowest p-4 text-on-surface">
                    <ExceptionForm neighborhoods={neighborhoods} hoodId={hoodId} exception={x} onDone={() => setEditing(null)} />
                  </div>
                ) : null}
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
