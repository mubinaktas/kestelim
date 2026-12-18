import { randomUUID } from 'node:crypto';
import type { Ctx } from './fake-content.ts';

/**
 * Faz 4 content endpoints of apps/api (events K-083, POI K-084, waste K-085, outages K-086, surveys K-087) for the
 * panel e2e tests. Shapes follow the services' admin views; rules the screens rely on are mirrored. `[ÖRNEK]` data only.
 */
type Row = Record<string, any> & { id: string };

export type Faz4State = {
  events: Row[];
  poi: Row[];
  wasteSchedules: Row[];
  wasteExceptions: Row[];
  /** Bodies of PATCH /admin/waste-exceptions/{id} (K-116), oldest first. */
  wasteExceptionPatches: Array<Record<string, any>>;
  outages: Row[];
  surveys: Row[];
  /** Ballots per survey id for GET results. */
  results: Record<string, any>;
};

export const newFaz4State = (): Faz4State => ({ events: [], poi: [], wasteSchedules: [], wasteExceptions: [], wasteExceptionPatches: [], outages: [], surveys: [], results: {} });

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const today = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
const now = () => new Date().toISOString();
const badSource = (b: any) => typeof b.source !== 'string' || b.source.trim().length < 3 || !DAY.test(b.sourceCheckedOn ?? '') || b.sourceCheckedOn > today();
const lower = (v: unknown) => String(v ?? '').toLocaleLowerCase('tr');

