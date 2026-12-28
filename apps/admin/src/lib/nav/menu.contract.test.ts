/**
 * Contract between the panel's role gates and the API's `@StaffAuth` lists (K-071): read from apps/api/src, so a role
 * change on either side that would show someone a screen (or a button) answering 403 fails here first. The panel may
 * be narrower than the API (a role the API allows but whose screen lives elsewhere), never wider.
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { canSeeSummary } from '../dashboard/summary.ts';
import { readApiRoutes } from './api-routes.ts';
import { audiencesFor } from '../notifications/campaigns.ts';
import { canAccess, canEditUnits, canManageAppointments, canManageComplaints, MENU, type MenuKey, ROLES } from './menu.ts';

const apiSrc = join(import.meta.dirname, '../../../../api/src');
const routes = readApiRoutes(apiSrc);

/** Every admin endpoint each screen calls (page load and its buttons), as `METHOD path` with the API's :params. */
const SCREEN_ENDPOINTS: Record<MenuKey, readonly string[]> = {
  home: [], // GET admin/dashboard/summary is gated separately (canSeeSummary), see below
  appointments: [
    'GET admin/units',
    'GET admin/units/:unitId/services',
    'GET admin/units/:unitId/appointments',
    'POST admin/appointments/check-in',
    'POST admin/appointments/:id/no-show',
    'POST admin/appointments/:id/cancel',
    'POST admin/appointments',
  ],
  complaints: [
    'GET admin/complaints',
    'GET admin/complaints/:id',
    'POST admin/complaints',
    'POST admin/complaints/:id/status',
    'POST admin/complaints/:id/replies',
    'POST admin/complaints/:id/notes',
    'POST admin/complaints/:id/assign',
    'POST admin/complaints/:id/photos',
    'GET admin/complaint-reply-templates',
    'GET admin/complaint-reports/summary',
    'GET admin/complaint-reports/export.csv',
  ],
  library: [
    'GET admin/units',
    'GET admin/library/units/:unitId/reservations',
    'GET admin/library/units/:unitId/resources',
    'POST admin/library/units/:unitId/resources',
    'PATCH admin/library/resources/:id',
    'GET admin/library/units/:unitId/rules',
    'PUT admin/library/units/:unitId/rules',
    'POST admin/library/check-in',
    'GET admin/library/units/:unitId/events',
    'POST admin/library/units/:unitId/events',
    'GET admin/library/events/:id',
    'GET admin/library/events/:id/registrations',
    'PATCH admin/library/events/:id',
    'POST admin/library/events/:id/cancel',
    'POST admin/library/events/check-in',
  ],
  // The neighbourhood list (district audiences) is requested only for some roles; see the role-conditional test below.
  notifications: ['GET admin/notifications', 'POST admin/notifications/preview', 'POST admin/notifications', 'POST admin/notifications/:id/cancel'],
  // The complaint satisfaction block is requested only for roles that see complaints; see below.
  reports: ['GET admin/units', 'GET admin/appointment-reports/summary', 'GET admin/appointment-reports/export.xlsx', 'GET admin/appointment-reports/export.csv', 'GET admin/satisfaction/trend'],
  pharmacies: ['GET admin/pharmacies', 'POST admin/pharmacies', 'PATCH admin/pharmacies/:id', 'GET admin/pharmacy-shifts', 'POST admin/pharmacy-shifts', 'PATCH admin/pharmacy-shifts/:id', 'DELETE admin/pharmacy-shifts/:id'],
  markets: ['GET admin/markets', 'POST admin/markets', 'PATCH admin/markets/:id', 'POST admin/markets/:id/schedule', 'POST admin/markets/:id/exceptions', 'PATCH admin/market-schedules/:id', 'DELETE admin/market-schedules/:id', 'PATCH admin/market-exceptions/:id', 'DELETE admin/market-exceptions/:id', 'GET admin/neighborhoods'],
  announcements: ['GET admin/announcements', 'POST admin/announcements', 'PATCH admin/announcements/:id'],
  contacts: ['GET admin/emergency-contacts', 'POST admin/emergency-contacts', 'PATCH admin/emergency-contacts/:id'],
  neighborhoods: ['GET admin/neighborhoods', 'POST admin/neighborhoods', 'PATCH admin/neighborhoods/:id'],
  gallery: ['GET admin/gallery', 'PATCH admin/gallery/:id'],
  events: ['GET admin/events', 'POST admin/events', 'PATCH admin/events/:id', 'POST admin/events/:id/cancel'],
  appContent: ['GET admin/app-content', 'POST admin/app-content', 'PATCH admin/app-content/:id', 'DELETE admin/app-content/:id'],
  poi: ['GET admin/poi', 'POST admin/poi', 'PATCH admin/poi/:id'],
  waste: ['GET admin/waste-schedules', 'POST admin/waste-schedules', 'PATCH admin/waste-schedules/:id', 'DELETE admin/waste-schedules/:id', 'GET admin/waste-exceptions', 'POST admin/waste-exceptions', 'PATCH admin/waste-exceptions/:id', 'DELETE admin/waste-exceptions/:id', 'GET admin/neighborhoods'],
  outages: ['GET admin/outages', 'POST admin/outages', 'PATCH admin/outages/:id'],
  lostFound: ['GET admin/lost-found', 'GET admin/neighborhoods', 'POST admin/lost-found/:id/approve', 'POST admin/lost-found/:id/reject', 'POST admin/lost-found/:id/remove', 'POST admin/lost-found/:id/dismiss-reports'],
  surveys: ['GET admin/surveys', 'POST admin/surveys', 'PATCH admin/surveys/:id', 'POST admin/surveys/:id/publish', 'POST admin/surveys/:id/close', 'GET admin/surveys/:id/results'],
  staff: ['GET admin/staff', 'POST admin/staff', 'PATCH admin/staff/:userId', 'POST admin/staff/:userId/reset-password', 'POST admin/staff/:userId/reset-2fa', 'POST admin/staff/:userId/unlock', 'GET admin/units'],
  audit: ['GET admin/audit-logs'],
  account: ['GET admin/auth/me', 'POST admin/auth/password', 'POST admin/auth/totp/recovery-codes'],
};

