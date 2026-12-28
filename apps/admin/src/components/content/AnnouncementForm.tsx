'use client';

import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';
import { bff } from '@/lib/bff-client';
import { announcementWindow } from '@/lib/content/rules';
import { isPicture } from '@/lib/content/pictures';
import type { AdminAnnouncement, NeighborhoodOption } from '@/lib/content/types';
import { istanbulParts } from '@/lib/pharmacy/shifts';
import { tr } from '@/messages/tr';
import { PictureField, SelectField, Status, text, useAction } from './kit';

const t = tr.content.announcements;
const c = tr.content.common;

/** Create or edit an announcement (`/admin/announcements`); times are typed in Türkiye time. */
export function AnnouncementForm({ announcement, neighborhoods, onDone }: { announcement?: AdminAnnouncement; neighborhoods: NeighborhoodOption[]; onDone?: () => void }) {
  const a = useAction();
  const idp = announcement ? `an-${announcement.id}` : 'an-new';
  const start = announcement ? istanbulParts(announcement.publishStartAt) : null;
  const end = announcement?.publishEndAt ? istanbulParts(announcement.publishEndAt) : null;
  const pushLocked = !!announcement?.pushSentAt;
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-label={t.save}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const title = text(d, 'title');
        const body = text(d, 'body');
        if (title.length < 3) return a.fail(c.problems.TITLE_REQUIRED);
        if (!body) return a.fail(c.problems.TEXT_REQUIRED);
        const w = announcementWindow(text(d, 'startDate'), text(d, 'startTime') || '00:00', text(d, 'endDate'), text(d, 'endTime'));
        if ('problem' in w) return a.fail(c.problems[w.problem]);
        const imageUrl = text(d, 'imageUrl');
        if (imageUrl && !isPicture(imageUrl)) return a.fail(c.problems.PICTURE);
        const payload: Record<string, unknown> = {
          title,
          body,
          imageUrl: imageUrl || null,
          type: text(d, 'type'),
          publishStartAt: w.startsAt,
          publishEndAt: w.endsAt,
          targetNeighborhoodIds: d.getAll('targets').map(String),
        };
        if (!pushLocked) payload.requestPush = d.get('requestPush') === 'on';
        const ok = await a.run(() => (announcement ? bff(`/bff/api/admin/announcements/${announcement.id}`, { method: 'PATCH', body: payload }) : bff('/bff/api/admin/announcements', { body: payload })), { message: c.saved });
        if (ok) {
          if (!announcement) form.reset();
          onDone?.();
        }
      }}
    >
      <Status a={a} />
      <TextField id={`${idp}-title`} name="title" label={t.titleField} defaultValue={announcement?.title} maxLength={160} required />
      <TextArea id={`${idp}-body`} name="body" label={t.body} rows={5} defaultValue={announcement?.body} maxLength={5000} required />
      <PictureField idp={idp} value={announcement?.imageUrl} />
      <SelectField id={`${idp}-type`} name="type" label={t.type} defaultValue={announcement?.type ?? 'ANNOUNCEMENT'}>
        {Object.entries(t.types).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </SelectField>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id={`${idp}-sd`} name="startDate" type="date" label={t.startDate} defaultValue={start?.date} />
        <TextField id={`${idp}-st`} name="startTime" type="time" label={t.startTime} defaultValue={start?.time ?? '09:00'} />
        <TextField id={`${idp}-ed`} name="endDate" type="date" label={t.endDate} hint={t.endHint} defaultValue={end?.date} />
        <TextField id={`${idp}-et`} name="endTime" type="time" label={t.endTime} defaultValue={end?.time} />
      </div>
      <fieldset className="rounded-md border border-outline-variant p-4">
        <legend className="px-1 text-sm font-semibold text-on-surface">{t.targets}</legend>
        <p className="mb-2 text-sm text-on-surface-variant">{t.targetsHint}</p>
        <div className="grid gap-1 sm:grid-cols-2">
          {neighborhoods.map((n) => (
            <Checkbox key={n.id} id={`${idp}-t-${n.id}`} name="targets" value={n.id} label={n.name} defaultChecked={announcement?.targetNeighborhoodIds.includes(n.id)} />
          ))}
        </div>
      </fieldset>
      {pushLocked ? (
        <p className="text-sm font-medium text-on-surface">{t.pushLocked}</p>
      ) : (
        <Checkbox id={`${idp}-push`} name="requestPush" label={t.requestPush} defaultChecked={!!announcement?.pushRequestedAt} />
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {t.save}
        </Button>
        {announcement && onDone ? (
          <Button variant="secondary" onClick={onDone}>
            {c.cancel}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
