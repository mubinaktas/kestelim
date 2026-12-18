'use client';

import { useState } from 'react';
import { EmptyState } from '@/components/shell/States';
import { Button } from '@/components/ui/Button';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TextField } from '@/components/ui/TextField';
import { bff, bffUpload } from '@/lib/bff-client';
import { checkPhotoRights } from '@/lib/content/rules';
import type { AdminPhoto } from '@/lib/content/types';
import { tr } from '@/messages/tr';
import { cardClass, CoordFields, Disclosure, readCoords, SelectField, Status, text, useAction } from './kit';

const t = tr.content.gallery;
const c = tr.content.common;

/** Rights fields shared by upload and edit: photographer + licence (+ permission record / original link). */
function RightsFields({ idp, photo }: { idp: string; photo?: AdminPhoto }) {
  return (
    <>
      <TextField id={`${idp}-title`} name="title" label={t.titleField} defaultValue={photo?.title} maxLength={120} required />
      <TextField id={`${idp}-loc`} name="locationName" label={t.location} defaultValue={photo?.locationName ?? ''} maxLength={120} />
      <TextField id={`${idp}-by`} name="photographer" label={t.photographer} defaultValue={photo?.photographer} maxLength={120} required />
      <SelectField id={`${idp}-lic`} name="license" label={t.license} defaultValue={photo?.license ?? 'OWN_WORK'}>
        {Object.entries(t.licenses).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </SelectField>
      <TextField id={`${idp}-note`} name="licenseNote" label={t.licenseNote} hint={t.licenseNoteHint} defaultValue={photo?.licenseNote ?? ''} maxLength={500} />
      <TextField id={`${idp}-url`} name="sourceUrl" label={t.sourceUrl} hint={t.sourceUrlHint} defaultValue={photo?.sourceUrl ?? ''} maxLength={500} />
      <TextField id={`${idp}-sort`} name="sortOrder" type="number" min={0} max={10000} label={t.sortOrder} defaultValue={photo?.sortOrder ?? ''} />
      <CoordFields idp={idp} lat={photo?.lat} lng={photo?.lng} />
    </>
  );
}

function readRights(d: FormData) {
  return { title: text(d, 'title'), locationName: text(d, 'locationName'), photographer: text(d, 'photographer'), license: text(d, 'license'), licenseNote: text(d, 'licenseNote'), sourceUrl: text(d, 'sourceUrl'), sortOrder: text(d, 'sortOrder') };
}

function UploadForm() {
  const a = useAction();
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-label={t.add}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const file = d.get('photo');
        if (!(file instanceof File) || file.size === 0) return a.fail(c.problems.PHOTO_REQUIRED);
        const r = readRights(d);
        if (r.title.length < 2) return a.fail(c.problems.NAME_REQUIRED);
        const rights = checkPhotoRights(r);
        if (rights) return a.fail(c.problems[rights]);
        if (!readCoords(d)) return a.fail(c.problems.COORD_INVALID);
        const out = new FormData();
        out.set('photo', file);
        for (const [k, v] of Object.entries(r)) if (v) out.set(k, v);
        for (const k of ['lat', 'lng']) if (text(d, k)) out.set(k, text(d, k).replace(',', '.'));
        const ok = await a.run(() => bffUpload('/bff/api/admin/gallery', out), { message: t.uploaded });
        if (ok) form.reset();
      }}
    >
      <Status a={a} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="gal-file" className="text-sm font-semibold text-on-surface">
          {t.file}
        </label>
        <input id="gal-file" name="photo" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="gal-file-hint" className="min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 py-2 text-base text-on-surface" />
        <p id="gal-file-hint" className="text-sm text-on-surface-variant">
          {t.fileHint}
        </p>
      </div>
      <RightsFields idp="gal-new" />
      <div>
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {a.busy ? t.uploading : t.upload}
        </Button>
      </div>
    </form>
  );
}

function EditForm({ photo, onDone }: { photo: AdminPhoto; onDone: () => void }) {
  const a = useAction();
  const idp = `gal-${photo.id}`;
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-label={c.edit}
      onSubmit={async (e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        const r = readRights(d);
        const rights = checkPhotoRights(r);
        if (rights) return a.fail(c.problems[rights]);
        const coords = readCoords(d);
        if (!coords) return a.fail(c.problems.COORD_INVALID);
        const body = { title: r.title, locationName: r.locationName || null, photographer: r.photographer, license: r.license, licenseNote: r.licenseNote || null, sourceUrl: r.sourceUrl || null, ...coords, ...(r.sortOrder ? { sortOrder: Number(r.sortOrder) } : {}) };
        if (await a.run(() => bff(`/bff/api/admin/gallery/${photo.id}`, { method: 'PATCH', body }), { message: c.saved })) onDone();
      }}
    >
      <Status a={a} />
      <RightsFields idp={idp} photo={photo} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {c.save}
        </Button>
        <Button variant="secondary" onClick={onDone}>
          {c.cancel}
        </Button>
      </div>
    </form>
  );
}

export function GalleryManager({ photos }: { photos: AdminPhoto[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const a = useAction();
  return (
    <div className="flex flex-col gap-4">
      <Disclosure summary={t.add}>
        <UploadForm />
      </Disclosure>
      <Status a={a} />
      {photos.length ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {photos.map((p) => (
            <li key={p.id} className={cardClass}>
              {p.previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL, not optimisable
                <img src={p.previewUrl} alt={t.previewAlt.replace('{title}', p.title)} className="aspect-video w-full rounded-md bg-surface-low object-cover" />
              ) : (
                <p className="flex aspect-video items-center justify-center rounded-md bg-surface-low text-sm text-on-surface-variant">{t.noPreview}</p>
              )}
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-on-surface">{p.title}</h2>
                  <p className="text-sm text-on-surface-variant">
                    {[p.locationName, t.by.replace('{name}', p.photographer), t.licenses[p.license] ?? p.license].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <StatusBadge tone={p.active ? 'success' : 'warning'}>{p.active ? t.visible : t.hidden}</StatusBadge>
              </div>
              {editing === p.id ? (
                <EditForm photo={p} onDone={() => setEditing(null)} />
              ) : (
                <div className="flex flex-wrap items-start gap-3">
                  <Button variant="secondary" onClick={() => setEditing(p.id)}>
                    {c.edit}
                  </Button>
                  <Button variant="secondary" disabled={a.busy} onClick={() => void a.run(() => bff(`/bff/api/admin/gallery/${p.id}`, { method: 'PATCH', body: { active: !p.active } }))}>
                    {p.active ? t.hide : t.show}
                  </Button>
                  <ConfirmAction label={c.delete} question={t.deleteConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(`/bff/api/admin/gallery/${p.id}`, { method: 'DELETE' }), { message: c.deleted }))} />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>{t.empty}</EmptyState>
      )}
    </div>
  );
}
