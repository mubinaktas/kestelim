'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';
import { bff } from '@/lib/bff-client';
import { checkMarketException, checkMarketRule, dayLabel, WEEKDAYS } from '@/lib/content/rules';
import type { AdminMarket, MarketException, MarketRule, NeighborhoodOption } from '@/lib/content/types';
import { tr } from '@/messages/tr';
import { cardClass, Disclosure, SelectField, Status, text, useAction } from './kit';
import { MarketForm } from './MarketForm';

const t = tr.content.markets;
const c = tr.content.common;

/** Add a weekly rule, or edit one (`PATCH /admin/market-schedules/{id}`, K-147) when `rule` is given. */
function RuleForm({ marketId, rule, onDone }: { marketId: string; rule?: MarketRule; onDone?: () => void }) {
  const a = useAction();
  const idp = rule ? `rule-ed-${rule.id}` : `rule-${marketId}`;
  return (
    <form
      noValidate
      className="grid gap-4 sm:grid-cols-2"
      aria-label={rule ? t.editRule : t.addRule}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const values = { opensAt: text(d, 'opensAt'), closesAt: text(d, 'closesAt'), activeFrom: text(d, 'activeFrom'), activeTo: text(d, 'activeTo') };
        const problem = checkMarketRule(values);
        if (problem) return a.fail(c.problems[problem]);
        const body = { weekday: Number(text(d, 'weekday')), ...values, activeTo: values.activeTo || null };
        const ok = await a.run(() => (rule ? bff(`/bff/api/admin/market-schedules/${rule.id}`, { method: 'PATCH', body }) : bff(`/bff/api/admin/markets/${marketId}/schedule`, { body })), { message: c.saved });
        if (ok) {
          if (!rule) form.reset();
          onDone?.();
        }
      }}
    >
      <div className="sm:col-span-2">
        <Status a={a} />
      </div>
      <SelectField id={`${idp}-day`} name="weekday" label={t.weekday} defaultValue={String(rule?.weekday ?? 1)}>
        {WEEKDAYS.map((w, i) => (
          <option key={w} value={i}>
            {w}
          </option>
        ))}
      </SelectField>
      <span />
      <TextField id={`${idp}-open`} name="opensAt" label={t.opensAt} placeholder="08:00" defaultValue={rule?.opensAt ?? '08:00'} inputMode="numeric" maxLength={5} />
      <TextField id={`${idp}-close`} name="closesAt" label={t.closesAt} hint={t.closesHint} placeholder="18:00" defaultValue={rule?.closesAt ?? '18:00'} inputMode="numeric" maxLength={5} />
      <TextField id={`${idp}-from`} name="activeFrom" type="date" label={t.activeFrom} defaultValue={rule?.activeFrom ?? ''} />
      <TextField id={`${idp}-to`} name="activeTo" type="date" label={t.activeTo} hint={rule ? t.activeToHint : undefined} defaultValue={rule?.activeTo ?? ''} />
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {rule ? t.saveRuleEdit : t.saveRule}
        </Button>
        {rule && onDone ? (
          <Button variant="secondary" onClick={onDone}>
            {c.cancel}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

/** Add a day exception, or edit one (`PATCH /admin/market-exceptions/{id}`, K-147); the API clears fields of other types. */
function ExceptionForm({ marketId, exception, onDone }: { marketId: string; exception?: MarketException; onDone?: () => void }) {
  const a = useAction();
  const [type, setType] = useState<string>(exception?.type ?? 'CANCELLED');
  const idp = exception ? `ex-ed-${exception.id}` : `ex-${marketId}`;
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-label={exception ? t.editException : t.addException}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const x = { date: text(d, 'date'), type, note: text(d, 'note'), movedAddress: text(d, 'movedAddress'), newOpensAt: text(d, 'newOpensAt'), newClosesAt: text(d, 'newClosesAt') };
        const problem = checkMarketException(x);
        if (problem) return a.fail(c.problems[problem]);
        const body =
          type === 'MOVED' ? { date: x.date, type, note: x.note, movedAddress: x.movedAddress } : type === 'TIME_CHANGED' ? { date: x.date, type, note: x.note, newOpensAt: x.newOpensAt, newClosesAt: x.newClosesAt } : { date: x.date, type, note: x.note };
        const ok = await a.run(() => (exception ? bff(`/bff/api/admin/market-exceptions/${exception.id}`, { method: 'PATCH', body }) : bff(`/bff/api/admin/markets/${marketId}/exceptions`, { body })), { message: c.saved });
        if (ok) {
          if (!exception) form.reset();
          onDone?.();
        }
      }}
    >
      <Status a={a} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id={`${idp}-date`} name="date" type="date" label={t.exDate} defaultValue={exception?.date ?? ''} />
        <SelectField id={`${idp}-type`} label={t.exType} value={type} onChange={(e) => setType(e.target.value)}>
          {Object.entries(t.types).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </SelectField>
      </div>
      <TextArea id={`${idp}-note`} name="note" label={t.exNote} hint={t.exNoteHint} rows={2} maxLength={300} defaultValue={exception?.note ?? ''} />
      {type === 'MOVED' ? <TextField id={`${idp}-addr`} name="movedAddress" label={t.movedAddress} maxLength={300} defaultValue={exception?.movedAddress ?? ''} /> : null}
      {type === 'TIME_CHANGED' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id={`${idp}-o`} name="newOpensAt" label={t.newOpens} placeholder="08:00" inputMode="numeric" maxLength={5} defaultValue={exception?.newOpensAt ?? ''} />
          <TextField id={`${idp}-c`} name="newClosesAt" label={t.newCloses} placeholder="13:00" inputMode="numeric" maxLength={5} defaultValue={exception?.newClosesAt ?? ''} />
        </div>
      ) : null}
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

function RemoveButton({ label, question, path }: { label: string; question: string; path: string }) {
  const a = useAction();
  return (
    <div className="flex flex-col gap-2">
      <Status a={a} />
      <ConfirmAction label={label} question={question} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(path, { method: 'DELETE' })))} />
    </div>
  );
}

