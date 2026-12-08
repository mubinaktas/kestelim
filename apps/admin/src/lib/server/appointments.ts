import 'server-only';
import { adminGet } from './me.ts';
import { loadUnits, type UnitOption } from './units.ts';

/** Service row from GET /admin/units/{unitId}/services (Prisma `Service` + templates). */
export type AdminService = {
  id: string;
  unitId: string;
  name: string;
  description: string | null;
  requiredDocuments: string[];
  durationMinutes: number;
  requiresAppointment: boolean;
  bookingRules: Record<string, unknown>;
  active: boolean;
  templates: Array<{ id: string; weekday: number; startMinute: number; endMinute: number; slotMinutes: number; capacity: number; activeFrom: string; activeTo: string | null }>;
};

/** Units in scope + the selected one (query `unit`, else the first). */
export async function unitContext(requested: string): Promise<{ units: UnitOption[]; unitId: string | null; ok: boolean }> {
  const { units, ok } = await loadUnits();
  const unitId = units.some((u) => u.id === requested) ? requested : (units[0]?.id ?? null);
  return { units, unitId, ok };
}

export async function loadServices(unitId: string): Promise<AdminService[]> {
  const res = await adminGet<AdminService[]>(`admin/units/${encodeURIComponent(unitId)}/services`);
  return res.ok && Array.isArray(res.data) ? res.data : [];
}
