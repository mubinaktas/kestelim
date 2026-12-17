import 'reflect-metadata';
import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { AUTH_REQUIREMENT, AuthRequirement } from './auth.decorators';

/**
 * Authorization inventory (CLAUDE.md §2, §10.2): every HTTP route of every controller is found
 * by scanning the source tree, so a new route cannot ship without a deliberate decision.
 *
 *  - Public routes must be listed below by hand (and the list must not go stale).
 *  - Everything under /admin is staff-only; everything else that needs a login is citizen-only.
 *  - A staff route with a :unitId param must enforce the unit scope on it in the guard.
 *  - A staff route open to any staff role must be listed below by hand.
 *
 * Record-level checks (A cannot see B's record, unit A cannot touch unit B's case) live in
 * the services and are covered by idor.int.spec.ts and the module specs.
 */

/** Routes anyone may call without a token. */
const PUBLIC_ROUTES = [
  'GET /health',
  'GET /health/ready',
  // Prometheus scrape: bearer METRICS_TOKEN checked in the controller, 404 otherwise (K-102).
  'GET /metrics',
  // Citizen sign-in (rate limited in the service, K-0xx).
  'POST /auth/otp/request',
  'POST /auth/otp/verify',
  'POST /auth/refresh',
  'POST /auth/logout',
  // Panel sign-in steps before a staff access token exists (challenge tokens, K-070).
  'POST /admin/auth/login',
  'POST /admin/auth/totp/setup',
  'POST /admin/auth/totp/activate',
  'POST /admin/auth/totp/verify',
  'POST /admin/auth/refresh',
  'POST /admin/auth/logout',
  // Public information (GUEST role, CLAUDE.md §2).
  'GET /app-config',
  'GET /home',
  'GET /pharmacies/duty',
  'GET /pharmacies/:id',
  'GET /markets/today',
  'GET /markets/schedule',
  'GET /announcements',
  'GET /announcements/:id',
  'GET /emergency-contacts',
  'GET /neighborhoods',
  'GET /gallery',
  // District events (K-083): published events are guest-readable (CLAUDE.md §2 GUEST); reminders need sign-in.
  'GET /events',
  'GET /events/:id',
  'GET /events/:id/calendar.ics',
  // Faz 4 local info, guest-readable like markets and pharmacies: map/POI (K-084), waste-collection days (K-085),
  // outage notices (K-086). Surveys (K-087): list, detail and results of closed surveys; voting needs sign-in.
  'GET /poi',
  'GET /poi/:id',
  'GET /waste-collection',
  'GET /outages',
  'GET /outages/:id',
  'GET /surveys',
  'GET /surveys/:id',
  'GET /surveys/:id/results',
  // Lost & found (K-088): list and detail are guest-readable (no phone numbers); the phone, posting and closing need sign-in.
  'GET /lost-found',
  'GET /lost-found/:id',
  // Photo contest (K-089): contests and the approved voting gallery are guest-readable; results only once staff published them; submitting, voting and withdrawing need sign-in.
  'GET /photo-contests',
  'GET /photo-contests/:id',
  'GET /photo-contests/:id/entries',
  'GET /photo-contests/:id/results',
  // Local business directory (K-120): guest-readable like the other local information.
  'GET /directory/categories',
  'GET /directory/businesses',
  'GET /directory/businesses/:id',
  // Obituary notices (K-121): guest-readable, but the list is empty and the detail 404 unless the municipality's approval switched the feature on.
  'GET /obituaries',
  'GET /obituaries/:id',
  'GET /complaint-categories',
  'GET /units',
  'GET /units/:id/services',
  'GET /services/:id',
  'GET /services/:id/slots',
  'GET /library/units/:unitId/resources',
  'GET /library/units/:unitId/availability',
  'GET /library/units/:unitId/occupancy',
];

/**
 * Public routes reviewed on branches that are not on main yet: allowed when present, not
 * required (so merging them does not break this test). Move to PUBLIC_ROUTES once merged.
 */
const PENDING_PUBLIC_ROUTES = [
  // feat/library-events (K-037): event listing and detail, like the rest of /library.
  'GET /library/units/:unitId/events',
  'GET /library/events/:id',
  // feat/library-rules-public (K-108): booking rules summary, no personal data.
  'GET /library/units/:unitId/rules',
];

/** Staff routes open to every staff role: the caller's own panel account. */
const ANY_STAFF_ROUTES = ['GET /admin/auth/me', 'POST /admin/auth/password', 'POST /admin/auth/totp/recovery-codes'];

