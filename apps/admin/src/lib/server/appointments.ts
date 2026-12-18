import 'server-only';
import type { ApiError } from '../api/errors.ts';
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

/** Services of a unit; `ok` is false when the list could not be read (not the same as "no services"). */
export async function loadServices(unitId: string): Promise<{ services: AdminService[]; ok: boolean }> {
  const res = await adminGet<AdminService[]>(`admin/units/${encodeURIComponent(unitId)}/services`);
  return res.ok && Array.isArray(res.data) ? { services: res.data, ok: true } : { services: [], ok: false };
}

/**
 * One service (`GET /admin/services/{id}`, K-109). `service: null, error: null` means it is missing or belongs to a unit
 * outside the caller's scope (404/400); any other failure comes back as `error` so the page does not say "not found".
 */
export async function loadService(id: string): Promise<{ service: AdminService | null; error: ApiError | null }> {
  const res = await adminGet<AdminService>(`admin/services/${encodeURIComponent(id)}`);
  if (res.ok && res.data && typeof res.data === 'object') return { service: res.data, error: null };
  if (!res.ok && res.status !== 404 && res.status !== 400) return { service: null, error: res.error };
  return { service: null, error: null };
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
