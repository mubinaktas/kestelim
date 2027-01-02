'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import { endDay, missingDays, readPastedList, type PastedDuty, type PastedList } from '@/lib/pharmacy/paste-list';
import { istanbulToIso, todayIstanbul } from '@/lib/pharmacy/shifts';
import { tr } from '@/messages/tr';
import type { AdminPharmacy } from './types';

const t = tr.pharmacy.paste;
const field = 'min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface';
const shown = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
type Row = PastedDuty & { state?: 'saved' | 'failed'; message?: string };

/** A whole month's duties at once (K-303): paste, look over, save. Each duty is saved like one entered by hand. */
export function PasteListForm({ pharmacies }: { pharmacies: AdminPharmacy[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [unread, setUnread] = useState<PastedList['unread']>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (i: number, change: Partial<Row>) => setRows((all) => all && all.map((r, n) => (n === i ? { ...r, ...change } : r)));
  const open = rows?.filter((r) => r.state !== 'saved') ?? [];
  const ready = open.filter((r) => r.pharmacyId && r.startTime && r.endTime);
  const gaps = missingDays(rows ?? []);

  async function save() {
    if (!rows) return;
    setBusy(true);
    // One after the other: the list stays readable where it stopped, and nothing is saved twice.
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i]!;
      if (r.state === 'saved' || !r.pharmacyId || !r.startTime || !r.endTime) continue;
      const res = await bff('/bff/api/admin/pharmacy-shifts', {
        body: { pharmacyId: r.pharmacyId, startsAt: istanbulToIso(r.date, r.startTime), endsAt: istanbulToIso(endDay(r), r.endTime) },
      });
      // The same duty entered before is no fault: it is there.
      if (res.ok || res.error.code === 'SHIFT_CONFLICT') set(i, { state: 'saved', message: res.ok ? t.saved : t.already });
      else set(i, { state: 'failed', message: errorMessage(res.error) });
    }
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          const read = readPastedList(String(d.get('list') ?? ''), pharmacies, todayIstanbul(), String(d.get('from') ?? ''), String(d.get('to') ?? ''));
          setProblem(read.duties.length ? null : t.nothing);
          setRows(read.duties.length ? read.duties : null);
          setUnread(read.unread);
        }}
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="paste-list" className="text-sm font-semibold text-on-surface">
            {t.list}
          </label>
          <textarea id="paste-list" name="list" rows={7} required maxLength={40000} aria-describedby="paste-hint" placeholder={t.example} className={`${field} py-2`} />
          <p id="paste-hint" className="text-sm text-on-surface-variant">
            {t.hint}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="paste-from" name="from" type="time" label={t.from} hint={t.timesHint} required />
          <TextField id="paste-to" name="to" type="time" label={t.to} required />
        </div>
        <div>
          <Button type="submit" variant="secondary" disabled={busy}>
            {t.read}
          </Button>
        </div>
      </form>

      {problem ? (
        <Banner tone="error" role="alert">
          {problem}
        </Banner>
      ) : null}
      {unread.length ? (
        <Banner tone="warning">
          {t.unread} {unread.map((u) => `${u.line}. ${u.text}`).join(' · ')}
        </Banner>
      ) : null}
      {rows ? (
        <section aria-label={t.preview} className="flex flex-col gap-3">
          <p className="text-base text-on-surface" role="status">
            {t.count.replace('{ready}', String(ready.length)).replace('{saved}', String(rows.length - open.length)).replace('{open}', String(open.length - ready.length))}
          </p>
          {gaps.length ? <Banner tone="warning">{t.gaps.replace('{days}', gaps.map(shown).join(', '))}</Banner> : null}
          <ul className="flex flex-col gap-2">
            {rows.map((r, i) => (
              <li key={`${r.line}-${i}`} className="grid items-center gap-3 rounded-lg border border-outline-variant bg-surface-lowest p-3 md:grid-cols-[6.5rem_minmax(0,1fr)_9rem_9rem]">
                <span className="text-base font-semibold text-on-surface">{shown(r.date)}</span>
                {r.state === 'saved' ? (
                  <span className="text-base text-on-surface md:col-span-3">
                    {pharmacies.find((p) => p.id === r.pharmacyId)?.name} · {r.startTime}–{r.endTime} · <strong>{r.message}</strong>
                  </span>
                ) : (
                  <>
                    <div className="flex min-w-0 flex-col gap-1">
                      <select aria-label={`${shown(r.date)} ${tr.pharmacy.shiftPharmacy}`} value={r.pharmacyId} disabled={busy} onChange={(e) => set(i, { pharmacyId: e.target.value })} className={`${field} w-full min-w-0`}>
                        <option value="">{t.pick}</option>
                        {pharmacies.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      {r.pharmacyId ? null : <span className="text-sm text-on-surface-variant">{r.text}</span>}
                      {r.state === 'failed' ? <span className="text-sm font-semibold text-error">{r.message}</span> : null}
                    </div>
                    <input type="time" aria-label={`${shown(r.date)} ${t.from}`} value={r.startTime} disabled={busy} onChange={(e) => set(i, { startTime: e.target.value })} className={field} />
                    <input type="time" aria-label={`${shown(r.date)} ${t.to}`} value={r.endTime} disabled={busy} onChange={(e) => set(i, { endTime: e.target.value })} className={field} />
                  </>
                )}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            {ready.length ? (
              <Button onClick={save} disabled={busy} aria-busy={busy}>
                {busy ? t.saving : t.save.replace('{n}', String(ready.length))}
              </Button>
            ) : null}
            <Button variant="secondary" disabled={busy} onClick={() => setRows(null)}>
              {t.close}
            </Button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
