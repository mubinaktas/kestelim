import { Controller, Get, INestApplication, Post } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApp } from '../app.setup';
import { CitizenAuth } from '../authz/auth.decorators';
import { AuthGuard } from '../authz/auth.guard';
import { InMemoryPrincipalRepository, PrincipalRepository } from '../authz/principal.repository';
import { signTestToken, testJwt } from '../authz/testing';
import { FakeClock } from '../auth/testing/in-memory-repositories';
import { RateLimiter } from '../rate-limit/rate-limiter';
import { USER_LIMITS, USER_RATE_LIMIT, UserRateLimit, UserRateLimitRule } from '../rate-limit/user-rate-limit';
import { discoverRoutes } from '../testing/routes';

/**
 * HTTP policy audit (docs/KARARLAR.md K-171), the companion of the authorization inventory (K-100):
 * caching, write brakes and per-account limits must be consistent across every controller, and a
 * new route cannot ship without a deliberate decision here.
 */

/**
 * Every write a citizen (or an anonymous caller) can make, and what stops one account or one script
 * from flooding it. Staff writes are not listed: password + TOTP accounts, every change audited (K-030).
 */
const WRITE_BRAKES: Record<string, string> = {
  // Sign-in (anonymous)
  'POST /auth/otp/request': 'phone + IP window in Redis (K-125), SMS cost guard',
  'POST /auth/otp/verify': '5 attempts per code, code expires in 5 min (§5.1)',
  'POST /auth/refresh': '256-bit opaque token; reuse revokes the family (K-007)',
  'POST /auth/logout': '256-bit opaque token',
  'POST /admin/auth/login': 'IP window (K-125) + per-account lock after 5 failures (K-030)',
  'POST /admin/auth/totp/setup': 'signed challenge (password already proven) + account lock (K-170)',
  'POST /admin/auth/totp/activate': 'signed challenge + account lock (K-170)',
  'POST /admin/auth/totp/verify': 'signed challenge + account lock',
  'POST /admin/auth/refresh': '256-bit opaque token; reuse revokes the family',
  'POST /admin/auth/logout': '256-bit opaque token',
  // Account
  'PATCH /me': 'single row of the caller',
  'POST /me/kvkk-consent': 'single row of the caller',
  'PUT /me/notification-settings': 'single row of the caller',
  'POST /devices': `per-account limit ${USER_LIMITS.deviceRegistration.limit}/h (K-171) + upsert per installation`,
  'DELETE /me': 'single row of the caller',
  'POST /auth/logout-all': 'revokes the caller’s own tokens',
  // Appointments and library
  'POST /appointments': 'Idempotency-Key + active/day/no-show rules (K-031)',
  'POST /appointments/:id/cancel': 'own record, state machine',
  'POST /appointments/:id/reschedule': 'own record + booking rules',
  'POST /appointments/:id/rate': 'once per visit (K-115)',
  'POST /library/reservations': 'daily minutes + overlap + no-show block (K-033)',
  'POST /library/reservations/:id/release': 'own record, state machine',
  'POST /library/reservations/:id/rate': 'once per visit (K-115)',
  'POST /library/events/:id/registrations': 'one registration per event and person (K-037)',
  'POST /library/event-registrations/:id/cancel': 'own record, state machine',
  // Complaints
  'POST /complaints': 'Idempotency-Key + complaints per day (COMPLAINT_RATE_LIMITED, K-041)',
  'POST /complaints/guest': 'IP window before the upload, 20 MB in all, 10 a day per telephone, X-Report-Key (K-279)',
  'POST /complaints/precheck': 'pure text check, no database or storage work',
  'POST /complaints/:id/photos': '5 photos per complaint + 8 MB per file (K-081)',
  'POST /complaints/:id/support': 'once per complaint and person',
  'POST /complaints/:id/comments': `per-account limit ${USER_LIMITS.complaintComment.limit}/h (K-171)`,
  'POST /complaints/:id/rate': 'once, only when resolved',
  'POST /complaints/:id/reopen': 'reopen limit (COMPLAINT_REOPEN_LIMIT)',
  // Faz 4
  'PUT /events/:id/reminder': 'one reminder row per event and person',
  'DELETE /events/:id/reminder': 'own row',
  'POST /lost-found': 'open posts per person (LOST_FOUND_LIMIT, K-088)',
  'POST /lost-found/:id/report': 'one report per post and person, 10 per day (K-126)',
  'POST /lost-found/:id/close': 'own post',
  'POST /photo-contests/:id/entries': 'entries per contest and person (CONTEST_ENTRY_LIMIT, K-089)',
  'POST /photo-contests/:id/vote': 'one vote per contest and person',
  'POST /photo-contest-entries/:id/withdraw': 'own entry',
  'POST /surveys/:id/votes': 'one secret vote per survey and person (K-087)',
};

