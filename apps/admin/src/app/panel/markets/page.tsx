'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Card, Select } from '@/components/FormBits';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { ApiRequestError } from '@/lib/api';
import { authedApi } from '@/lib/session';
import { tr } from '@/messages/tr';

type Rule = { id: string; weekday: number; opens: string; closes: string; activeFrom: string; activeTo: string | null };
type Exc = { id: string; date: string; type: string; note: string; movedAddress: string | null; newOpens: string | null; newCloses: string | null };
type Market = { id: string; name: string; address: string; active: boolean; source: string | null; rules: Rule[]; exceptions: Exc[] };

const emptyRule = { weekday: '1', opens: '08:00', closes: '18:00', activeFrom: '', activeTo: '' };
const ruleBody = (r: typeof emptyRule) => ({ weekday: Number(r.weekday), opens: r.opens, closes: r.closes, activeFrom: r.activeFrom, ...(r.activeTo ? { activeTo: r.activeTo } : {}) });

function RuleFields({ idp, v, set }: { idp: string; v: typeof emptyRule; set: (v: typeof emptyRule) => void }) {
  const c = tr.content.markets;
  return (
    <>
      <Select id={`${idp}-wd`} label={c.weekday} value={v.weekday} onChange={(e) => set({ ...v, weekday: e.target.value })}>
        {c.weekdays.map((d, i) => <option key={d} value={i}>{d}</option>)}
      </Select>
      <TextField id={`${idp}-o`} type="time" label={c.opens} required value={v.opens} onChange={(e) => set({ ...v, opens: e.target.value })} />
      <TextField id={`${idp}-c`} type="time" label={c.closes} required value={v.closes} onChange={(e) => set({ ...v, closes: e.target.value })} />
      <TextField id={`${idp}-f`} type="date" label={c.activeFrom} required value={v.activeFrom} onChange={(e) => set({ ...v, activeFrom: e.target.value })} />
      <TextField id={`${idp}-t`} type="date" label={c.activeTo} value={v.activeTo} onChange={(e) => set({ ...v, activeTo: e.target.value })} />
    </>
  );
}

function MarketCard({ m, run, reload }: { m: Market; run: (fn: () => Promise<unknown>) => Promise<void>; reload: () => Promise<unknown> }) {
  const t = tr.content;
  const c = t.markets;
  const [rule, setRule] = useState(emptyRule);
  const [exc, setExc] = useState({ date: '', type: 'CANCELLED', note: '', movedAddress: '', newOpens: '', newCloses: '' });
  const del = (path: string) => { if (confirm(t.confirmRemove)) void run(() => authedApi(path, { method: 'DELETE' })).then(reload); };
  const addRule = (e: FormEvent) => { e.preventDefault(); void run(() => authedApi(`/admin/markets/${m.id}/rules`, { body: ruleBody(rule) })).then(reload); };
  const addExc = (e: FormEvent) => {
    e.preventDefault();
    const body = { date: exc.date, type: exc.type, note: exc.note, ...(exc.type === 'MOVED' ? { movedAddress: exc.movedAddress } : {}), ...(exc.type === 'TIME_CHANGED' ? { newOpens: exc.newOpens, newCloses: exc.newCloses } : {}) };
    void run(() => authedApi(`/admin/markets/${m.id}/exceptions`, { body })).then(reload);
  };
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold">{m.name} <span className={`text-sm ${m.active ? 'text-primary' : 'text-error'}`}>· {m.active ? c.active : c.inactive}</span></h2>
          <p className="text-on-surface-variant">{m.address}{m.source ? ` · ${m.source}` : ''}</p>
        </div>
        <Button variant="secondary" onClick={() => void run(() => authedApi(`/admin/markets/${m.id}`, { method: 'PATCH', body: { active: !m.active } })).then(reload)}>{m.active ? c.deactivate : c.activate}</Button>
      </div>

      <h3 className="font-bold text-primary">{c.rules}</h3>
      {m.rules.length === 0 ? <p>{c.noRules}</p> : (
        <ul className="flex flex-col gap-1">{m.rules.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-3">
            <span className="flex-1">{c.weekdays[r.weekday]} {r.opens}–{r.closes} · {r.activeFrom}{r.activeTo ? ` → ${r.activeTo}` : ' →'}</span>
            <Button variant="secondary" onClick={() => del(`/admin/market-rules/${r.id}`)}>{t.remove}</Button>
          </li>))}</ul>
      )}
      <form onSubmit={addRule} className="grid gap-3 md:grid-cols-6 md:items-end"><RuleFields idp={`r-${m.id}`} v={rule} set={setRule} /><Button type="submit">{c.addRule}</Button></form>

      <h3 className="font-bold text-primary">{c.exceptions}</h3>
      {m.exceptions.length === 0 ? <p>{c.noExceptions}</p> : (
        <ul className="flex flex-col gap-1">{m.exceptions.map((x) => (
          <li key={x.id} className="flex flex-wrap items-center gap-3">
            <span className="flex-1">{x.date} · <b>{c.types[x.type] ?? x.type}</b> · {x.note}{x.movedAddress ? ` · ${x.movedAddress}` : ''}{x.newOpens ? ` · ${x.newOpens}–${x.newCloses}` : ''}</span>
            <Button variant="secondary" onClick={() => del(`/admin/market-exceptions/${x.id}`)}>{t.remove}</Button>
          </li>))}</ul>
      )}
      <form onSubmit={addExc} className="grid gap-3 md:grid-cols-3 md:items-end">
        <TextField id={`x-d-${m.id}`} type="date" label={c.date} required value={exc.date} onChange={(e) => setExc({ ...exc, date: e.target.value })} />
        <Select id={`x-t-${m.id}`} label={c.type} value={exc.type} onChange={(e) => setExc({ ...exc, type: e.target.value })}>
          {Object.entries(c.types).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <TextField id={`x-n-${m.id}`} label={c.note} required value={exc.note} onChange={(e) => setExc({ ...exc, note: e.target.value })} />
        {exc.type === 'MOVED' ? <TextField id={`x-a-${m.id}`} label={c.movedAddress} required value={exc.movedAddress} onChange={(e) => setExc({ ...exc, movedAddress: e.target.value })} /> : null}
        {exc.type === 'TIME_CHANGED' ? (<>
          <TextField id={`x-o-${m.id}`} type="time" label={c.newOpens} required value={exc.newOpens} onChange={(e) => setExc({ ...exc, newOpens: e.target.value })} />
          <TextField id={`x-c-${m.id}`} type="time" label={c.newCloses} required value={exc.newCloses} onChange={(e) => setExc({ ...exc, newCloses: e.target.value })} />
        </>) : null}
        <Button type="submit">{c.addException}</Button>
      </form>
    </Card>
  );
}

