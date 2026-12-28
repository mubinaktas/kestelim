import Link from 'next/link';
import { ComplaintBadges } from '@/components/complaints/Badges';
import { CaseActions } from '@/components/complaints/CaseActions';
import { Forbidden, PartialDataNotice } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { errorMessage } from '@/lib/api/errors';
import { formatPhone, type StaffComplaintDetail, type StaffEvent } from '@/lib/complaints/inbox';
import { formatDateTime } from '@/lib/format';
import { canAccess, canEditUnits, canManageComplaints } from '@/lib/nav/menu';
import { loadTemplates } from '@/lib/server/complaints';
import { adminGet, requireMe } from '@/lib/server/me';
import { loadUnits } from '@/lib/server/units';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const t = tr.complaints;
const d = t.detail;
const section = 'flex flex-col gap-4 rounded-lg bg-surface-lowest p-5 shadow-sm';

function eventTitle(e: StaffEvent): string {
  const base = d.events[e.type] ?? e.type;
  return base
    .replace('{from}', t.status[String(e.payload.from)] ?? String(e.payload.from ?? ''))
    .replace('{to}', t.status[String(e.payload.to)] ?? String(e.payload.to ?? ''))
    .replace('{score}', String(e.payload.score ?? ''));
}

/** One complaint for staff (K-041…K-048, K-076): details, citizen contact, photos, full timeline incl. internal notes, actions. */
export default async function ComplaintDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'complaints')) return <Forbidden />;
  const { id } = await params;
  const rawBack = (await searchParams).back;
  const back = typeof rawBack === 'string' && /^\?[\w=&%.+-]*$/.test(rawBack) ? rawBack : '';
  const backLink = (
    <Link href={`/complaints${back}`} className="inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-5 font-semibold text-primary">
      {d.back}
    </Link>
  );
  const res = await adminGet<StaffComplaintDetail>(`admin/complaints/${encodeURIComponent(id)}`);
  if (!res.ok) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <Banner tone="error" role="alert">
          {res.status === 404 || res.status === 400 ? d.notFound : errorMessage(res.error)}
        </Banner>
        <div>{backLink}</div>
      </div>
    );
  }
  const { complaint: c, timeline, photos, citizen } = res.data;
  const manager = canManageComplaints(me.role);
  const [units, templates, staffRes] = await Promise.all([
    manager ? loadUnits().then((u) => ({ items: u.units, ok: u.ok })) : Promise.resolve({ items: [], ok: true }),
    loadTemplates(c.categoryId),
    canEditUnits(me.role)
      ? adminGet<Array<{ id: string; fullName: string | null; email: string | null; role: string; status: string; unitIds: string[] }>>('admin/staff')
      : Promise.resolve(null),
  ]);
  const staff =
    staffRes?.ok && Array.isArray(staffRes.data) && c.unitId
      ? staffRes.data
          .filter((s) => s.status === 'ACTIVE' && (s.role === 'STAFF' || s.role === 'UNIT_MANAGER') && s.unitIds.includes(c.unitId!))
          .map((s) => ({ id: s.id, name: s.fullName || s.email || s.id }))
      : [];
  const assigneeName = !c.assigneeId ? d.nobody : c.assigneeId === me.id ? d.you : (staff.find((s) => s.id === c.assigneeId)?.name ?? d.assignee);
  const contactName = citizen?.fullName ?? c.contactName;
  // Sent from the app without an account (K-279): nobody has checked the number.
  const fromGuest = c.channel === 'APP' && !citizen && !!c.contactName;
  const contactPhone = citizen?.phoneE164 ?? c.contactPhone;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="font-mono text-base text-on-surface-variant">{c.trackingNo}</p>
          <h1 className="text-3xl font-semibold text-on-surface">{c.title}</h1>
          <ComplaintBadges c={c} />
        </div>
        {backLink}
      </div>
      <PartialDataNotice show={!units.ok || !templates.ok || staffRes?.ok === false} />

      <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
        <div className="flex flex-col gap-6">
          <section className={section} aria-labelledby="c-info">
            <h2 id="c-info" className="text-xl font-semibold text-on-surface">
              {d.info}
            </h2>
            <p className="whitespace-pre-line text-base text-on-surface">{c.description}</p>
            <dl className="grid gap-2 text-base sm:grid-cols-[11rem_1fr]">
              <dt className="font-semibold">{d.category}</dt>
              <dd>{`${t.kind[c.kind]} · ${c.categoryName} · ${t.channel[c.channel]}`}</dd>
              <dt className="font-semibold">{d.unit}</dt>
              <dd>{c.unitName ?? t.unassignedUnit}</dd>
              <dt className="font-semibold">{d.assignee}</dt>
              <dd>{assigneeName}</dd>
              <dt className="font-semibold">{d.created}</dt>
              <dd>{formatDateTime(c.createdAt)}</dd>
              <dt className="font-semibold">{d.due}</dt>
              <dd>
                {formatDateTime(c.slaDueAt)}
                {c.escalationLevel > 0 ? ` · ${d.escalation.replace('{n}', String(c.escalationLevel))}` : ''}
              </dd>
              {c.addressText || c.lat !== null ? (
                <>
                  <dt className="font-semibold">{d.address}</dt>
                  <dd>
                    {c.addressText ?? ''}
                    {c.lat !== null && c.lng !== null ? (
                      <>
                        {c.addressText ? ' · ' : ''}
                        <a className="text-primary underline" href={`https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lng}#map=18/${c.lat}/${c.lng}`} target="_blank" rel="noreferrer noopener">
                          {d.map}
                        </a>
                      </>
                    ) : null}
                  </dd>
                </>
              ) : null}
            </dl>
            {c.reopenCount > 0 ? <p className="text-sm text-on-surface-variant">{d.reopened.replace('{n}', String(c.reopenCount))}</p> : null}
            {c.satisfactionScore !== null ? (
              <p className="text-base">
                {d.rating.replace('{score}', String(c.satisfactionScore))}
                {c.satisfactionNote ? ` — “${c.satisfactionNote}”` : ''}
              </p>
            ) : null}
            {c.duplicateOfId ? <Banner tone="info">{d.duplicateOf}</Banner> : null}
            {c.moderationReasons.length && c.moderationStatus === 'FLAGGED' ? (
              <Banner tone="warning" title={d.moderationReasons}>
                {c.moderationReasons.join(', ')}
              </Banner>
            ) : null}
          </section>

          <section className={section} aria-labelledby="c-citizen">
            <h2 id="c-citizen" className="text-xl font-semibold text-on-surface">
              {d.citizen}
            </h2>
            {contactName || contactPhone ? (
              <p className="text-base">
                {contactName ? <span className="font-semibold">{contactName}</span> : null}
                {contactName && contactPhone ? ' · ' : ''}
                {contactPhone ? <a className="text-primary underline" href={`tel:${contactPhone}`}>{formatPhone(contactPhone)}</a> : null}
              </p>
            ) : (
              <p className="text-on-surface-variant">{d.noContact}</p>
            )}
            {fromGuest ? <p className="text-sm font-medium text-on-surface">{d.guestNote}</p> : null}
            <p className="text-sm text-on-surface-variant">{d.citizenNote}</p>
          </section>

          {photos.length ? (
            <section className={section} aria-labelledby="c-photos">
              <h2 id="c-photos" className="text-xl font-semibold text-on-surface">
                {d.photos}
              </h2>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((p) => (
                  <li key={p.id} className="flex flex-col gap-1">
                    {p.url && p.scanStatus === 'CLEAN' && p.mime.startsWith('video/') ? (
                      <video src={p.url} controls preload="metadata" aria-label={d.video} className="aspect-square w-full rounded-md bg-black object-contain" />
                    ) : p.url && p.scanStatus === 'CLEAN' ? (
                      <a href={p.url} target="_blank" rel="noreferrer noopener" aria-label={d.photoOpen.replace('{kind}', d.photoKind[p.kind])}>
                        <img src={p.url} alt="" className="aspect-square w-full rounded-md object-cover" />
                      </a>
                    ) : (
                      <div className="flex aspect-square items-center justify-center rounded-md bg-surface-low p-2 text-center text-sm text-on-surface-variant">
                        {p.scanStatus === 'PENDING' ? d.photoPending : d.photoBlocked}
                      </div>
                    )}
                    <span className="text-sm text-on-surface-variant">{d.photoKind[p.kind]}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className={section} aria-labelledby="c-timeline">
            <h2 id="c-timeline" className="text-xl font-semibold text-on-surface">
              {d.timeline}
            </h2>
            <ol className="flex flex-col gap-3">
              {timeline.map((e) => (
                <li key={e.id} className={`rounded-md border-l-4 p-3 ${e.visibleToCitizen ? 'border-primary bg-surface-low' : 'border-outline bg-surface-container'}`}>
                  <p className="flex flex-wrap justify-between gap-2 text-sm text-on-surface-variant">
                    <span>
                      {e.payload.author ? `${d.author[String(e.payload.author)] ?? ''} · ` : ''}
                      {formatDateTime(e.createdAt)}
                    </span>
                    {!e.visibleToCitizen ? <span className="font-semibold">{d.internal}</span> : null}
                  </p>
                  <p className="font-semibold text-on-surface">{eventTitle(e)}</p>
                  {typeof e.payload.text === 'string' && e.payload.text ? <p className="whitespace-pre-line text-base text-on-surface">{e.payload.text}</p> : null}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside aria-label={t.actions.title} className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold text-on-surface">{t.actions.title}</h2>
          <CaseActions c={c} meId={me.id} manager={manager} units={units.items} staff={staff} templates={templates.items.map(({ id, title, body }) => ({ id, title, body }))} />
        </aside>
      </div>
    </div>
  );
}