export function handleFaz4(s: Faz4State, hoods: Row[], c: Ctx): boolean {
  const { method, path, body, send, fail } = c;
  const q = c.query;
  const page = <T,>(rows: T[]) => {
    const offset = Number(q.get('offset') ?? 0);
    const limit = Number(q.get('limit') ?? 50);
    return { total: rows.length, items: rows.slice(offset, offset + limit) };
  };
  const hood = (id: string | null | undefined) => (id ? (hoods.find((h) => h.id === id) ? { id, name: hoods.find((h) => h.id === id)!.name } : null) : null);
  let m: RegExpExecArray | null;

  // ── events ──
  if (path === 'admin/events') {
    if (method === 'GET') {
      const term = lower(q.get('q'));
      const state = q.get('state');
      const stateOf = (e: Row) => (e.cancelledAt ? 'CANCELLED' : !e.publishedAt ? 'DRAFT' : Date.parse(e.endsAt ?? e.startsAt) + (e.endsAt ? 0 : 3 * 3600e3) <= Date.now() ? 'ENDED' : 'PUBLISHED');
      return send(200, page(s.events.filter((e) => (!term || lower(`${e.title} ${e.venueName}`).includes(term)) && (!state || stateOf(e) === state)))), true;
    }
    if (method === 'POST') {
      if (!body.title || !body.source || body.source.length < 3 || !body.startsAt) return fail(400, 'VALIDATION_FAILED'), true;
      const row = { id: randomUUID(), cancelReason: null, cancelledAt: null, pendingReminders: 0, address: null, lat: null, lng: null, endsAt: null, priceNote: null, contactPhone: null, externalUrl: null, ...body, neighborhood: hood(body.neighborhoodId), publishedAt: body.published ? now() : null };
      delete row.published;
      delete row.neighborhoodId;
      s.events.push(row);
      c.audit('EVENT_CREATED', 'event', row.id);
      return send(201, row), true;
    }
  }
  if ((m = /^admin\/events\/([^/]+)(\/cancel)?$/.exec(path))) {
    const row = s.events.find((e) => e.id === m![1]);
    if (!row) return fail(404, 'NOT_FOUND'), true;
    if (m[2] && method === 'POST') {
      if (row.cancelledAt) return fail(409, 'EVENT_NOT_ACTIVE'), true;
      row.cancelledAt = now();
      row.cancelReason = body.reason;
      c.audit('EVENT_CANCELLED', 'event', row.id, body);
      return send(200, row), true;
    }
    if (!m[2] && method === 'PATCH') {
      if (body.published === false && row.publishedAt) return fail(409, 'EVENT_PUBLISHED'), true;
      const { published, neighborhoodId, ...rest } = body;
      Object.assign(row, rest);
      if (neighborhoodId !== undefined) row.neighborhood = hood(neighborhoodId);
      if (published && !row.publishedAt) row.publishedAt = now();
      c.audit('EVENT_UPDATED', 'event', row.id, body);
      return send(200, row), true;
    }
    if (!m[2] && method === 'DELETE') {
      if (row.publishedAt && !row.cancelledAt && Date.parse(row.startsAt) + 3 * 3600e3 > Date.now()) return fail(409, 'EVENT_PUBLISHED'), true;
      s.events = s.events.filter((e) => e !== row);
      c.audit('EVENT_DELETED', 'event', row.id);
      return send(204), true;
    }
  }

  // ── POI ──
  if (path === 'admin/poi') {
    if (method === 'GET') {
      const term = lower(q.get('q'));
      const cat = q.get('category');
      return send(200, page(s.poi.filter((p) => (!term || lower(`${p.name} ${p.address}`).includes(term)) && (!cat || p.category === cat)))), true;
    }
    if (method === 'POST') {
      if (badSource(body) || typeof body.lat !== 'number' || typeof body.lng !== 'number') return fail(400, 'VALIDATION_FAILED'), true;
      const row = { id: randomUUID(), kind: 'POI', active: true, ...body, neighborhood: hood(body.neighborhoodId) };
      delete row.neighborhoodId;
      s.poi.push(row);
      c.audit('POI_CREATED', 'poi', row.id);
      return send(201, row), true;
    }
  }
  if ((m = /^admin\/poi\/([^/]+)$/.exec(path))) {
    const row = s.poi.find((p) => p.id === m![1]);
    if (!row) return fail(404, 'NOT_FOUND'), true;
    if (method === 'PATCH') {
      const { neighborhoodId, ...rest } = body;
      Object.assign(row, rest);
      if (neighborhoodId !== undefined) row.neighborhood = hood(neighborhoodId);
      c.audit('POI_UPDATED', 'poi', row.id, body);
      return send(200, row), true;
    }
    if (method === 'DELETE') {
      s.poi = s.poi.filter((p) => p !== row);
      c.audit('POI_DELETED', 'poi', row.id);
      return send(204), true;
    }
  }

  // ── waste ──
  if (path === 'admin/waste-schedules') {
    if (method === 'GET') return send(200, s.wasteSchedules.filter((w) => !q.get('neighborhoodId') || w.neighborhood.id === q.get('neighborhoodId'))), true;
    if (method === 'POST') {
      if (badSource(body) || !hood(body.neighborhoodId)) return fail(400, 'VALIDATION_FAILED'), true;
      const row = { id: randomUUID(), ...body, neighborhood: hood(body.neighborhoodId) };
      delete row.neighborhoodId;
      s.wasteSchedules.push(row);
      c.audit('WASTE_SCHEDULE_CREATED', 'waste_schedule', row.id);
      return send(201, row), true;
    }
  }
  if ((m = /^admin\/waste-schedules\/([^/]+)$/.exec(path)) && method === 'PATCH') {
    const row = s.wasteSchedules.find((w) => w.id === m![1]);
    if (!row) return fail(404, 'NOT_FOUND'), true;
    if (badSource({ ...row, ...body }) || (body.neighborhoodId && !hood(body.neighborhoodId))) return fail(400, 'VALIDATION_FAILED'), true;
    const { neighborhoodId, ...rest } = body;
    Object.assign(row, rest);
    if (neighborhoodId) row.neighborhood = hood(neighborhoodId);
    c.audit('WASTE_SCHEDULE_UPDATED', 'waste_schedule', row.id, body);
    return send(200, row), true;
  }
  if ((m = /^admin\/waste-schedules\/([^/]+)$/.exec(path)) && method === 'DELETE') {
    const row = s.wasteSchedules.find((w) => w.id === m![1]);
    if (!row) return fail(404, 'NOT_FOUND'), true;
    s.wasteSchedules = s.wasteSchedules.filter((w) => w !== row);
    c.audit('WASTE_SCHEDULE_DELETED', 'waste_schedule', row.id);
    return send(204), true;
  }
  if (path === 'admin/waste-exceptions') {
    if (method === 'GET') return send(200, s.wasteExceptions), true;
    if (method === 'POST') {
      if (s.wasteExceptions.some((x) => x.date === body.date && (x.neighborhood?.id ?? null) === (body.neighborhoodId ?? null) && (x.type ?? null) === (body.type ?? null))) return fail(409, 'WASTE_EXCEPTION_EXISTS'), true;
      if (body.kind === 'MOVED' && !body.movedTo) return fail(400, 'VALIDATION_FAILED'), true;
      const row = { id: randomUUID(), movedTo: null, ...body, neighborhood: hood(body.neighborhoodId), type: body.type ?? null };
      delete row.neighborhoodId;
      s.wasteExceptions.push(row);
      c.audit('WASTE_EXCEPTION_CREATED', 'waste_exception', row.id);
      return send(201, row), true;
    }
  }
  // PATCH (K-116): same rules as create; CANCELLED drops the target day; 409 on another exception for the same day/scope.
  if ((m = /^admin\/waste-exceptions\/([^/]+)$/.exec(path)) && method === 'PATCH') {
    const row = s.wasteExceptions.find((w) => w.id === m![1]);
    if (!row) return fail(404, 'NOT_FOUND'), true;
    const next = {
      neighborhoodId: 'neighborhoodId' in body ? body.neighborhoodId : (row.neighborhood?.id ?? null),
      type: 'type' in body ? body.type : row.type,
      date: body.date ?? row.date,
      kind: body.kind ?? row.kind,
      movedTo: body.movedTo ?? row.movedTo,
      reason: body.reason ?? row.reason,
    };
    if (next.kind === 'CANCELLED') next.movedTo = null;
    if (next.kind === 'MOVED' && !next.movedTo) return fail(400, 'VALIDATION_FAILED'), true;
    if (s.wasteExceptions.some((x) => x !== row && x.date === next.date && (x.neighborhood?.id ?? null) === (next.neighborhoodId ?? null) && (x.type ?? null) === (next.type ?? null))) return fail(409, 'WASTE_EXCEPTION_EXISTS'), true;
    s.wasteExceptionPatches.push(body);
    Object.assign(row, { neighborhood: hood(next.neighborhoodId), type: next.type ?? null, date: next.date, kind: next.kind, movedTo: next.movedTo, reason: next.reason });
    c.audit('WASTE_EXCEPTION_UPDATED', 'waste_exception', row.id);
    return send(200, row), true;
  }
  if ((m = /^admin\/waste-exceptions\/([^/]+)$/.exec(path)) && method === 'DELETE') {
    const row = s.wasteExceptions.find((w) => w.id === m![1]);
    if (!row) return fail(404, 'NOT_FOUND'), true;
    s.wasteExceptions = s.wasteExceptions.filter((w) => w !== row);
    c.audit('WASTE_EXCEPTION_DELETED', 'waste_exception', row.id);
    return send(204), true;
  }

  // ── outages ──
  const outageStatus = (o: Row) => (o.resolvedAt ? 'RESOLVED' : Date.parse(o.startsAt) > Date.now() ? 'PLANNED' : o.endsAt && Date.parse(o.endsAt) < Date.now() ? 'ENDED' : 'ACTIVE');
  const outageView = (o: Row) => ({ ...o, status: outageStatus(o), districtWide: !o.neighborhoodIds.length });
  if (path === 'admin/outages') {
    if (method === 'GET') return send(200, page(s.outages.map(outageView).filter((o) => !q.get('status') || o.status === q.get('status')))), true;
    if (method === 'POST') {
      if (!body.title || !body.source || body.source.length < 3 || !body.startsAt) return fail(400, 'VALIDATION_FAILED'), true;
      const { requestPush, ...rest } = body;
      const row = { id: randomUUID(), providerPhone: null, affectedArea: null, endsAt: null, urgent: false, neighborhoodIds: [], resolvedAt: null, pushSentAt: null, pushRecipients: null, ...rest, pushRequestedAt: requestPush ? now() : null };
      s.outages.push(row);
      c.audit('OUTAGE_CREATED', 'outage', row.id);
      return send(201, outageView(row)), true;
    }
  }
  if ((m = /^admin\/outages\/([^/]+)(?:\/(resolve|push))?$/.exec(path))) {
    const row = s.outages.find((o) => o.id === m![1]);
    if (!row) return fail(404, 'NOT_FOUND'), true;
    const sub = m[2];
    if (!sub && method === 'GET') return send(200, outageView(row)), true;
    if (!sub && method === 'PATCH') {
      if (row.resolvedAt) return fail(409, 'OUTAGE_RESOLVED'), true;
      Object.assign(row, body);
      c.audit('OUTAGE_UPDATED', 'outage', row.id, body);
      return send(200, outageView(row)), true;
    }
    if (!sub && method === 'DELETE') {
      s.outages = s.outages.filter((o) => o !== row);
      c.audit('OUTAGE_DELETED', 'outage', row.id);
      return send(204), true;
    }
    if (sub === 'resolve' && method === 'POST') {
      row.resolvedAt = now();
      c.audit('OUTAGE_RESOLVED', 'outage', row.id);
      return send(200, outageView(row)), true;
    }
    if (sub === 'push' && method === 'POST') {
      if (row.pushSentAt) return fail(409, 'OUTAGE_PUSH_SENT'), true;
      row.pushRequestedAt = now();
      c.audit('OUTAGE_PUSH_REQUESTED', 'outage', row.id);
      return send(200, outageView(row)), true;
    }
    if (sub === 'push' && method === 'DELETE') {
      if (row.pushSentAt) return fail(409, 'OUTAGE_PUSH_SENT'), true;
      row.pushRequestedAt = null;
      c.audit('OUTAGE_PUSH_WITHDRAWN', 'outage', row.id);
      return send(200, outageView(row)), true;
    }
  }

  // ── surveys ──
  const surveyView = (sv: Row) => ({ ...sv, status: Date.parse(sv.opensAt) > Date.now() ? 'UPCOMING' : Date.parse(sv.closesAt) > Date.now() ? 'OPEN' : 'CLOSED', ballots: s.results[sv.id]?.ballots ?? 0 });
  if (path === 'admin/surveys') {
    if (method === 'GET') return send(200, s.surveys.map(surveyView)), true;
    if (method === 'POST') {
      if (!body.title || !Array.isArray(body.questions) || !body.questions.length) return fail(400, 'VALIDATION_FAILED'), true;
      const row = {
        id: randomUUID(),
        publishedAt: null,
        ...body,
        neighborhoodIds: body.neighborhoodIds ?? [],
        questions: body.questions.map((qq: any) => ({ id: randomUUID(), maxChoices: qq.maxChoices ?? null, required: qq.required ?? true, ...qq, options: qq.options.map((t: string) => ({ id: randomUUID(), text: t })) })),
      };
      s.surveys.push(row);
      c.audit('SURVEY_CREATED', 'survey', row.id);
      return send(201, surveyView(row)), true;
    }
  }
  if ((m = /^admin\/surveys\/([^/]+)(?:\/(results|publish|close))?$/.exec(path))) {
    const row = s.surveys.find((x) => x.id === m![1]);
    if (!row) return fail(404, 'NOT_FOUND'), true;
    const sub = m[2];
    if (sub === 'results' && method === 'GET') return send(200, s.results[row.id] ?? { surveyId: row.id, ballots: 0, questions: [] }), true;
    if (sub === 'publish' && method === 'POST') {
      row.publishedAt = now();
      c.audit('SURVEY_PUBLISHED', 'survey', row.id);
      return send(200, surveyView(row)), true;
    }
    if (sub === 'close' && method === 'POST') {
      row.closesAt = now();
      c.audit('SURVEY_CLOSED', 'survey', row.id);
      return send(200, surveyView(row)), true;
    }
    if (!sub && method === 'PATCH') {
      if (row.publishedAt && Object.keys(body).some((k) => !['title', 'description', 'closesAt', 'resultsPublic'].includes(k))) return fail(409, 'SURVEY_PUBLISHED'), true;
      Object.assign(row, body);
      c.audit('SURVEY_UPDATED', 'survey', row.id, body);
      return send(200, surveyView(row)), true;
    }
    if (!sub && method === 'DELETE') {
      if (row.publishedAt && Date.parse(row.closesAt) > Date.now()) return fail(409, 'SURVEY_PUBLISHED'), true;
      s.surveys = s.surveys.filter((x) => x !== row);
      c.audit('SURVEY_DELETED', 'survey', row.id);
      return send(204), true;
    }
  }
  return false;
}
