import 'server-only';
import { adminGet } from './me.ts';

export type UnitOption = { id: string; name: string };

/** Units visible to the caller (`GET /admin/units`, scoped on the API). Empty list when unavailable. */
export async function loadUnits(): Promise<{ units: UnitOption[]; ok: boolean }> {
  const res = await adminGet<Array<{ id: string; name: string }>>('admin/units');
  if (!res.ok || !Array.isArray(res.data)) return { units: [], ok: false };
  return { units: res.data.map((u) => ({ id: u.id, name: u.name })), ok: true };
}
