'use client';

import { useState } from 'react';
import { EmptyState } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import { barWidth, checkSurvey, istanbulInstant, surveyBody, type QuestionDraft } from '@/lib/content/faz4';
import type { AdminSurvey, NeighborhoodOption, SurveyResults } from '@/lib/content/types';
import { formatDateTime } from '@/lib/format';
import { istanbulParts } from '@/lib/pharmacy/shifts';
import { tr } from '@/messages/tr';
import { cardClass, Disclosure, SelectField, Status, text, useAction } from './kit';

const t = tr.content.surveys;
const c = tr.content.common;
const statusTone = { UPCOMING: 'info', OPEN: 'success', CLOSED: 'neutral' } as const;
const blank = (): QuestionDraft => ({ text: '', kind: 'SINGLE', maxChoices: '', required: true, optionsText: '' });

/**
 * Survey editor. Before publishing everything can change; afterwards the API only accepts title, description,
 * closing time and results visibility (`SURVEY_PUBLISHED`), so a published survey shows only those fields.
 */
function SurveyForm({ survey, neighborhoods, onDone }: { survey?: AdminSurvey; neighborhoods: NeighborhoodOption[]; onDone?: () => void }) {
  const a = useAction();
  const published = !!survey?.publishedAt;
  const idp = survey ? `sv-${survey.id}` : 'sv-new';
  const open = survey ? istanbulParts(survey.opensAt) : null;
  const close = survey ? istanbulParts(survey.closesAt) : null;
  const [questions, setQuestions] = useState<QuestionDraft[]>(() =>
    survey ? survey.questions.map((q) => ({ text: q.text, kind: q.kind, maxChoices: q.maxChoices ? String(q.maxChoices) : '', required: q.required, optionsText: q.options.map((o) => o.text).join('\n') })) : [blank()],
  );
  const setQ = (i: number, patch: Partial<QuestionDraft>) => setQuestions((qs) => qs.map((q, k) => (k === i ? { ...q, ...patch } : q)));

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-label={t.save}
      onSubmit={async (e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        const title = text(d, 'title');
        const description = text(d, 'description');
        const opensAt = published ? survey!.opensAt : istanbulInstant(text(d, 'startDate'), text(d, 'startTime'), 'start');
        const closesAt = istanbulInstant(text(d, 'endDate'), text(d, 'endTime'), 'end');
        const found = checkSurvey({ title, description, opensAt, closesAt, questions: published ? [{ ...blank(), text: 'xxx', optionsText: 'a\nb' }] : questions });
        if (found) return a.fail(t.problems[found.problem].replace('{n}', String((found.question ?? 0) + 1)));
        const resultsPublic = d.get('resultsPublic') === 'on';
        const body = published
          ? { title, description, closesAt, resultsPublic }
          : surveyBody({ title, description, neighborhoodIds: d.getAll('hoods').map(String), opensAt: opensAt!, closesAt: closesAt!, resultsPublic, questions });
        const ok = await a.run(() => (survey ? bff(`/bff/api/admin/surveys/${survey.id}`, { method: 'PATCH', body }) : bff('/bff/api/admin/surveys', { body })), { message: c.saved });
        if (ok) onDone?.();
      }}
    >
      <Status a={a} />
      <TextField id={`${idp}-title`} name="title" label={t.titleField} defaultValue={survey?.title} maxLength={150} required />
      <TextArea id={`${idp}-desc`} name="description" label={t.description} rows={3} defaultValue={survey?.description} maxLength={3000} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id={`${idp}-sd`} name="startDate" type="date" label={t.startDate} defaultValue={open?.date} disabled={published} />
        <TextField id={`${idp}-st`} name="startTime" type="time" label={t.startTime} defaultValue={open?.time} disabled={published} />
        <TextField id={`${idp}-ed`} name="endDate" type="date" label={t.endDate} hint={t.timeHint} defaultValue={close?.date} />
        <TextField id={`${idp}-et`} name="endTime" type="time" label={t.endTime} defaultValue={close?.time} />
      </div>
      {!published ? (
        <fieldset className="rounded-md border border-outline-variant p-4">
          <legend className="px-1 text-sm font-semibold text-on-surface">{t.hoods}</legend>
          <p className="mb-2 text-sm text-on-surface-variant">{t.hoodsHint}</p>
          <div className="grid gap-1 sm:grid-cols-2">
            {neighborhoods.map((n) => (
              <Checkbox key={n.id} id={`${idp}-h-${n.id}`} name="hoods" value={n.id} label={n.name} defaultChecked={survey?.neighborhoodIds.includes(n.id)} />
            ))}
          </div>
        </fieldset>
      ) : null}
      <Checkbox id={`${idp}-rp`} name="resultsPublic" label={t.resultsPublic} defaultChecked={survey?.resultsPublic ?? true} />

      {!published ? (
        <section aria-label={t.questionsTitle} className="flex flex-col gap-4">
          <h4 className="text-lg font-semibold text-on-surface">{t.questionsTitle}</h4>
          {questions.map((q, i) => (
            <fieldset key={i} className="flex flex-col gap-3 rounded-md border border-outline-variant p-4">
              <legend className="px-1 text-sm font-semibold text-on-surface">{t.question.replace('{n}', String(i + 1))}</legend>
              <TextField id={`${idp}-q${i}-text`} label={t.questionText} value={q.text} onChange={(e) => setQ(i, { text: e.target.value })} maxLength={300} />
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField id={`${idp}-q${i}-kind`} label={t.kind} value={q.kind} onChange={(e) => setQ(i, { kind: e.target.value as QuestionDraft['kind'] })}>
                  {Object.entries(t.kinds).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </SelectField>
                {q.kind === 'MULTI' ? <TextField id={`${idp}-q${i}-max`} label={t.maxChoices} inputMode="numeric" value={q.maxChoices} onChange={(e) => setQ(i, { maxChoices: e.target.value })} /> : null}
              </div>
              <TextArea id={`${idp}-q${i}-opts`} label={t.options} hint={t.optionsHint} rows={4} value={q.optionsText} onChange={(e) => setQ(i, { optionsText: e.target.value })} />
              <Checkbox id={`${idp}-q${i}-req`} label={t.required} checked={q.required} onChange={(e) => setQ(i, { required: e.target.checked })} />
              {questions.length > 1 ? (
                <div>
                  <Button variant="secondary" onClick={() => setQuestions((qs) => qs.filter((_, k) => k !== i))}>
                    {t.removeQuestion}
                  </Button>
                </div>
              ) : null}
            </fieldset>
          ))}
          <div>
            <Button variant="secondary" onClick={() => setQuestions((qs) => [...qs, blank()])}>
              {t.addQuestion}
            </Button>
          </div>
        </section>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {t.save}
        </Button>
        {survey && onDone ? (
          <Button variant="secondary" onClick={onDone}>
            {c.cancel}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

function Results({ id }: { id: string }) {
  const [state, setState] = useState<{ data?: SurveyResults; error?: ApiError; open: boolean; loading: boolean }>({ open: false, loading: false });
  const toggle = async () => {
    if (state.open) return setState({ ...state, open: false });
    setState({ ...state, open: true, loading: true });
    const res = await bff<SurveyResults>(`/bff/api/admin/surveys/${id}/results`, { method: 'GET' });
    setState(res.ok ? { open: true, loading: false, data: res.data } : { open: true, loading: false, error: res.error });
  };
  return (
    <div className="flex flex-col gap-3">
      <div>
        <Button variant="secondary" aria-expanded={state.open} onClick={toggle}>
          {state.open ? t.hideResults : t.results}
        </Button>
      </div>
      {state.open ? (
        <div className="flex flex-col gap-4" aria-live="polite">
          {state.loading ? <p className="text-sm text-on-surface-variant">{t.resultsLoading}</p> : null}
          {state.error ? (
            <Banner tone="error" role="alert">
              {errorMessage(state.error)}
            </Banner>
          ) : null}
          {state.data ? (
            state.data.ballots === 0 ? (
              <p className="text-sm text-on-surface-variant">{t.resultsEmpty}</p>
            ) : (
              <>
                <p className="text-base font-semibold text-on-surface">{t.ballots.replace('{count}', String(state.data.ballots))}</p>
                {state.data.questions.map((q) => (
                  <section key={q.id} aria-label={q.text} className="flex flex-col gap-2">
                    <h5 className="text-base font-semibold text-on-surface">{q.text}</h5>
                    <ul className="flex flex-col gap-2">
                      {q.options.map((o) => (
                        <li key={o.id} className="flex flex-col gap-1">
                          <span className="text-sm text-on-surface">
                            {o.text}: <strong>{o.count}</strong> (%{Math.round(o.percent)})
                          </span>
                          <span aria-hidden className="block h-3 overflow-hidden rounded-sm bg-surface-container">
                            <span className="block h-full bg-primary" style={{ width: `${barWidth(o.percent)}%` }} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
                {state.data.byNeighborhood?.length ? (
                  <section aria-label={t.turnout} className="flex flex-col gap-1">
                    <h5 className="text-base font-semibold text-on-surface">{t.turnout}</h5>
                    <ul className="text-sm text-on-surface">
                      {state.data.byNeighborhood.map((n, i) => (
                        <li key={n.neighborhoodId ?? `none-${i}`}>
                          {n.name ?? t.noHood}: {t.ballots.replace('{count}', String(n.ballots))}
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
              </>
            )
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function SurveyManager({ surveys, neighborhoods }: { surveys: AdminSurvey[]; neighborhoods: NeighborhoodOption[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const a = useAction();
  return (
    <div className="flex flex-col gap-4">
      <Disclosure summary={t.add}>
        <SurveyForm neighborhoods={neighborhoods} />
      </Disclosure>
      <Status a={a} />
      {surveys.length ? (
        <ul className="flex flex-col gap-3">
          {surveys.map((s) => {
            const names = s.neighborhoodIds.map((id) => neighborhoods.find((n) => n.id === id)?.name ?? id);
            const draft = !s.publishedAt;
            const closed = s.status === 'CLOSED';
            return (
              <li key={s.id} className={cardClass}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-lg font-semibold text-on-surface">{s.title}</h3>
                    <p className="text-sm text-on-surface-variant">{t.window.replace('{from}', formatDateTime(s.opensAt)).replace('{to}', formatDateTime(s.closesAt))}</p>
                    <p className="text-sm text-on-surface-variant">
                      {t.target.replace('{names}', names.length ? names.join(', ') : c.wholeDistrict)} · {s.resultsPublic ? t.resultsVisibleToCitizens : t.resultsHiddenFromCitizens}
                    </p>
                  </div>
                  <span className="flex flex-wrap gap-1">
                    {draft ? <StatusBadge tone="warning">{t.draft}</StatusBadge> : <StatusBadge tone={statusTone[s.status]}>{t.statuses[s.status]}</StatusBadge>}
                    {!draft ? <StatusBadge tone="neutral">{t.ballots.replace('{count}', String(s.ballots))}</StatusBadge> : null}
                  </span>
                </div>
                {editing === s.id ? (
                  <SurveyForm survey={s} neighborhoods={neighborhoods} onDone={() => setEditing(null)} />
                ) : (
                  <>
                    <p className="text-base whitespace-pre-line text-on-surface">{s.description}</p>
                    <ol className="list-decimal pl-6 text-sm text-on-surface">
                      {s.questions.map((q) => (
                        <li key={q.id}>
                          {q.text} <span className="text-on-surface-variant">({q.options.map((o) => o.text).join(' / ')})</span>
                        </li>
                      ))}
                    </ol>
                    <div className="flex flex-wrap items-start gap-3">
                      {!closed ? (
                        <Button variant="secondary" onClick={() => setEditing(s.id)}>
                          {t.edit}
                        </Button>
                      ) : null}
                      {draft ? <ConfirmAction label={t.publish} question={t.publishConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(`/bff/api/admin/surveys/${s.id}/publish`), { message: c.saved }))} /> : null}
                      {!draft && !closed ? <ConfirmAction label={t.close} question={t.closeConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(`/bff/api/admin/surveys/${s.id}/close`), { message: c.saved }))} /> : null}
                      {draft || closed ? <ConfirmAction label={t.delete} question={t.deleteConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(`/bff/api/admin/surveys/${s.id}`, { method: 'DELETE' }), { message: c.deleted }))} /> : null}
                    </div>
                    {!draft ? <Results id={s.id} /> : null}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState>{t.empty}</EmptyState>
      )}
    </div>
  );
}
