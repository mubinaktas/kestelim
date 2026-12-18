import 'server-only';
import { adminGet } from './me.ts';

export type Option = { id: string; name: string };

/**
 * A supporting list (filter options, templates). `ok: false` means it could not be read: the page still renders with an
 * empty list but must say so (PartialDataNotice), so staff do not mistake a failed request for "there are none".
 */
export type Loaded<T> = { items: T[]; ok: boolean };
const FAILED = { items: [], ok: false } as const satisfies Loaded<never>;

/** Categories for filters (public `GET /complaint-categories`; redirect-only categories included, they still have old records). */
export async function loadCategories(): Promise<Loaded<Option>> {
  const res = await adminGet<{ categories: Option[] }>('complaint-categories');
  return res.ok && Array.isArray(res.data?.categories) ? { items: res.data.categories.map((c) => ({ id: c.id, name: c.name })), ok: true } : FAILED;
}

/** Neighbourhoods for filters (public `GET /neighborhoods`). */
export async function loadNeighborhoods(): Promise<Loaded<Option>> {
  const res = await adminGet<Option[]>('neighborhoods');
  return res.ok && Array.isArray(res.data) ? { items: res.data.map((n) => ({ id: n.id, name: n.name })), ok: true } : FAILED;
}

export type ReplyTemplate = { id: string; title: string; body: string; unitId: string | null; categoryId: string | null; active: boolean };

export async function loadTemplates(categoryId?: string): Promise<Loaded<ReplyTemplate>> {
  const res = await adminGet<ReplyTemplate[]>('admin/complaint-reply-templates', { categoryId });
  return res.ok && Array.isArray(res.data) ? { items: res.data.filter((t) => t.active !== false), ok: true } : FAILED;
}

export type CategoryDetail = Option & { acceptsSubmissions: boolean; redirect: { agency: string | null; phone: string | null; note: string | null } | null };

export async function loadCategoryDetails(): Promise<Loaded<CategoryDetail>> {
  const res = await adminGet<{ categories: CategoryDetail[] }>('complaint-categories');
  return res.ok && Array.isArray(res.data?.categories) ? { items: res.data.categories, ok: true } : FAILED;
}
