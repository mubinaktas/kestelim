'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Card, Select } from '@/components/FormBits';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { ApiRequestError } from '@/lib/api';
import { fmtDate } from '@/lib/complaints';
import { authedApi } from '@/lib/session';
import { tr } from '@/messages/tr';

type Pharmacy = { id: string; name: string; address: string; phones: string[]; active: boolean; sourceManaged: boolean };
type Shift = { id: string; pharmacy: { id: string; name: string }; startsAt: string; endsAt: string; source: 'SCRAPER' | 'MANUAL' };

const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
/** Turkey has no daylight saving time: Istanbul is always UTC+03:00. */
const istanbul = (local: string) => new Date(`${local}:00+03:00`).toISOString();

export default function PharmaciesPage() {
  const t = tr.content;
  const c = t.pharmacies;
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [date, setDate] = useState(today());
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [form, setForm] = useState({ pharmacyId: '', startsAt: '', endsAt: '' });
  const [ph, setPh] = useState({ name: '', address: '', phones: '' });

  const fail = (e: unknown) => {
    const forbidden = e instanceof ApiRequestError && e.status === 403;
    setMsg({ tone: 'error', text: forbidden ? t.forbidden : `${t.failed}: ${e instanceof ApiRequestError && e.message ? e.message : ''}` });
  };
  const loadPharmacies = useCallback(() => authedApi<Pharmacy[]>('/admin/pharmacies').then(setPharmacies).catch(fail), []); // eslint-disable-line react-hooks/exhaustive-deps
  const loadShifts = useCallback(() => authedApi<Shift[]>(`/admin/pharmacy-shifts?date=${date}`).then(setShifts).catch(fail), [date]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => void loadPharmacies(), [loadPharmacies]);
  useEffect(() => void loadShifts(), [loadShifts]);

  async function run(fn: () => Promise<unknown>, after: () => Promise<unknown>) {
    setMsg(null);
    try {
      await fn();
      await after();
      setMsg({ tone: 'success', text: t.saved });
    } catch (e) {
      fail(e);
    }
  }
  const addShift = (e: FormEvent) => {
    e.preventDefault();
    void run(
      () => authedApi('/admin/pharmacy-shifts', { body: { pharmacyId: form.pharmacyId, startsAt: istanbul(form.startsAt), endsAt: istanbul(form.endsAt) } }),
      loadShifts,
    );
  };
  const addPharmacy = (e: FormEvent) => {
    e.preventDefault();
    const phones = ph.phones.split(',').map((x) => x.trim()).filter(Boolean);
    void run(() => authedApi('/admin/pharmacies', { body: { name: ph.name, address: ph.address, phones } }), async () => {
      setPh({ name: '', address: '', phones: '' });
      await loadPharmacies();
    });
  };

  return (
    <main className="flex flex-col gap-6 p-4 md:p-8">
      <h1 className="text-3xl font-bold">{c.title}</h1>
      <p className="text-on-surface-variant">{c.lead}</p>
      {msg ? <Banner tone={msg.tone === 'success' ? 'success' : 'error'}>{msg.text}</Banner> : null}

      <Card title={c.shiftsTitle}>
        <div className="max-w-xs"><TextField id="shift-date" type="date" label={c.date} value={date} onChange={(e) => setDate(e.target.value)} /></div>
        {shifts.length === 0 ? <p>{c.noShifts}</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[34rem] text-left text-sm">
            <thead><tr className="border-b border-outline-variant"><th className="p-2">{c.pharmacy}</th><th className="p-2">{c.starts}</th><th className="p-2">{c.ends}</th><th className="p-2">{c.source}</th><th className="p-2" /></tr></thead>
            <tbody>{shifts.map((s) => (
              <tr key={s.id} className="border-b border-outline-variant last:border-0">
                <td className="p-2 font-semibold">{s.pharmacy.name}</td><td className="p-2">{fmtDate(s.startsAt)}</td><td className="p-2">{fmtDate(s.endsAt)}</td>
                <td className="p-2">{s.source === 'MANUAL' ? c.manual : c.scraper}</td>
                <td className="p-2">{s.source === 'MANUAL' ? <Button variant="secondary" onClick={() => { if (confirm(t.confirmRemove)) void run(() => authedApi(`/admin/pharmacy-shifts/${s.id}`, { method: 'DELETE' }), loadShifts); }}>{t.remove}</Button> : null}</td>
              </tr>))}</tbody>
          </table></div>
        )}
        <form onSubmit={addShift} className="grid gap-3 md:grid-cols-4 md:items-end">
          <Select id="shift-ph" label={c.pharmacy} value={form.pharmacyId} required onChange={(e) => setForm({ ...form, pharmacyId: e.target.value })}>
            <option value="" />
            {pharmacies.filter((p) => p.active).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
          <TextField id="shift-start" type="datetime-local" label={c.starts} required value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
          <TextField id="shift-end" type="datetime-local" label={c.ends} required value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} />
          <Button type="submit">{c.addShift}</Button>
        </form>
      </Card>

      <Card title={c.listTitle}>
        <ul className="flex flex-col gap-2">
          {pharmacies.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 border-b border-outline-variant pb-2 last:border-0">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{p.name} {p.sourceManaged ? <span className="text-sm font-normal text-on-surface-variant">({c.sourceManaged})</span> : null}{!p.active ? <span className="text-sm text-error"> · {c.hidden}</span> : null}</p>
                <p className="text-sm text-on-surface-variant">{p.address} · {p.phones.join(', ')}</p>
              </div>
              <Button variant="secondary" onClick={() => void run(() => authedApi(`/admin/pharmacies/${p.id}`, { method: 'PATCH', body: { active: !p.active } }), loadPharmacies)}>{p.active ? c.hide : c.show}</Button>
            </li>
          ))}
        </ul>
        <form onSubmit={addPharmacy} className="grid gap-3 md:grid-cols-4 md:items-end">
          <TextField id="ph-name" label={c.name} required value={ph.name} onChange={(e) => setPh({ ...ph, name: e.target.value })} />
          <TextField id="ph-addr" label={c.address} required value={ph.address} onChange={(e) => setPh({ ...ph, address: e.target.value })} />
          <TextField id="ph-tel" label={c.phones} hint={c.phonesHint} required value={ph.phones} onChange={(e) => setPh({ ...ph, phones: e.target.value })} />
          <Button type="submit">{c.addPharmacy}</Button>
        </form>
      </Card>
    </main>
  );
}