/**
 * Deliberate narrowings (the API allows the role, the panel does not show the screen). Each needs a reason; any other
 * difference is caught by the "panel never narrower without a reason" test so menus do not silently lose people.
 */
const NARROWER: Partial<Record<MenuKey, Record<string, string>>> = {
  appointments: { LIBRARY_STAFF: 'library staff work from the library screen (K-078); the desk endpoints also serve them there' },
  staff: { UNIT_MANAGER: 'GET admin/staff gives a unit manager only their own unit team (K-122, a narrower response shape for pickers), not account management' },
};

function rolesOf(endpoint: string): readonly string[] {
  const roles = routes.get(endpoint);
  assert.ok(roles, `API has no @StaffAuth route "${endpoint}" (renamed? role decorator missing?)`);
  return roles;
}

test('the API sources are there and readable', () => {
  assert.ok(existsSync(apiSrc), apiSrc);
  assert.ok(routes.size > 50, `only ${routes.size} routes read`);
});

test('every screen: each role in the menu is accepted by every endpoint the screen calls', () => {
  for (const item of MENU) {
    for (const endpoint of SCREEN_ENDPOINTS[item.key]) {
      const allowed = rolesOf(endpoint);
      const extra = item.roles.filter((r) => !allowed.includes(r));
      assert.deepEqual(extra, [], `menu "${item.key}" shows roles ${extra.join(', ')} but ${endpoint} accepts only ${allowed.join(', ')}`);
    }
  }
});

test('panel never narrower than the API without a written reason', () => {
  for (const item of MENU) {
    const eps = SCREEN_ENDPOINTS[item.key].filter((e) => e.startsWith('GET ') && !e.startsWith('GET admin/auth/') && e !== 'GET admin/units');
    if (!eps.length) continue;
    // Roles that could load the whole screen: accepted by all of its reads.
    const couldUse = ROLES.filter((r) => eps.every((e) => rolesOf(e).includes(r)));
    const missing = couldUse.filter((r) => !item.roles.includes(r) && !NARROWER[item.key]?.[r]);
    assert.deepEqual(missing, [], `menu "${item.key}" hides ${missing.join(', ')} although the API allows them`);
  }
});

test('role-conditional requests: made only for roles the API accepts', () => {
  // Notification centre: the neighbourhood list is loaded only for roles that may target neighbourhoods.
  const hoods = rolesOf('GET admin/neighborhoods');
  for (const r of ROLES.filter((x) => canAccess(x, 'notifications') && audiencesFor(x).includes('NEIGHBORHOODS'))) assert.ok(hoods.includes(r), `notifications loads neighbourhoods for ${r}`);
  // Unit-appointment audiences pick a unit from GET admin/units.
  const units = rolesOf('GET admin/units');
  for (const r of ROLES.filter((x) => canAccess(x, 'notifications') && audiencesFor(x).includes('UNIT_APPOINTMENTS'))) assert.ok(units.includes(r), `notifications loads units for ${r}`);
  // Reports: complaint satisfaction only for roles that see complaints.
  const sat = rolesOf('GET admin/complaint-reports/summary');
  for (const r of ROLES.filter((x) => canAccess(x, 'reports') && canAccess(x, 'complaints'))) assert.ok(sat.includes(r), `reports loads complaint satisfaction for ${r}`);
});

test('home summary: requested only for roles the API accepts, and for all of them', () => {
  const allowed = rolesOf('GET admin/dashboard/summary');
  assert.deepEqual(ROLES.filter(canSeeSummary).sort(), [...allowed].sort());
});

test('manager and administrator gates match the stricter endpoints', () => {
  const managersOnly = ['POST admin/units/:unitId/services', 'PATCH admin/services/:id', 'PUT admin/services/:id/templates', 'POST admin/services/:id/slots/generate', 'POST admin/slot-exceptions', 'DELETE admin/slot-exceptions/:id'];
  for (const e of managersOnly) assert.deepEqual([...rolesOf(e)].sort(), ROLES.filter(canManageAppointments).sort(), e);
  for (const e of ['POST admin/units', 'PATCH admin/units/:unitId']) assert.deepEqual([...rolesOf(e)].sort(), ROLES.filter(canEditUnits).sort(), e);
  for (const e of ['POST admin/complaint-reply-templates', 'PATCH admin/complaint-reply-templates/:id']) {
    assert.deepEqual([...rolesOf(e)].sort(), ROLES.filter(canManageComplaints).sort(), e);
  }
});

test('no panel role is unknown to the API', () => {
  const apiRoles = new Set([...routes.values()].flat());
  for (const r of ROLES) assert.ok(apiRoles.has(r), r);
});