/** One market place with its details, weekly rules and day exceptions (K-140). */
export function MarketCard({ market, neighborhoods }: { market: AdminMarket; neighborhoods: NeighborhoodOption[] }) {
  const [editing, setEditing] = useState(false);
  /** Id of the rule or exception being edited inline (one at a time). */
  const [editingRow, setEditingRow] = useState<string | null>(null);
  const a = useAction();
  const hood = neighborhoods.find((n) => n.id === market.neighborhoodId)?.name;
  return (
    <li className={cardClass}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-on-surface">{market.name}</h2>
          <p className="text-sm text-on-surface">{[hood, market.address].filter(Boolean).join(' · ')}</p>
          <p className="text-sm text-on-surface-variant">{market.source ? c.checkedLine.replace('{source}', market.source).replace('{date}', dayLabel(market.sourceCheckedAt?.slice(0, 10))) : c.noSource}</p>
        </div>
        <StatusBadge tone={market.active ? 'success' : 'warning'}>{market.active ? t.active : t.inactive}</StatusBadge>
      </div>

      {editing ? (
        <MarketForm market={market} neighborhoods={neighborhoods} onDone={() => setEditing(false)} />
      ) : (
        <div className="flex flex-wrap items-start gap-3">
          <Button variant="secondary" onClick={() => setEditing(true)}>
            {c.edit}
          </Button>
          {market.active ? (
            <ConfirmAction label={t.hide} question={t.hideConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(`/bff/api/admin/markets/${market.id}`, { method: 'PATCH', body: { active: false } })))} />
          ) : (
            <Button variant="secondary" disabled={a.busy} onClick={() => void a.run(() => bff(`/bff/api/admin/markets/${market.id}`, { method: 'PATCH', body: { active: true } }))}>
              {t.show}
            </Button>
          )}
        </div>
      )}
      <Status a={a} />

      <section aria-label={`${market.name}: ${t.rulesTitle}`} className="flex flex-col gap-3">
        <h3 className="text-base font-semibold text-on-surface">{t.rulesTitle}</h3>
        {market.schedule.length ? (
          <ul className="flex flex-col gap-2">
            {market.schedule.map((r) =>
              editingRow === r.id ? (
                <li key={r.id} className="rounded-md border border-outline-variant p-3">
                  <RuleForm marketId={market.id} rule={r} onDone={() => setEditingRow(null)} />
                </li>
              ) : (
              <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 rounded-md bg-surface-low px-3 py-2">
                <span className="text-base text-on-surface">
                  {t.ruleLine
                    .replace('{day}', WEEKDAYS[r.weekday] ?? '?')
                    .replace('{opens}', r.opensAt)
                    .replace('{closes}', r.closesAt)
                    .replace('{from}', dayLabel(r.activeFrom))
                    .replace('{to}', r.activeTo ? t.toDate.replace('{date}', dayLabel(r.activeTo)) : t.toOpenEnded)}
                </span>
                <div className="flex flex-wrap items-start gap-2">
                  <Button variant="secondary" onClick={() => setEditingRow(r.id)} aria-label={`${c.edit}: ${WEEKDAYS[r.weekday] ?? ''} ${r.opensAt}–${r.closesAt}`}>
                    {c.edit}
                  </Button>
                  <RemoveButton label={t.deleteRule} question={t.deleteRuleConfirm} path={`/bff/api/admin/market-schedules/${r.id}`} />
                </div>
              </li>
              ),
            )}
          </ul>
        ) : (
          <p className="text-sm text-on-surface-variant">{t.noRules}</p>
        )}
        <Disclosure summary={t.addRule}>
          <RuleForm marketId={market.id} />
        </Disclosure>
      </section>

      <section aria-label={`${market.name}: ${t.exceptionsTitle}`} className="flex flex-col gap-3">
        <h3 className="text-base font-semibold text-on-surface">{t.exceptionsTitle}</h3>
        {market.exceptions.length ? (
          <ul className="flex flex-col gap-2">
            {market.exceptions.map((x) =>
              editingRow === x.id ? (
                <li key={x.id} className="rounded-md border border-outline-variant p-3">
                  <ExceptionForm marketId={market.id} exception={x} onDone={() => setEditingRow(null)} />
                </li>
              ) : (
              <li key={x.id} className="flex flex-wrap items-start justify-between gap-3 rounded-md bg-warning-container px-3 py-2 text-on-warning-container">
                <span className="text-base">
                  <strong>{t.exLine.replace('{date}', dayLabel(x.date)).replace('{type}', t.types[x.type] ?? x.type)}</strong>
                  <br />
                  {x.note}
                  {x.movedAddress ? <><br />{t.movedTo.replace('{address}', x.movedAddress)}</> : null}
                  {x.newOpensAt && x.newClosesAt ? <><br />{t.newTimes.replace('{opens}', x.newOpensAt).replace('{closes}', x.newClosesAt)}</> : null}
                </span>
                <div className="flex flex-wrap items-start gap-2">
                  <Button variant="secondary" onClick={() => setEditingRow(x.id)} aria-label={`${c.edit}: ${dayLabel(x.date)}`}>
                    {c.edit}
                  </Button>
                  <RemoveButton label={t.deleteException} question={t.deleteExceptionConfirm} path={`/bff/api/admin/market-exceptions/${x.id}`} />
                </div>
              </li>
              ),
            )}
          </ul>
        ) : (
          <p className="text-sm text-on-surface-variant">{t.noExceptions}</p>
        )}
        <Disclosure summary={t.addException}>
          <ExceptionForm marketId={market.id} />
        </Disclosure>
      </section>
    </li>
  );
}
