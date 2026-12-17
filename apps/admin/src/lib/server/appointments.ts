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

/** One service (`GET /admin/services/{id}`, K-109); null when it is missing or belongs to a unit outside the caller's scope. */
export async function loadService(id: string): Promise<AdminService | null> {
  const res = await adminGet<AdminService>(`admin/services/${encodeURIComponent(id)}`);
  return res.ok && res.data && typeof res.data === 'object' ? res.data : null;
}

/** Closure row from GET /admin/units/{unitId}/slot-exceptions (K-109). */
export type AdminClosure = { id: string; unitId: string; serviceId: string | null; startsAt: string; endsAt: string; reason: string; createdAt: string };

/** Closures that have not ended yet, oldest first; `ok` is false when the list could not be read. */
export async function loadClosures(unitId: string): Promise<{ closures: AdminClosure[]; ok: boolean }> {
  const res = await adminGet<AdminClosure[]>(`admin/units/${encodeURIComponent(unitId)}/slot-exceptions`);
  return res.ok && Array.isArray(res.data) ? { closures: res.data, ok: true } : { closures: [], ok: false };
}

/** Unit row from GET /admin/units (Prisma `Unit` + counts; scoped on the API). */
export type AdminUnit = {
  id: string;
  name: string;
  description: string | null;
  address: string | null;
  phone: string | null;
  lat: number | null;
  lng: number | null;
  active: boolean;
  source: string | null;
  sourceCheckedAt: string | null;
  _count?: { services: number; staff: number };
};

export async function loadUnitDetails(): Promise<{ units: AdminUnit[]; ok: boolean }> {
  const res = await adminGet<AdminUnit[]>('admin/units');
  return res.ok && Array.isArray(res.data) ? { units: res.data, ok: true } : { units: [], ok: false };
}