/** Routes carrying @UserRateLimit, and which limit. */
const USER_LIMITED_ROUTES: Record<string, UserRateLimitRule> = {
  'POST /complaints/:id/comments': USER_LIMITS.complaintComment,
  'POST /devices': USER_LIMITS.deviceRegistration,
  'GET /me/export': USER_LIMITS.dataExport,
};

describe('HTTP policy audit (K-171)', () => {
  const routes = discoverRoutes();

  it('public caching only on anonymous GET routes; signed-in answers are never stored by a shared cache', () => {
    for (const r of routes) {
      const cc = r.headers['cache-control'];
      if (cc === undefined) continue; // global default: no-store (K-101)
      const shared = !/no-store|private/.test(cc) && /\bpublic\b|s-maxage|max-age=[1-9]/.test(cc);
      if (!shared) continue;
      expect({ route: r.key, cacheable: r.method === 'GET' && !r.requirement }).toEqual({ route: r.key, cacheable: true });
    }
  });

  it('signed-in routes that set Cache-Control themselves say no-store or private', () => {
    for (const r of routes.filter((x) => x.requirement && x.headers['cache-control'] !== undefined)) {
      expect({ route: r.key, ok: /no-store|private/.test(r.headers['cache-control']) }).toEqual({ route: r.key, ok: true });
    }
  });

  it('every citizen or anonymous write names its brake, and the list is not stale', () => {
    const writes = routes
      .filter((r) => r.method !== 'GET' && r.requirement?.audience !== 'staff')
      .map((r) => r.key)
      .sort();
    expect(writes).toEqual(Object.keys(WRITE_BRAKES).sort());
  });

  it('per-account limits sit exactly on the reviewed routes, and only on signed-in ones', () => {
    const limited = routes.filter((r) => r.userLimit).map((r) => [r.key, r.userLimit]);
    expect(Object.fromEntries(limited)).toEqual(USER_LIMITED_ROUTES);
    for (const r of routes.filter((x) => x.userLimit)) expect({ route: r.key, auth: !!r.requirement }).toEqual({ route: r.key, auth: true });
  });

  it('the metadata key is the one the interceptor reads (sanity)', () => {
    expect(USER_RATE_LIMIT).toBe('kestelim:user-rate-limit');
  });
});

@Controller('t')
class ProbeController {
  @Post('note')
  @CitizenAuth()
  @UserRateLimit({ scope: 'probe-note', limit: 2, windowMs: 60_000 })
  note() {
    return { ok: true };
  }

  @Get('open')
  @UserRateLimit({ scope: 'probe-open', limit: 1, windowMs: 60_000 })
  open() {
    return { ok: true };
  }
}

describe('UserRateLimit interceptor (K-171)', () => {
  let app: INestApplication<App>;
  let jwt: JwtService;
  const clock = new FakeClock(new Date('2026-12-18T09:00:00Z'));
  const principals = new InMemoryPrincipalRepository();

  beforeAll(async () => {
    jwt = testJwt();
    principals.users.set('c1', { id: 'c1', role: 'CITIZEN', status: 'ACTIVE', unitIds: [] });
    principals.users.set('c2', { id: 'c2', role: 'CITIZEN', status: 'ACTIVE', unitIds: [] });
    const moduleRef = await Test.createTestingModule({
      controllers: [ProbeController],
      providers: [
        AuthGuard,
        { provide: JwtService, useValue: jwt },
        { provide: PrincipalRepository, useValue: principals },
        { provide: RateLimiter, useValue: new RateLimiter(null, clock, 'probe-secret') },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(() => app.close());

  const post = (sub: string) =>
    request(app.getHttpServer())
      .post('/api/v1/t/note')
      .set('Authorization', `Bearer ${signTestToken(jwt, { sub, role: 'CITIZEN', typ: 'citizen' })}`);

  it('counts per account: the 3rd call in the window is 429 with Retry-After; another account is unaffected', async () => {
    await post('c1').expect(201);
    await post('c1').expect(201);
    const res = await post('c1').expect(429);
    expect(res.body).toMatchObject({ code: 'RATE_LIMITED', details: { retryAfterSeconds: 60 } });
    expect(res.headers['retry-after']).toBe('60');
    expect(res.headers['cache-control']).toBe('no-store');
    await post('c2').expect(201);

    clock.advanceSeconds(61);
    await post('c1').expect(201);
  });

  it('an unauthenticated call is refused by the guard before it can spend anyone’s budget', async () => {
    await request(app.getHttpServer()).post('/api/v1/t/note').expect(401);
  });

  it('misuse on a route without a login is a server error, not a silent pass', async () => {
    await request(app.getHttpServer()).get('/api/v1/t/open').expect(500);
  });
});
