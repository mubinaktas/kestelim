import 'server-only';
import { adminGet } from './me.ts';

export type Option = { id: string; name: string };

/** Categories for filters (public `GET /complaint-categories`; redirect-only categories included, they still have old records). */
export async function loadCategories(): Promise<Option[]> {
  const res = await adminGet<{ categories: Option[] }>('complaint-categories');
  return res.ok && Array.isArray(res.data?.categories) ? res.data.categories.map((c) => ({ id: c.id, name: c.name })) : [];
}

/** Neighbourhoods for filters (public `GET /neighborhoods`). */
export async function loadNeighborhoods(): Promise<Option[]> {
  const res = await adminGet<Option[]>('neighborhoods');
  return res.ok && Array.isArray(res.data) ? res.data.map((n) => ({ id: n.id, name: n.name })) : [];
}

export type ReplyTemplate = { id: string; title: string; body: string; unitId: string | null; categoryId: string | null; active: boolean };

export async function loadTemplates(categoryId?: string): Promise<ReplyTemplate[]> {
  const res = await adminGet<ReplyTemplate[]>('admin/complaint-reply-templates', { categoryId });
  return res.ok && Array.isArray(res.data) ? res.data.filter((t) => t.active !== false) : [];
}

export type CategoryDetail = Option & { acceptsSubmissions: boolean; redirect: { agency: string | null; phone: string | null; note: string | null } | null };

export async function loadCategoryDetails(): Promise<CategoryDetail[]> {
  const res = await adminGet<{ categories: CategoryDetail[] }>('complaint-categories');
  return res.ok && Array.isArray(res.data?.categories) ? res.data.categories : [];
}
