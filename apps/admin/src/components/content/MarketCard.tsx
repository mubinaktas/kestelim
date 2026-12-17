'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';
import { bff } from '@/lib/bff-client';
import { checkMarketException, checkMarketRule, dayLabel, WEEKDAYS } from '@/lib/content/rules';
import type { AdminMarket, NeighborhoodOption } from '@/lib/content/types';
import { tr } from '@/messages/tr';
import { cardClass, Disclosure, SelectField, Status, text, useAction } from './kit';
import { MarketForm } from './MarketForm';

const t = tr.content.markets;
const c = tr.content.common;

function RuleForm({ marketId }: { marketId: string }) {
  const a = useAction();
  return (
    <form
      noValidate
      className="grid gap-4 sm:grid-cols-2"
      aria-label={t.addRule}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const rule = { opensAt: text(d, 'opensAt'), closesAt: text(d, 'closesAt'), activeFrom: text(d, 'activeFrom'), activeTo: text(d, 'activeTo') };
        const problem = checkMarketRule(rule);
        if (problem) return a.fail(c.problems[problem]);
        const ok = await a.run(() => bff(`/bff/api/admin/markets/${marketId}/schedule`, { body: { weekday: Number(text(d, 'weekday')), ...rule, activeTo: rule.activeTo || null } }), { message: c.saved });
        if (ok) form.reset();
      }}
    >
      <div className="sm:col-span-2">
        <Status a={a} />
      </div>
      <SelectField id={`rule-${marketId}-day`} name="weekday" label={t.weekday} defaultValue="1">
        {WEEKDAYS.map((w, i) => (
          <option key={w} value={i}>
            {w}
          </option>
        ))}
      </SelectField>
      <span />
      <TextField id={`rule-${marketId}-open`} name="opensAt" label={t.opensAt} placeholder="08:00" defaultValue="08:00" inputMode="numeric" maxLength={5} />
      <TextField id={`rule-${marketId}-close`} name="closesAt" label={t.closesAt} hint={t.closesHint} placeholder="18:00" defaultValue="18:00" inputMode="numeric" maxLength={5} />
      <TextField id={`rule-${marketId}-from`} name="activeFrom" type="date" label={t.activeFrom} />
      <TextField id={`rule-${marketId}-to`} name="activeTo" type="date" label={t.activeTo} />
      <div className="sm:col-span-2">
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {t.saveRule}
        </Button>
      </div>
    </form>
  );
}

function ExceptionForm({ marketId }: { marketId: string }) {
  const a = useAction();
  const [type, setType] = useState('CANCELLED');
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-label={t.addException}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const x = { date: text(d, 'date'), type, note: text(d, 'note'), movedAddress: text(d, 'movedAddress'), newOpensAt: text(d, 'newOpensAt'), newClosesAt: text(d, 'newClosesAt') };
        const problem = checkMarketException(x);
        if (problem) return a.fail(c.problems[problem]);
        const body =
          type === 'MOVED' ? { date: x.date, type, note: x.note, movedAddress: x.movedAddress } : type === 'TIME_CHANGED' ? { date: x.date, type, note: x.note, newOpensAt: x.newOpensAt, newClosesAt: x.newClosesAt } : { date: x.date, type, note: x.note };
        const ok = await a.run(() => bff(`/bff/api/admin/markets/${marketId}/exceptions`, { body }), { message: c.saved });
        if (ok) form.reset();
      }}
    >
      <Status a={a} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id={`ex-${marketId}-date`} name="date" type="date" label={t.exDate} />
        <SelectField id={`ex-${marketId}-type`} label={t.exType} value={type} onChange={(e) => setType(e.target.value)}>
          {Object.entries(t.types).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </SelectField>
      </div>
      <TextArea id={`ex-${marketId}-note`} name="note" label={t.exNote} hint={t.exNoteHint} rows={2} maxLength={300} />
      {type === 'MOVED' ? <TextField id={`ex-${marketId}-addr`} name="movedAddress" label={t.movedAddress} maxLength={300} /> : null}
      {type === 'TIME_CHANGED' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id={`ex-${marketId}-o`} name="newOpensAt" label={t.newOpens} placeholder="08:00" inputMode="numeric" maxLength={5} />
          <TextField id={`ex-${marketId}-c`} name="newClosesAt" label={t.newCloses} placeholder="13:00" inputMode="numeric" maxLength={5} />
        </div>
      ) : null}
      <div>
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {t.saveException}
        </Button>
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
  const a = useAction();
  const hood = neighborhoods.find((n) => n.id === market.neighborhoodId)?.name;
  return (
    <li className={cardClass}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-on-surface">{market.name}</h3>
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
        <h4 className="text-base font-semibold text-on-surface">{t.rulesTitle}</h4>
        {market.schedule.length ? (
          <ul className="flex flex-col gap-2">
            {market.schedule.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 rounded-md bg-surface-low px-3 py-2">
                <span className="text-base text-on-surface">
                  {t.ruleLine
                    .replace('{day}', WEEKDAYS[r.weekday] ?? '?')
                    .replace('{opens}', r.opensAt)
                    .replace('{closes}', r.closesAt)
                    .replace('{from}', dayLabel(r.activeFrom))
                    .replace('{to}', r.activeTo ? t.toDate.replace('{date}', dayLabel(r.activeTo)) : t.toOpenEnded)}
                </span>
                <RemoveButton label={t.deleteRule} question={t.deleteRuleConfirm} path={`/bff/api/admin/market-schedules/${r.id}`} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-on-surface-variant">{t.noRules}</p>
        )}
        <Disclosure summary={t.addRule}>
          <RuleForm marketId={market.id} />
        </Disclosure>
      </section>

      <section aria-label={`${market.name}: ${t.exceptionsTitle}`} className="flex flex-col gap-3">
        <h4 className="text-base font-semibold text-on-surface">{t.exceptionsTitle}</h4>
        {market.exceptions.length ? (
          <ul className="flex flex-col gap-2">
            {market.exceptions.map((x) => (
              <li key={x.id} className="flex flex-wrap items-start justify-between gap-3 rounded-md bg-warning-container px-3 py-2 text-on-warning-container">
                <span className="text-base">
                  <strong>{t.exLine.replace('{date}', dayLabel(x.date)).replace('{type}', t.types[x.type] ?? x.type)}</strong>
                  <br />
                  {x.note}
                  {x.movedAddress ? <><br />{t.movedTo.replace('{address}', x.movedAddress)}</> : null}
                  {x.newOpensAt && x.newClosesAt ? <><br />{t.newTimes.replace('{opens}', x.newOpensAt).replace('{closes}', x.newClosesAt)}</> : null}
                </span>
                <RemoveButton label={t.deleteException} question={t.deleteExceptionConfirm} path={`/bff/api/admin/market-exceptions/${x.id}`} />
              </li>
            ))}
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
