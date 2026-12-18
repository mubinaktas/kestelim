'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import type { UnitOption } from '@/lib/server/units';
import { needsUnits, staffPatch, type StaffRow } from '@/lib/staff/rules';
import { tr } from '@/messages/tr';
import { TemporaryPassword } from './TemporaryPassword';

const f = tr.staff.form;

type Props =
  | { mode: 'new'; roles: string[]; units: UnitOption[] }
  | { mode: 'edit'; roles: string[]; units: UnitOption[]; staff: StaffRow; editable: boolean; reason?: string };

export function StaffForm(props: Props) {
  const router = useRouter();
  const initial = props.mode === 'edit' ? props.staff : null;
  const editable = props.mode === 'new' || props.editable;
  const [role, setRole] = useState(initial?.role ?? props.roles[0] ?? 'STAFF');
  const [unitIds, setUnitIds] = useState<string[]>(initial?.unitIds ?? []);
  const [error, setError] = useState<ApiError | null>(null);
  const [unitError, setUnitError] = useState<string | undefined>();
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ id: string; password: string } | null>(null);

  // The current role may be outside what this admin can give (read-only view): still show it.
  const roleOptions = initial && !props.roles.includes(initial.role) ? [initial.role, ...props.roles] : props.roles;
  const unitScoped = needsUnits(role);

  if (created) {
    return (
      <div className="flex flex-col gap-4">
        <TemporaryPassword password={created.password} />
        <Link href={`/staff/${created.id}`} className="font-semibold text-primary underline underline-offset-4">
          {tr.staff.created.open}
        </Link>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-5 rounded-lg border border-outline-variant bg-surface-lowest p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const fullName = String(data.get('fullName') ?? '').trim();
        const status = String(data.get('status') ?? initial?.status ?? 'ACTIVE');
        const units = unitScoped ? unitIds : [];
        setError(null);
        setNotice(null);
        if (unitScoped && units.length === 0) return setUnitError(f.unitsRequired);
        setUnitError(undefined);

        setBusy(true);
        if (props.mode === 'new') {
          const res = await bff<StaffRow & { temporaryPassword: string }>('/bff/api/admin/staff', {
            body: { email: String(data.get('email') ?? '').trim(), fullName, role, unitIds: units },
          });
          setBusy(false);
          if (!res.ok) return setError(res.error);
          setCreated({ id: res.data.id, password: res.data.temporaryPassword });
          return;
        }
        const patch = staffPatch(props.staff, { fullName, role, status, unitIds: units });
        if (!Object.keys(patch).length) {
          setBusy(false);
          return setNotice(f.noChanges);
        }
        const res = await bff<StaffRow>(`/bff/api/admin/staff/${props.staff.id}`, { method: 'PATCH', body: patch });
        setBusy(false);
        if (!res.ok) return setError(res.error);
        setNotice(f.saved);
        router.refresh();
      }}
    >
      {props.mode === 'edit' && props.reason ? <Banner tone="info">{props.reason}</Banner> : null}
      {error ? (
        <Banner tone="error" role="alert">
          {errorMessage(error)}
        </Banner>
      ) : null}
      {notice ? <Banner tone="success">{notice}</Banner> : null}

      <fieldset disabled={!editable || busy} className="flex flex-col gap-5">
        {props.mode === 'new' ? (
          <TextField id="email" name="email" type="email" label={f.email} autoComplete="off" placeholder={tr.login.emailPlaceholder} required />
        ) : null}
        <TextField id="fullName" name="fullName" label={f.fullName} defaultValue={initial?.fullName ?? ''} required maxLength={120} />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="role" className="text-sm font-semibold text-on-surface">
            {f.role}
          </label>
          <select
            id="role"
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            aria-describedby="role-hint"
            className="min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface"
          >
            {roleOptions.map((r) => (
              <option key={r} value={r} disabled={!props.roles.includes(r)}>
                {tr.roles[r] ?? r}
              </option>
            ))}
          </select>
          <p id="role-hint" className="text-sm text-on-surface-variant">
            {f.roleHint}
          </p>
        </div>

        <fieldset className="flex flex-col gap-2" aria-describedby={unitError ? 'units-hint units-error' : 'units-hint'}>
          <legend className="text-sm font-semibold text-on-surface">{f.units}</legend>
          <p id="units-hint" className="text-sm text-on-surface-variant">
            {unitScoped ? f.unitsHint : f.unitsNotNeeded}
          </p>
          {unitScoped ? (
            props.units.length ? (
              <ul className="grid gap-1 sm:grid-cols-2">
                {props.units.map((u) => (
                  <li key={u.id}>
                    <label className="flex min-h-12 items-center gap-3 text-base text-on-surface">
                      <input
                        type="checkbox"
                        className="size-5 accent-primary"
                        checked={unitIds.includes(u.id)}
                        onChange={(e) => setUnitIds((ids) => (e.target.checked ? [...ids, u.id] : ids.filter((x) => x !== u.id)))}
                      />
                      {u.name}
                    </label>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-on-surface-variant">{f.noUnitsDefined}</p>
            )
          ) : null}
          {unitError ? (
            <p id="units-error" className="text-sm font-medium text-error">
              {unitError}
            </p>
          ) : null}
        </fieldset>

        {props.mode === 'edit' ? (
          <fieldset className="flex flex-col gap-1">
            <legend className="text-sm font-semibold text-on-surface">{f.status}</legend>
            {(['ACTIVE', 'SUSPENDED'] as const).map((st) => (
              <label key={st} className="flex min-h-12 items-center gap-3 text-base text-on-surface">
                <input type="radio" name="status" value={st} defaultChecked={initial?.status === st} className="size-5 accent-primary" />
                {st === 'ACTIVE' ? f.statusActive : f.statusSuspended}
              </label>
            ))}
          </fieldset>
        ) : null}

        <div>
          <Button type="submit" aria-busy={busy}>
            {busy ? f.saving : props.mode === 'new' ? f.create : f.save}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
