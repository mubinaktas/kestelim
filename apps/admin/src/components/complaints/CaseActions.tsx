'use client';

import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff, bffUpload } from '@/lib/bff-client';
import { needsMessage, nextStatuses, normalizeTrackingNo, PRIORITIES, type Inbox, type StaffComplaint } from '@/lib/complaints/inbox';
import { MAX_PHOTOS, photoProblem } from '@/lib/complaints/tools';
import { tr } from '@/messages/tr';

const t = tr.complaints.actions;
const tc = tr.complaints;
const selectClass = 'min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface';
const areaClass = 'rounded-sm border border-outline bg-surface-lowest px-4 py-3 text-base text-on-surface';
const lbl = 'text-sm font-semibold text-on-surface';

type Option = { id: string; name: string };
type Template = { id: string; title: string; body: string };

/** One action block: its own result line, so a success or error sits next to what caused it. */
function useAction(complaintId: string) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [ok, setOk] = useState(false);
  const run = async (path: string, body: unknown): Promise<boolean> => {
    setBusy(true);
    setError(null);
    setOk(false);
    const res = await bff(`/bff/api/admin/complaints/${encodeURIComponent(complaintId)}${path}`, { body });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      if (res.error.code === 'COMPLAINT_STATE_INVALID') router.refresh();
      return false;
    }
    setOk(true);
    router.refresh();
    return true;
  };
  const feedback = (
    <>
      {error ? (
        <Banner tone="error" role="alert">
          {errorMessage(error)}
        </Banner>
      ) : null}
      {ok ? <Banner tone="success">{t.done}</Banner> : null}
    </>
  );
  return { busy, run, feedback, setError: (e: ApiError | null) => setError(e) };
}

function Block({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 rounded-md border border-outline-variant p-4">
      <h3 id={id} className="text-base font-semibold text-on-surface">
        {title}
      </h3>
      {children}
    </section>
  );
}

function TemplatePicker({ templates, onPick, id }: { templates: Template[]; onPick: (body: string) => void; id: string }) {
  if (!templates.length) return null;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={lbl}>
        {t.template}
      </label>
      <select
        id={id}
        className={selectClass}
        value=""
        onChange={(e) => {
          const tpl = templates.find((x) => x.id === e.target.value);
          if (tpl) onPick(tpl.body);
        }}
      >
        <option value="">{t.templateNone}</option>
        {templates.map((x) => (
          <option key={x.id} value={x.id}>
            {x.title}
          </option>
        ))}
      </select>
    </div>
  );
}

function StatusBlock({ c, templates }: { c: StaffComplaint; templates: Template[] }) {
  const options = nextStatuses(c.status);
  const [to, setTo] = useState<string>(options[0] ?? '');
  const [message, setMessage] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const a = useAction(c.id);
  if (!options.length) return <Block id="act-status" title={t.status}><p className="text-on-surface-variant">{t.statusNone}</p></Block>;
  const required = needsMessage(to as StaffComplaint['status']);
  return (
    <Block id="act-status" title={t.status}>
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const text = message.trim();
          if (required && !text) return setProblem(t.messageRequired);
          setProblem(null);
          if (await a.run('/status', { to, message: text || undefined })) setMessage('');
        }}
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="st-to" className={lbl}>
            {t.statusTo}
          </label>
          <select id="st-to" value={to} onChange={(e) => setTo(e.target.value)} className={selectClass}>
            {options.map((s) => (
              <option key={s} value={s}>
                {tc.status[s]}
              </option>
            ))}
          </select>
        </div>
        <TemplatePicker id="st-tpl" templates={templates} onPick={setMessage} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="st-msg" className={lbl}>
            {t.message}
          </label>
          <textarea id="st-msg" rows={3} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} aria-describedby="st-msg-hint" className={areaClass} />
          <p id="st-msg-hint" className="text-sm text-on-surface-variant">
            {required ? t.messageRequired : t.messageOptional}
          </p>
        </div>
        {problem ? (
          <Banner tone="error" role="alert">
            {problem}
          </Banner>
        ) : null}
        {a.feedback}
        <div>
          <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
            {t.saveStatus}
          </Button>
        </div>
      </form>
    </Block>
  );
}

