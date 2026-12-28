import { randomUUID } from 'node:crypto';
import type { AppContentItem } from '../src/lib/content/app-content.ts';
import { checkAppContent } from '../src/lib/content/app-content.ts';
import type { Ctx } from './fake-content.ts';

/** `/admin/app-content` of apps/api (K-276) for the panel e2e tests. */
export type AppContentState = { items: AppContentItem[] };
export const newAppContentState = (): AppContentState => ({ items: [] });

export function handleAppContent(s: AppContentState, c: Ctx): boolean {
  const { method, path, body, send, fail, query: q } = c;
  if (path === 'admin/app-content' && method === 'GET') {
    const term = (q.get('q') ?? '').toLocaleLowerCase('tr');
    const hits = s.items
      .filter((i) => (!q.get('section') || i.section === q.get('section')) && (!term || `${i.title} ${i.body} ${i.place} ${i.keywords}`.toLocaleLowerCase('tr').includes(term)))
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const offset = Number(q.get('offset') ?? 0);
    const sections = [...new Set(s.items.map((i) => i.section))].map((section) => {
      const own = s.items.filter((i) => i.section === section);
      return { section, total: own.length, hidden: own.filter((i) => !i.active).length };
    });
    return send(200, { total: hits.length, items: hits.slice(offset, offset + Number(q.get('limit') ?? 100)), sections }), true;
  }
  if (path === 'admin/app-content' && method === 'POST') {
    if (!body.source || !body.sourceCheckedOn || checkAppContent({ ...body, imageUrl: body.imageUrl ?? '', links: body.links ?? '', startsOn: body.startsOn ?? '', endsOn: body.endsOn ?? '' })) return fail(400, 'VALIDATION_FAILED'), true;
    const last = Math.max(0, ...s.items.filter((i) => i.section === body.section).map((i) => i.sortOrder));
    const row: AppContentItem = { id: randomUUID(), key: null, active: true, sortOrder: last + 10, ...body };
    s.items.push(row);
    c.audit('APP_CONTENT_CREATED', 'app_content', row.id);
    return send(201, row), true;
  }
  const m = /^admin\/app-content\/([^/]+)$/.exec(path);
  if (!m) return false;
  const row = s.items.find((i) => i.id === m[1]);
  if (!row) return fail(404, 'NOT_FOUND'), true;
  if (method === 'PATCH') {
    Object.assign(row, body);
    c.audit('APP_CONTENT_UPDATED', 'app_content', row.id, body);
    return send(200, row), true;
  }
  if (method === 'DELETE') {
    s.items = s.items.filter((i) => i !== row);
    c.audit('APP_CONTENT_DELETED', 'app_content', row.id);
    return send(204), true;
  }
  return false;
}
