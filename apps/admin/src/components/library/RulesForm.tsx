'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { minutesToHhmm } from '@/lib/appointments/manage';
import { bff } from '@/lib/bff-client';
import { parseRules, RULE_NUMBERS, RULE_RANGE, type LibraryRules, type RulesProblem } from '@/lib/library/desk';
import { tr } from '@/messages/tr';

const t = tr.library.rules;
const lbl = 'text-sm font-semibold text-on-surface';
type Exam = { from: string; to: string; maxMinutesPerDay: string; maxBlockMinutes: string };

/** Library rules (K-033, K-078): every limit the API checks is checked here first; the whole set is saved at once. */
export function RulesForm({ unitId, rules }: { unitId: string; rules: LibraryRules }) {
  const router = useRouter();
  const [exams, setExams] = useState<Exam[]>(() =>
    rules.examPeriods.map((e) => ({ from: e.from, to: e.to, maxMinutesPerDay: e.maxMinutesPerDay?.toString() ?? '', maxBlockMinutes: e.maxBlockMinutes?.toString() ?? '' })),
  );
  const [problems, setProblems] = useState<RulesProblem[]>([]);
  const [error, setError] = useState<ApiError | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const text = (p: RulesProblem) =>
    (RULE_NUMBERS as readonly string[]).includes(p)
      ? t.outOfRange.replace('{label}', t.labels[p]).replace('{range}', t.range.replace('{min}', String(RULE_RANGE[p as (typeof RULE_NUMBERS)[number]][0])).replace('{max}', String(RULE_RANGE[p as (typeof RULE_NUMBERS)[number]][1])))
      : t.problems[p];

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      aria-label={t.title}
      onSubmit={async (e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        const v = Object.fromEntries([...d.entries()].map(([k, x]) => [k, String(x)]));
        setError(null);
        setSaved(false);
        const r = parseRules(v, exams);
        if ('problems' in r) return setProblems(r.problems);
        setProblems([]);
        setBusy(true);
        const res = await bff(`/bff/api/admin/library/units/${encodeURIComponent(unitId)}/rules`, { method: 'PUT', body: r.rules });
        setBusy(false);
        if (!res.ok) return setError(res.error);
        setSaved(true);
        router.refresh();
      }}
    >
      <fieldset className="grid gap-3 sm:grid-cols-3">
        <legend className="mb-2 text-base font-semibold text-on-surface">{t.hours}</legend>
        <TextField id="lr-open" name="open" type="time" label={t.open} defaultValue={minutesToHhmm(rules.openMinute)} />
        <TextField id="lr-close" name="close" label={t.close} hint={t.closeHint} defaultValue={minutesToHhmm(rules.closeMinute)} inputMode="numeric" placeholder="SS:DD" />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="lr-gran" className={lbl}>
            {t.granularity}
          </label>
          <select id="lr-gran" name="slotGranularityMin" defaultValue={String(rules.slotGranularityMin)} className="min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface">
            {[15, 30, 60].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        {RULE_NUMBERS.map((k) => (
          <TextField
            key={k}
            id={`lr-${k}`}
            name={k}
            type="number"
            inputMode="numeric"
            label={t.labels[k]}
            hint={t.range.replace('{min}', String(RULE_RANGE[k][0])).replace('{max}', String(RULE_RANGE[k][1]))}
            defaultValue={rules[k]}
            error={problems.includes(k) ? text(k) : undefined}
          />
        ))}
      </div>
      <fieldset className="flex flex-col gap-3 rounded-md border border-outline-variant p-4">
        <legend className="px-1 text-base font-semibold text-on-surface">{t.exams}</legend>
        <p className="text-sm text-on-surface-variant">{t.examsHint}</p>
        {exams.map((e, i) => (
          <div key={i} className="grid items-end gap-3 sm:grid-cols-5" role="group" aria-label={`${t.exams} ${i + 1}`}>
            {(
              [
                ['from', t.examFrom, 'date'],
                ['to', t.examTo, 'date'],
                ['maxMinutesPerDay', t.examDaily, 'number'],
                ['maxBlockMinutes', t.examBlock, 'number'],
              ] as const
            ).map(([k, label, type]) => (
              <div key={k} className="flex flex-col gap-1.5">
                <label htmlFor={`lr-ex-${i}-${k}`} className={lbl}>
                  {label}
                </label>
                <input
                  id={`lr-ex-${i}-${k}`}
                  type={type}
                  value={e[k]}
                  onChange={(ev) => setExams((xs) => xs.map((x, j) => (j === i ? { ...x, [k]: ev.target.value } : x)))}
                  className="min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface"
                />
              </div>
            ))}
            <Button variant="secondary" onClick={() => setExams((xs) => xs.filter((_, j) => j !== i))} aria-label={`${t.removeExam} ${i + 1}`}>
              {t.removeExam}
            </Button>
          </div>
        ))}
        <div>
          <Button variant="secondary" onClick={() => setExams((xs) => [...xs, { from: '', to: '', maxMinutesPerDay: '', maxBlockMinutes: '' }])}>
            {t.addExam}
          </Button>
        </div>
      </fieldset>
      {problems.length ? (
        <Banner tone="error" role="alert">
          <ul className="list-disc pl-5">
            {problems.map((p) => (
              <li key={p}>{text(p)}</li>
            ))}
          </ul>
        </Banner>
      ) : null}
      {error ? (
        <Banner tone="error" role="alert">
          {errorMessage(error)}
        </Banner>
      ) : null}
      {saved ? <Banner tone="success">{t.saved}</Banner> : null}
      <div>
        <Button type="submit" disabled={busy} aria-busy={busy}>
          {t.save}
        </Button>
      </div>
    </form>
  );
}