function TextBlock({ c, kind, templates }: { c: StaffComplaint; kind: 'reply' | 'note'; templates: Template[] }) {
  const [text, setText] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const a = useAction(c.id);
  const id = `act-${kind}`;
  return (
    <Block id={id} title={kind === 'reply' ? t.reply : t.note}>
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (text.trim().length < 2) return setProblem(t.textTooShort);
          setProblem(null);
          if (await a.run(kind === 'reply' ? '/replies' : '/notes', { text: text.trim() })) setText('');
        }}
      >
        {kind === 'reply' ? <TemplatePicker id={`${id}-tpl`} templates={templates} onPick={setText} /> : null}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-text`} className={lbl}>
            {kind === 'reply' ? t.reply : t.note}
          </label>
          <textarea id={`${id}-text`} rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} aria-describedby={`${id}-hint`} className={areaClass} />
          <p id={`${id}-hint`} className="text-sm text-on-surface-variant">
            {kind === 'reply' ? t.replyHint : t.noteHint}
          </p>
        </div>
        {problem ? (
          <Banner tone="error" role="alert">
            {problem}
          </Banner>
        ) : null}
        {a.feedback}
        <div>
          <Button type="submit" variant={kind === 'note' ? 'secondary' : 'primary'} disabled={a.busy} aria-busy={a.busy}>
            {kind === 'reply' ? t.sendReply : t.addNote}
          </Button>
        </div>
      </form>
    </Block>
  );
}

function AssignBlock({ c, meId, manager, units, staff }: { c: StaffComplaint; meId: string; manager: boolean; units: Option[]; staff: Option[] }) {
  const [unitId, setUnitId] = useState(c.unitId ?? '');
  const [assignee, setAssignee] = useState(c.assigneeId ?? '');
  const a = useAction(c.id);
  const unitChanged = unitId && unitId !== c.unitId;
  return (
    <Block id="act-assign" title={t.assign}>
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          await a.run('/assign', { ...(unitChanged ? { unitId } : {}), assigneeId: unitChanged ? null : assignee || null });
        }}
      >
        {manager && units.length ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="as-unit" className={lbl}>
              {t.moveUnit}
            </label>
            <select id="as-unit" value={unitId} onChange={(e) => setUnitId(e.target.value)} className={selectClass}>
              {!c.unitId ? <option value="">{tc.unassignedUnit}</option> : null}
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <p className="text-sm text-on-surface-variant">{t.moveUnitHint}</p>
        )}
        {!unitChanged ? (
          staff.length ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="as-staff" className={lbl}>
                {t.pickStaff}
              </label>
              <select id="as-staff" value={assignee} onChange={(e) => setAssignee(e.target.value)} className={selectClass}>
                <option value="">{tc.detail.nobody}</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id === meId ? `${s.name} (${tc.detail.you})` : s.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" disabled={a.busy || c.assigneeId === meId} onClick={() => a.run('/assign', { assigneeId: meId })}>
                {t.assignMe}
              </Button>
              <Button variant="secondary" disabled={a.busy || !c.assigneeId} onClick={() => a.run('/assign', { assigneeId: null })}>
                {t.clearAssignee}
              </Button>
            </div>
          )
        ) : null}
        {a.feedback}
        {unitChanged || staff.length ? (
          <div>
            <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
              {t.saveAssign}
            </Button>
          </div>
        ) : null}
      </form>
    </Block>
  );
}

function PriorityBlock({ c }: { c: StaffComplaint }) {
  const [priority, setPriority] = useState(c.priority);
  const a = useAction(c.id);
  return (
    <Block id="act-priority" title={t.priority}>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          await a.run('/priority', { priority });
        }}
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="pr-value" className={lbl}>
            {t.priority}
          </label>
          <select id="pr-value" value={priority} onChange={(e) => setPriority(e.target.value as StaffComplaint['priority'])} className={selectClass}>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {tc.priority[p]}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="secondary" disabled={a.busy || priority === c.priority}>
          {t.savePriority}
        </Button>
      </form>
      {a.feedback}
    </Block>
  );
}

function ModerationBlock({ c }: { c: StaffComplaint }) {
  const [message, setMessage] = useState('');
  const [asking, setAsking] = useState(false);
  const a = useAction(c.id);
  return (
    <Block id="act-moderation" title={t.moderation}>
      <p className="text-base text-on-surface-variant">{t.moderationLead}</p>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="mod-msg" className={lbl}>
          {t.hideMessage}
        </label>
        <textarea id="mod-msg" rows={2} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} className={areaClass} />
      </div>
      {asking ? <Banner tone="warning">{t.hideConfirm}</Banner> : null}
      {a.feedback}
      <div className="flex flex-wrap gap-3">
        <Button disabled={a.busy} onClick={() => a.run('/moderation', { decision: 'APPROVE' })}>
          {t.approve}
        </Button>
        {asking ? (
          <>
            <Button autoFocus disabled={a.busy} onClick={() => a.run('/moderation', { decision: 'HIDE', message: message.trim() || undefined })}>
              {tr.staff.actions.confirm}
            </Button>
            <Button variant="secondary" onClick={() => setAsking(false)}>
              {tr.staff.actions.cancel}
            </Button>
          </>
        ) : (
          <Button variant="secondary" disabled={a.busy} onClick={() => setAsking(true)}>
            {t.hide}
          </Button>
        )}
      </div>
    </Block>
  );
}

function MergeBlock({ c }: { c: StaffComplaint }) {
  const [input, setInput] = useState('');
  const [target, setTarget] = useState<{ id: string; trackingNo: string } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const a = useAction(c.id);
  return (
    <Block id="act-merge" title={t.merge}>
      <p className="text-base text-on-surface-variant">{t.mergeLead}</p>
      <form
        noValidate
        className="flex flex-wrap items-end gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setTarget(null);
          const no = normalizeTrackingNo(input);
          if (!no) return setProblem(t.mergeNotFound);
          if (no === c.trackingNo) return setProblem(t.mergeSame);
          const res = await bff<Inbox>(`/bff/api/admin/complaints?q=${encodeURIComponent(no)}&pageSize=5`, { method: 'GET' });
          if (!res.ok) return a.setError(res.error);
          const hit = res.data.items.find((x) => x.trackingNo === no && x.duplicateOfId === null);
          if (!hit) return setProblem(t.mergeNotFound);
          setProblem(null);
          setTarget({ id: hit.id, trackingNo: hit.trackingNo });
        }}
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="mg-no" className={lbl}>
            {t.mergeInto}
          </label>
          <input id="mg-no" value={input} onChange={(e) => setInput(e.target.value)} placeholder="KST-2026-000123" className={`${selectClass} font-mono`} />
        </div>
        <Button type="submit" variant="secondary">
          {t.mergeFind}
        </Button>
      </form>
      {problem ? (
        <Banner tone="error" role="alert">
          {problem}
        </Banner>
      ) : null}
      {target ? (
        <div className="flex flex-col gap-3" role="group" aria-labelledby="mg-confirm">
          <div id="mg-confirm">
            <Banner tone="warning">{t.mergeConfirm.replace('{target}', target.trackingNo)}</Banner>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button autoFocus disabled={a.busy} onClick={() => a.run('/merge', { intoId: target.id })}>
              {tr.staff.actions.confirm}
            </Button>
            <Button variant="secondary" onClick={() => setTarget(null)}>
              {tr.staff.actions.cancel}
            </Button>
          </div>
        </div>
      ) : null}
      {a.feedback}
    </Block>
  );
}

function PhotoBlock({ c }: { c: StaffComplaint }) {
  const router = useRouter();
  const [kind, setKind] = useState<'BEFORE' | 'AFTER'>(c.status === 'RESOLVED' || c.status === 'IN_PROGRESS' ? 'AFTER' : 'BEFORE');
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <Block id="act-photos" title={t.photos}>
      <p className="text-sm text-on-surface-variant">{t.photosLead}</p>
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const files = Array.from((form.elements.namedItem('photos') as HTMLInputElement).files ?? []);
          setError(null);
          setOk(false);
          const p = photoProblem(files);
          if (p) return setProblem(t.photoProblems[p]);
          setProblem(null);
          const data = new FormData();
          for (const f of files) data.append('photos', f, f.name);
          setBusy(true);
          const res = await bffUpload(`/bff/api/admin/complaints/${encodeURIComponent(c.id)}/photos?kind=${kind}`, data);
          setBusy(false);
          if (!res.ok) return setError(res.error);
          form.reset();
          setOk(true);
          router.refresh();
        }}
      >
        <fieldset className="flex flex-wrap gap-4">
          <legend className={lbl}>{t.photoKind}</legend>
          {(['BEFORE', 'AFTER'] as const).map((k) => (
            <label key={k} className="flex min-h-12 items-center gap-2 text-base">
              <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="size-5 accent-primary" />
              {tc.detail.photoKind[k]}
            </label>
          ))}
        </fieldset>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ph-files" className={lbl}>
            {t.photoFiles}
          </label>
          <input id="ph-files" name="photos" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple data-max={MAX_PHOTOS} className="text-base" />
        </div>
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
        {ok ? <Banner tone="success">{t.done}</Banner> : null}
        <div>
          <Button type="submit" variant="secondary" disabled={busy} aria-busy={busy}>
            {busy ? t.uploading : t.upload}
          </Button>
        </div>
      </form>
    </Block>
  );
}

/**
 * Case handling (K-041…K-048, K-076). Only actions the API allows for the role and the current state are offered;
 * the API still decides (and the page re-reads after every action).
 */
export function CaseActions(props: { c: StaffComplaint; meId: string; manager: boolean; units: Option[]; staff: Option[]; templates: Template[] }) {
  const { c, manager } = props;
  const merged = c.duplicateOfId !== null;
  return (
    <div className="flex flex-col gap-4">
      {manager && c.moderationStatus === 'FLAGGED' ? <ModerationBlock c={c} /> : null}
      {!merged ? <StatusBlock c={c} templates={props.templates} /> : null}
      <TextBlock c={c} kind="reply" templates={props.templates} />
      <TextBlock c={c} kind="note" templates={[]} />
      {!merged && c.status !== 'REJECTED' ? <PhotoBlock c={c} /> : null}
      {!merged ? <AssignBlock c={c} meId={props.meId} manager={manager} units={props.units} staff={props.staff} /> : null}
      {manager && !merged ? <PriorityBlock c={c} /> : null}
      {manager && !merged && ['RECEIVED', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED'].includes(c.status) ? <MergeBlock c={c} /> : null}
    </div>
  );
}
