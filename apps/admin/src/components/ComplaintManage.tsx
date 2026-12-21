'use client';

import { useEffect, useState } from 'react';
import { ApiRequestError } from '@/lib/api';
import { PRIORITIES, type Complaint, type Detail, type Inbox, type StaffMember, type Unit } from '@/lib/complaints';
import { authedApi } from '@/lib/session';
import { tr } from '@/messages/tr';
import { Button } from './ui/Button';

type Props = {
  complaint: Complaint;
  /** Runs a POST on this complaint; resolves true when it succeeded. */
  act: (path: string, body: unknown) => Promise<boolean>;
  busy: boolean;
};

const select = 'min-h-12 w-full rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface';

/** Assignment, priority, moderation decision and merge — the "manage" side of a complaint. */
export function ComplaintManage({ complaint: c, act, busy }: Props) {
  const t = tr.complaints;
  const [units, setUnits] = useState<Unit[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [unitId, setUnitId] = useState(c.unitId ?? '');
  const [assigneeId, setAssigneeId] = useState(c.assigneeId ?? '');
  const [priority, setPriority] = useState(c.priority);
  const [hideMsg, setHideMsg] = useState('');
  const [mergeNo, setMergeNo] = useState('');
  const [mergeInfo, setMergeInfo] = useState('');

  useEffect(() => {
    authedApi<Unit[]>('/admin/units').then(setUnits).catch(() => undefined);
    // Only admins may list staff; for others the assignee picker simply stays hidden.
    authedApi<StaffMember[]>('/admin/staff').then(setStaff).catch(() => undefined);
  }, []);
  useEffect(() => {
    setUnitId(c.unitId ?? '');
    setAssigneeId(c.assigneeId ?? '');
    setPriority(c.priority);
  }, [c.unitId, c.assigneeId, c.priority]);

  const candidates = staff.filter((s) => s.status === 'ACTIVE' && s.unitIds.includes(unitId));
  const box = 'rounded-lg border border-outline-variant bg-surface-lowest p-5 flex flex-col gap-3';

  async function merge() {
    setMergeInfo('');
    const no = mergeNo.trim().toUpperCase();
    if (!no) return;
    try {
      const r = await authedApi<Inbox>(`/admin/complaints?q=${encodeURIComponent(no)}&pageSize=10`);
      const target = r.items.find((i) => i.trackingNo === no);
      if (!target) return setMergeInfo(t.mergeNotFound);
      if (target.id === c.id) return setMergeInfo(t.mergeSelf);
      if (!window.confirm(t.mergeConfirm(c.trackingNo, target.trackingNo))) return;
      if (await act('merge', { intoId: target.id })) setMergeNo('');
    } catch (e) {
      setMergeInfo(e instanceof ApiRequestError && e.message ? e.message : t.actionError);
    }
  }

  return (
    <section className="mt-6 grid gap-6 md:grid-cols-2">
      <div className={box}>
        <h2 className="text-lg font-semibold">{t.assignTitle}</h2>
        <label htmlFor="unit" className="text-sm font-semibold">{t.unit}</label>
        <select id="unit" className={select} value={unitId} onChange={(e) => { setUnitId(e.target.value); setAssigneeId(''); }}>
          <option value="">{t.choose}</option>
          {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        {staff.length > 0 ? (
          <>
            <label htmlFor="assignee" className="text-sm font-semibold">{t.assignee}</label>
            <select id="assignee" className={select} value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
              <option value="">{t.noAssignee}</option>
              {candidates.map((s) => <option key={s.id} value={s.id}>{s.fullName ?? s.email}</option>)}
            </select>
          </>
        ) : null}
        <Button disabled={busy || !unitId} onClick={() => void act('assign', { unitId, assigneeId: assigneeId || null })}>{t.assignSave}</Button>
      </div>

      <div className={box}>
        <h2 className="text-lg font-semibold">{t.priorityTitle}</h2>
        <label htmlFor="prio" className="sr-only">{t.priorityTitle}</label>
        <select id="prio" className={select} value={priority} onChange={(e) => setPriority(e.target.value as Complaint['priority'])}>
          {PRIORITIES.map((p) => <option key={p} value={p}>{t.priority[p]}</option>)}
        </select>
        <Button variant="secondary" disabled={busy || priority === c.priority} onClick={() => void act('priority', { priority })}>{t.prioritySave}</Button>
      </div>

      {c.moderationStatus === 'FLAGGED' ? (
        <div className={box}>
          <h2 className="text-lg font-semibold">{t.moderationTitle}</h2>
          <Button disabled={busy} onClick={() => void act('moderation', { decision: 'APPROVE' })}>{t.approve}</Button>
          <label htmlFor="hide" className="text-sm font-semibold">{t.hideReason}</label>
          <textarea id="hide" className="min-h-20 w-full rounded-sm border border-outline bg-surface-lowest p-3" maxLength={1000} value={hideMsg} onChange={(e) => setHideMsg(e.target.value)} />
          <Button variant="secondary" disabled={busy} onClick={() => { if (window.confirm(t.hideConfirm)) void act('moderation', { decision: 'HIDE', ...(hideMsg.trim() ? { message: hideMsg.trim() } : {}) }); }}>{t.hide}</Button>
        </div>
      ) : null}

      <div className={box}>
        <h2 className="text-lg font-semibold">{t.mergeTitle}</h2>
        <p className="text-sm text-on-surface-variant">{t.mergeHint}</p>
        <label htmlFor="merge" className="sr-only">{t.mergeTitle}</label>
        <input id="merge" className={select} placeholder="KST-2026-000123" value={mergeNo} onChange={(e) => setMergeNo(e.target.value)} />
        {mergeInfo ? <p role="alert" className="text-sm font-medium text-error">{mergeInfo}</p> : null}
        <Button variant="secondary" disabled={busy || !mergeNo.trim()} onClick={() => void merge()}>{t.mergeButton}</Button>
      </div>
    </section>
  );
}

export type { Detail };
