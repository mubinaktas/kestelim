'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { parseDocuments, parseRules, RULE_DEFAULTS, RULE_KEYS, RULE_LIMITS, rulesToForm, type RuleKey } from '@/lib/appointments/manage';
import { bff } from '@/lib/bff-client';
import type { AdminService } from '@/lib/server/appointments';
import { tr } from '@/messages/tr';

const t = tr.appointments.manage.serviceForm;
const r = tr.appointments.manage.rules;

/**
 * Create a service in a unit, or edit one (UNIT_MANAGER in own units, ADMIN, SUPER_ADMIN; K-031, K-075).
 * Booking rules: an empty field keeps the default, so only real overrides are stored.
 */
export function ServiceForm({ unitId, service }: { unitId: string; service?: AdminService }) {
  const router = useRouter();
  const [error, setError] = useState<ApiError | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [badRules, setBadRules] = useState<RuleKey[]>([]);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const idp = service ? `svc-${service.id}` : 'svc-new';
  const stored = rulesToForm(service?.bookingRules);

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-label={service ? t.editTitle : t.newTitle}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const text = (k: string) => String(d.get(k) ?? '').trim();
        setError(null);
        setDone(false);
        const name = text('name');
        if (name.length < 2 || name.length > 120) return setProblem(t.nameRequired);
        const duration = Number(text('durationMinutes'));
        if (!Number.isInteger(duration) || duration < 5 || duration > 480) return setProblem(t.durationInvalid);
        const docs = parseDocuments(text('requiredDocuments'));
        if (docs.tooMany) return setProblem(t.documentsTooMany);
        if (docs.tooLong) return setProblem(t.documentsTooLong);
        const rules = parseRules(Object.fromEntries(RULE_KEYS.map((k) => [k, text(`rule-${k}`)])));
        setBadRules(rules.invalid);
        if (rules.invalid.length) return setProblem(tr.errors.invalidBookingRules);
        setProblem(null);
        setBusy(true);
        const body: Record<string, unknown> = {
          name,
          description: text('description') || undefined,
          requiredDocuments: docs.documents,
          durationMinutes: duration,
          requiresAppointment: d.get('requiresAppointment') === 'on',
          bookingRules: rules.rules,
        };
        if (service) body.active = d.get('active') === 'on';
        const res = service
          ? await bff(`/bff/api/admin/services/${encodeURIComponent(service.id)}`, { method: 'PATCH', body })
          : await bff<{ id: string }>(`/bff/api/admin/units/${encodeURIComponent(unitId)}/services`, { body });
        setBusy(false);
        if (!res.ok) return setError(res.error);
        if (!service) {
          const id = (res.data as { id?: string } | null)?.id;
          form.reset();
          if (id) return router.push(`/appointments/manage/services/${encodeURIComponent(id)}?unit=${encodeURIComponent(unitId)}`);
        }
        setDone(true);
        router.refresh();
      }}
    >
      {problem ? (
        <Banner tone="error" role="alert">
          {problem}
        </Banner>
      ) : null}
      {error ? (
        <Banner tone="error" role="alert">
          {errorMessage(error)}
        </Banner>
      ) : null}
      {done ? <Banner tone="success">{t.saved}</Banner> : null}
      <TextField id={`${idp}-name`} name="name" label={t.name} defaultValue={service?.name} required maxLength={120} />
      <TextArea id={`${idp}-description`} name="description" label={t.description} rows={2} defaultValue={service?.description ?? ''} maxLength={2000} />
      <TextArea
        id={`${idp}-docs`}
        name="requiredDocuments"
        label={t.documents}
        hint={t.documentsHint}
        rows={4}
        defaultValue={service?.requiredDocuments.join('\n') ?? ''}
      />
      <TextField
        id={`${idp}-duration`}
        name="durationMinutes"
        type="number"
        inputMode="numeric"
        min={5}
        max={480}
        label={t.duration}
        hint={t.durationHint}
        defaultValue={service?.durationMinutes ?? ''}
        required
      />
      <div className="flex flex-col">
        <Checkbox name="requiresAppointment" label={t.requiresAppointment} defaultChecked={service?.requiresAppointment ?? true} />
        {service ? <Checkbox name="active" label={t.active} defaultChecked={service.active} /> : null}
      </div>
      <fieldset className="flex flex-col gap-3 rounded-md border border-outline-variant p-4">
        <legend className="px-1 text-base font-semibold text-on-surface">{r.title}</legend>
        <p className="text-sm text-on-surface-variant">{r.hint}</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {RULE_KEYS.map((k) => (
            <TextField
              key={k}
              id={`${idp}-rule-${k}`}
              name={`rule-${k}`}
              type="number"
              inputMode="numeric"
              min={RULE_LIMITS[k][0]}
              max={RULE_LIMITS[k][1]}
              label={r.labels[k]}
              placeholder={String(RULE_DEFAULTS[k])}
              defaultValue={stored[k] ?? ''}
              error={badRules.includes(k) ? r.invalid.replace('{min}', String(RULE_LIMITS[k][0])).replace('{max}', String(RULE_LIMITS[k][1])) : undefined}
            />
          ))}
        </div>
      </fieldset>
      <div>
        <Button type="submit" disabled={busy} aria-busy={busy}>
          {service ? t.save : t.create}
        </Button>
      </div>
    </form>
  );
}
