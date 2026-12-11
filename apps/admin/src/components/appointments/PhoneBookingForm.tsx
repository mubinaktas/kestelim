'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import { istanbulParts } from '@/lib/pharmacy/shifts';
import { tr } from '@/messages/tr';

const t = tr.appointments.phone;

/** SlotDto (packages/api-contract). */
export type Slot = { id: string; startsAt: string; endsAt: string; capacity: number; available: number; state: 'AVAILABLE' | 'FULL' | 'CLOSED' | 'PAST' };

const stateLabel = (s: Slot) => (s.state === 'AVAILABLE' ? t.left.replace('{n}', String(s.available)) : s.state === 'FULL' ? t.full : s.state === 'CLOSED' ? t.closed : t.past);

/**
 * Booking on behalf of a citizen (K-032). One Idempotency-Key per attempt: a double click or a retry after a lost
 * answer returns the same appointment instead of a second one (K-031).
 */
export function PhoneBookingForm({ slots, listHref }: { slots: Slot[]; listHref: string }) {
  const router = useRouter();
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [slotId, setSlotId] = useState('');
  const [error, setError] = useState<ApiError | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState<string | null>(null);

  if (code) {
    return (
      <div className="flex flex-col gap-4" aria-live="polite">
        <Banner tone="success">{t.done.replace('{code}', code)}</Banner>
        <p className="font-mono text-3xl tracking-[0.3em] text-on-surface">{code}</p>
        <div className="flex flex-wrap gap-3">
          <Button
            onClick={() => {
              setCode(null);
              setSlotId('');
              setKey(crypto.randomUUID());
              router.refresh();
            }}
          >
            {t.another}
          </Button>
          <Link href={listHref} className="inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-5 font-semibold text-primary">
            {t.back}
          </Link>
        </div>
      </div>
    );
  }

  if (!slots.length) return <p className="rounded-md bg-surface-low px-4 py-6 text-center text-on-surface-variant">{t.noSlots}</p>;

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        setError(null);
        if (!slotId) return setProblem(t.pickSlot);
        setProblem(null);
        setBusy(true);
        const res = await bff<{ code: string }>('/bff/api/admin/appointments', {
          headers: { 'idempotency-key': key },
          body: {
            slotId,
            phone: String(d.get('phone') ?? '').trim(),
            fullName: String(d.get('fullName') ?? '').trim() || undefined,
            note: String(d.get('note') ?? '').trim() || undefined,
          },
        });
        setBusy(false);
        if (!res.ok) {
          setError(res.error);
          // A different slot is a different booking: a new key, so the old one is not "reused" (IDEMPOTENCY_KEY_REUSED).
          if (res.error.code === 'SLOT_FULL' || res.error.code === 'SLOT_NOT_AVAILABLE') {
            setSlotId('');
            setKey(crypto.randomUUID());
            router.refresh();
          }
          return;
        }
        setCode(res.data.code);
      }}
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-semibold text-on-surface">{t.slots}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {slots.map((s) => {
            const disabled = s.state !== 'AVAILABLE';
            return (
              <label
                key={s.id}
                className={`flex min-h-12 flex-col justify-center rounded-sm border px-3 py-2 text-sm ${
                  slotId === s.id ? 'border-primary bg-primary-container text-on-primary-container' : 'border-outline text-on-surface'
                } ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
              >
                <input type="radio" name="slot" value={s.id} disabled={disabled} checked={slotId === s.id} onChange={() => setSlotId(s.id)} className="sr-only" />
                <span className="text-base font-semibold">{istanbulParts(s.startsAt).time}</span>
                <span>{stateLabel(s)}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      {problem ? <Banner tone="warning">{problem}</Banner> : null}
      {error ? (
        <Banner tone="error" role="alert">
          {errorMessage(error)}
        </Banner>
      ) : null}
      <TextField id="phone" name="phone" type="tel" label={t.citizenPhone} hint={t.phoneHint} autoComplete="off" required />
      <TextField id="fullName" name="fullName" label={t.citizenName} hint={t.nameHint} autoComplete="off" maxLength={120} />
      <TextField id="note" name="note" label={t.note} maxLength={300} />
      <div>
        <Button type="submit" disabled={busy} aria-busy={busy}>
          {busy ? t.submitting : t.submit}
        </Button>
      </div>
    </form>
  );
}
