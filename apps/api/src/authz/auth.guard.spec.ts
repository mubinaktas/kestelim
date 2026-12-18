import { Controller, Get, INestApplication, Param } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApp } from '../app.setup';
import type { Role } from '../auth/auth.types';
import { CitizenAuth, CurrentPrincipal, StaffAuth } from './auth.decorators';
import { AuthGuard } from './auth.guard';
import type { Principal } from './principal';
import { InMemoryPrincipalRepository, PrincipalRepository } from './principal.repository';
import { signTestToken, testJwt } from './testing';
import { assertOwner, assertUnitAccess } from './unit-scope';

const UNIT_A = '00000000-0000-7000-8000-00000000000a';
const UNIT_B = '00000000-0000-7000-8000-00000000000b';

/** Fake "records": appointments owned by citizens, cases owned by units. */
const APPOINTMENTS: Record<string, { ownerId: string }> = { 'appt-1': { ownerId: 'citizen-1' } };
const CASES: Record<string, { unitId: string }> = { 'case-a': { unitId: UNIT_A }, 'case-b': { unitId: UNIT_B } };

@Controller('t')
class ProbeController {
  @Get('public')
  open() {
    return { ok: true };
  }

  @Get('me')
  @CitizenAuth()
  me(@CurrentPrincipal() p: Principal) {
    return { userId: p.userId, audience: p.audience };
  }

  @Get('appointments/:id')
  @CitizenAuth()
  appointment(@CurrentPrincipal() p: Principal, @Param('id') id: string) {
    assertOwner(p, APPOINTMENTS[id]?.ownerId);
    return { id };
  }

  @Get('admin/any')
  @StaffAuth()
  anyStaff() {
    return { ok: true };
  }

  @Get('admin/content')
  @StaffAuth(['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'])
  content() {
    return { ok: true };
  }

  @Get('admin/units/:unitId/day')
  @StaffAuth(['STAFF', 'UNIT_MANAGER', 'LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'], { unitParam: 'unitId' })
  unitDay(@Param('unitId') unitId: string) {
    return { unitId };
  }

  @Get('admin/whoami')
  @StaffAuth([], { allowPendingPasswordChange: true })
  whoami() {
    return { ok: true };
  }

  @Get('admin/cases/:id')
  @StaffAuth(['STAFF', 'UNIT_MANAGER', 'ADMIN', 'SUPER_ADMIN'])
  caseById(@CurrentPrincipal() p: Principal, @Param('id') id: string) {
    assertUnitAccess(p, CASES[id]?.unitId);
    return { id };
  }
}