interface Route {
  key: string;
  file: string;
  requirement: AuthRequirement | undefined;
}

const SRC = path.resolve(__dirname, '..');

function controllerFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return name === 'generated' ? [] : controllerFiles(full);
    return /\.controllers?\.ts$/.test(name) ? [full] : [];
  });
}

function join(...parts: (string | undefined)[]): string {
  const p = parts
    .flatMap((x) => (x ?? '').split('/'))
    .filter(Boolean)
    .join('/');
  return `/${p}`;
}

function discoverRoutes(): Route[] {
  const routes: Route[] = [];
  for (const file of controllerFiles(SRC)) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require(file) as Record<string, unknown>;
    for (const exported of Object.values(mod)) {
      if (typeof exported !== 'function') continue;
      const ctrlPath = Reflect.getMetadata(PATH_METADATA, exported) as string | string[] | undefined;
      if (ctrlPath === undefined) continue;
      const prefixes = Array.isArray(ctrlPath) ? ctrlPath : [ctrlPath];
      const proto = (exported as { prototype: object }).prototype;
      for (const name of Object.getOwnPropertyNames(proto)) {
        const handler = (proto as Record<string, unknown>)[name];
        if (name === 'constructor' || typeof handler !== 'function') continue;
        const method = Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod | undefined;
        const routePath = Reflect.getMetadata(PATH_METADATA, handler) as string | string[] | undefined;
        if (method === undefined || routePath === undefined) continue;
        const requirement =
          (Reflect.getMetadata(AUTH_REQUIREMENT, handler) as AuthRequirement | undefined) ??
          (Reflect.getMetadata(AUTH_REQUIREMENT, exported) as AuthRequirement | undefined);
        for (const prefix of prefixes) {
          for (const p of Array.isArray(routePath) ? routePath : [routePath]) {
            routes.push({ key: `${RequestMethod[method]} ${join(prefix, p)}`, file: path.relative(SRC, file), requirement });
          }
        }
      }
    }
  }
  return routes;
}

describe('Route authorization inventory', () => {
  const routes = discoverRoutes();
  const byKey = (keys: string[]) => routes.filter((r) => keys.includes(r.key));

  it('finds the controllers (sanity)', () => {
    expect(routes.length).toBeGreaterThan(90);
    expect(new Set(routes.map((r) => r.key)).size).toBe(routes.length);
  });

  it('every public route is on the reviewed list, and the list is not stale', () => {
    const publicKeys = routes
      .filter((r) => !r.requirement && !PENDING_PUBLIC_ROUTES.includes(r.key))
      .map((r) => r.key)
      .sort();
    expect(publicKeys).toEqual([...PUBLIC_ROUTES].sort());
  });

  it('only reads and sign-in steps are public', () => {
    for (const r of routes.filter((x) => !x.requirement)) {
      const ok = r.key.startsWith('GET ') || /^POST \/(admin\/)?auth\//.test(r.key);
      expect({ route: r.key, ok }).toEqual({ route: r.key, ok: true });
    }
  });

  it('/admin routes take staff tokens only; other routes take citizen tokens only', () => {
    for (const r of routes.filter((x) => x.requirement)) {
      const expected = /^[A-Z]+ \/admin\//.test(r.key) ? 'staff' : 'citizen';
      expect({ route: r.key, audience: r.requirement!.audience }).toEqual({ route: r.key, audience: expected });
    }
  });

  it('staff routes with a :unitId param enforce the unit scope in the guard', () => {
    for (const r of routes.filter((x) => x.requirement?.audience === 'staff' && x.key.includes('/:unitId'))) {
      expect({ route: r.key, unitParam: r.requirement!.unitParam }).toEqual({ route: r.key, unitParam: 'unitId' });
    }
  });

  it('staff routes name their roles, except the caller’s own account routes', () => {
    const open = routes
      .filter((r) => r.requirement?.audience === 'staff' && r.requirement.roles.length === 0)
      .map((r) => r.key)
      .sort();
    expect(open).toEqual([...ANY_STAFF_ROUTES].sort());
    expect(byKey(ANY_STAFF_ROUTES)).toHaveLength(ANY_STAFF_ROUTES.length);
  });

  it('no citizen role leaks into a staff route', () => {
    for (const r of routes.filter((x) => x.requirement?.audience === 'staff')) {
      expect({ route: r.key, citizen: r.requirement!.roles.includes('CITIZEN') }).toEqual({ route: r.key, citizen: false });
    }
  });
});