export default function MarketsAdminPage() {
  const t = tr.content;
  const c = t.markets;
  const [markets, setMarkets] = useState<Market[] | null>(null);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [nm, setNm] = useState({ name: '', address: '', source: '' });
  const [rule, setRule] = useState(emptyRule);

  const load = useCallback(
    () => authedApi<Market[]>('/admin/markets').then(setMarkets).catch((e: unknown) => setMsg({ tone: 'error', text: e instanceof ApiRequestError && e.status === 403 ? t.forbidden : t.failed })),
    [t.forbidden, t.failed],
  );
  useEffect(() => void load(), [load]);

  async function run(fn: () => Promise<unknown>) {
    setMsg(null);
    try {
      await fn();
      setMsg({ tone: 'success', text: t.saved });
    } catch (e) {
      setMsg({ tone: 'error', text: `${t.failed}: ${e instanceof ApiRequestError ? e.message : ''}` });
    }
  }
  const create = (e: FormEvent) => {
    e.preventDefault();
    void run(() => authedApi('/admin/markets', { body: { ...nm, rules: [ruleBody(rule)] } })).then(() => { setNm({ name: '', address: '', source: '' }); setRule(emptyRule); return load(); });
  };

  return (
    <main className="flex flex-col gap-6 p-4 md:p-8">
      <h1 className="text-3xl font-bold">{c.title}</h1>
      <p className="text-on-surface-variant">{c.lead}</p>
      {msg ? <Banner tone={msg.tone === 'success' ? 'success' : 'error'}>{msg.text}</Banner> : null}
      {markets === null && !msg ? <p>{t.loading}</p> : null}
      {markets?.length === 0 ? <p>{c.empty}</p> : null}
      {markets?.map((m) => <MarketCard key={m.id} m={m} run={run} reload={load} />)}
      <Card title={c.newTitle}>
        <form onSubmit={create} className="flex flex-col gap-3">
          <div className="grid gap-3 md:grid-cols-3">
            <TextField id="nm-name" label={c.name} required value={nm.name} onChange={(e) => setNm({ ...nm, name: e.target.value })} />
            <TextField id="nm-addr" label={c.address} required value={nm.address} onChange={(e) => setNm({ ...nm, address: e.target.value })} />
            <TextField id="nm-src" label={c.source} hint={c.sourceHint} required value={nm.source} onChange={(e) => setNm({ ...nm, source: e.target.value })} />
          </div>
          <div className="grid gap-3 md:grid-cols-5"><RuleFields idp="nm-r" v={rule} set={setRule} /></div>
          <div><Button type="submit">{t.add}</Button></div>
        </form>
      </Card>
    </main>
  );
}