describe('AuthGuard — authorization matrix (IDOR, roles, unit scope)', () => {
  let app: INestApplication<App>;
  let jwt: JwtService;
  const principals = new InMemoryPrincipalRepository();

  function user(id: string, role: Role, unitIds: string[] = [], status: 'ACTIVE' | 'SUSPENDED' | 'DELETED' = 'ACTIVE') {
    principals.users.set(id, { id, role, status, unitIds });
  }
  const citizen = (sub: string) => signTestToken(jwt, { sub, role: 'CITIZEN', typ: 'citizen' });
  const staff = (sub: string, role: Role) => signTestToken(jwt, { sub, role, typ: 'staff' });
  const get = (path: string, token?: string) => {
    const r = request(app.getHttpServer()).get(`/api/v1/t/${path}`);
    return token ? r.set('Authorization', `Bearer ${token}`) : r;
  };

  beforeAll(async () => {
    jwt = testJwt();
    user('citizen-1', 'CITIZEN');
    user('citizen-2', 'CITIZEN');
    user('citizen-suspended', 'CITIZEN', [], 'SUSPENDED');
    user('citizen-deleted', 'CITIZEN', [], 'DELETED');
    user('staff-a', 'STAFF', [UNIT_A]);
    user('manager-a', 'UNIT_MANAGER', [UNIT_A]);
    user('editor', 'CONTENT_EDITOR');
    user('admin', 'ADMIN');
    user('demoted', 'CITIZEN'); // holds an old staff token
    principals.users.set('temp-pass', { id: 'temp-pass', role: 'ADMIN', status: 'ACTIVE', unitIds: [], mustChangePassword: true });
    // Password changed / reset "now": tokens issued before that second are dead.
    principals.users.set('reset', { id: 'reset', role: 'ADMIN', status: 'ACTIVE', unitIds: [], sessionsValidFrom: new Date() });

    const moduleRef = await Test.createTestingModule({
      controllers: [ProbeController],
      providers: [AuthGuard, { provide: JwtService, useValue: jwt }, { provide: PrincipalRepository, useValue: principals }],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(() => app.close());

  describe('authentication', () => {
    it('leaves undecorated routes public', () => get('public').expect(200));

    it('401 UNAUTHENTICATED without a token, with the standard error body', async () => {
      const res = await get('me').expect(401);
      expect(res.body).toMatchObject({ code: 'UNAUTHENTICATED' });
    });

    it('401 for a malformed, forged or expired token', async () => {
      await get('me', 'not-a-jwt').expect(401);
      const forged = new JwtService({ secret: 'another-secret-another-secret-another-0001' }).sign(
        { sub: 'citizen-1', role: 'CITIZEN', typ: 'citizen' },
        { issuer: 'kestelim-api' },
      );
      await get('me', forged).expect(401);
      await get('me', signTestToken(jwt, { sub: 'citizen-1', role: 'CITIZEN' }, -10)).expect(401);
    });

    it('accepts a citizen token (and legacy tokens without typ as citizen)', async () => {
      await get('me', citizen('citizen-1')).expect(200, { userId: 'citizen-1', audience: 'citizen' });
      await get('me', signTestToken(jwt, { sub: 'citizen-1', role: 'CITIZEN' })).expect(200);
    });

    it('401 for suspended, deleted or unknown accounts even with a valid token', async () => {
      await get('me', citizen('citizen-suspended')).expect(401);
      await get('me', citizen('citizen-deleted')).expect(401);
      await get('me', citizen('nobody')).expect(401);
    });

    it('keeps the audiences apart: staff token ≠ citizen token', async () => {
      await get('me', staff('staff-a', 'STAFF')).expect(401);
      await get('admin/any', citizen('citizen-1')).expect(401);
    });

    it('a citizen token claiming ADMIN gets nothing on /admin', async () => {
      const lying = signTestToken(jwt, { sub: 'citizen-1', role: 'ADMIN', typ: 'citizen' });
      await get('admin/any', lying).expect(401);
    });

    it('uses the current DB role, not the token claim (demoted staff lose access at once)', async () => {
      await get('admin/any', staff('demoted', 'ADMIN')).expect(401);
      await get('admin/content', staff('staff-a', 'ADMIN')).expect(403);
    });
  });

  describe('staff session state (K-170)', () => {
    it('an admin-issued temporary password blocks every panel route except whoami / change password', async () => {
      const res = await get('admin/any', staff('temp-pass', 'ADMIN')).expect(403);
      expect(res.body).toMatchObject({ code: 'PASSWORD_CHANGE_REQUIRED' });
      await get('admin/content', staff('temp-pass', 'ADMIN')).expect(403);
      await get('admin/whoami', staff('temp-pass', 'ADMIN')).expect(200);
    });

    it('staff without a pending change reach the whoami route too', () => get('admin/whoami', staff('admin', 'ADMIN')).expect(200));

    it('an access token issued before a password change / reset is rejected at once', async () => {
      const old = jwt.sign({ sub: 'reset', role: 'ADMIN', typ: 'staff', iat: Math.floor(Date.now() / 1000) - 120 }, { expiresIn: 900 });
      await get('admin/any', old).expect(401);
      const fresh = jwt.sign({ sub: 'reset', role: 'ADMIN', typ: 'staff', iat: Math.floor(Date.now() / 1000) + 1 }, { expiresIn: 900 });
      await get('admin/any', fresh).expect(200);
    });

    it('session state of staff records does not affect citizen tokens', async () => {
      principals.users.set('citizen-x', { id: 'citizen-x', role: 'CITIZEN', status: 'ACTIVE', unitIds: [], mustChangePassword: true });
      await get('me', citizen('citizen-x')).expect(200);
    });
  });

  describe('citizen IDOR: A cannot see B’s record', () => {
    it('owner sees it', () => get('appointments/appt-1', citizen('citizen-1')).expect(200));
    it('another citizen gets 404 (not 403, ids cannot be probed)', () =>
      get('appointments/appt-1', citizen('citizen-2')).expect(404));
    it('unknown id is the same 404', () => get('appointments/nope', citizen('citizen-1')).expect(404));
  });

  describe('roles', () => {
    it.each([
      ['staff-a', 'STAFF', 403],
      ['manager-a', 'UNIT_MANAGER', 403],
      ['editor', 'CONTENT_EDITOR', 200],
      ['admin', 'ADMIN', 200],
    ] as const)('%s on a content endpoint → %s', async (sub, role, status) => {
      await get('admin/content', staff(sub, role)).expect(status);
    });
  });

  describe('unit scope', () => {
    it.each([
      ['staff-a', 'STAFF', UNIT_A, 200],
      ['staff-a', 'STAFF', UNIT_B, 403],
      ['manager-a', 'UNIT_MANAGER', UNIT_B, 403],
      ['editor', 'CONTENT_EDITOR', UNIT_A, 403],
      ['admin', 'ADMIN', UNIT_B, 200],
    ] as const)('%s (%s) → unit %s: %s', async (sub, role, unit, status) => {
      await get(`admin/units/${unit}/day`, staff(sub, role)).expect(status);
    });

    it('records of another unit look like they do not exist (404)', async () => {
      await get('admin/cases/case-a', staff('staff-a', 'STAFF')).expect(200);
      await get('admin/cases/case-b', staff('staff-a', 'STAFF')).expect(404);
      await get('admin/cases/case-b', staff('admin', 'ADMIN')).expect(200);
    });
  });
});
