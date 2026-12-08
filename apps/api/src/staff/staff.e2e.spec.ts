import { TokenService } from '../auth/token.service';
import { FakeClock } from '../auth/testing/in-memory-repositories';
import { createStaffTestApp, TEST_STAFF_PASSWORD } from './testing/staff-test-app';

describe('Staff panel sign-in (e2e, in-memory persistence)', () => {
  const clock = new FakeClock(new Date('2026-12-08T09:00:00.000Z'));
  let ctx: Awaited<ReturnType<typeof createStaffTestApp>>;

  beforeAll(async () => {
    ctx = await createStaffTestApp(clock);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('enrols, logs in with password + code and reaches a staff endpoint', async () => {
    const { secret, staff } = await ctx.enrolStaff('editor@example.test', 'CONTENT_EDITOR');

    const step1 = await ctx
      .http()
      .post('/api/v1/admin/auth/login')
      .send({ email: 'editor@example.test', password: TEST_STAFF_PASSWORD })
      .expect(200);
    const { mfaToken } = step1.body as { mfaToken: string };
    expect(step1.body).not.toHaveProperty('accessToken');

    const step2 = await ctx
      .http()
      .post('/api/v1/admin/auth/login/totp')
      .send({ mfaToken, code: ctx.codeFor(secret) })
      .expect(200);
    const { accessToken } = step2.body as { accessToken: string };

    const me = await ctx.http().get('/api/v1/admin/auth/me').set('Authorization', `Bearer ${accessToken}`).expect(200);
    expect(me.body).toEqual({ id: staff.id, email: 'editor@example.test', fullName: '[ÖRNEK] CONTENT_EDITOR', role: 'CONTENT_EDITOR' });
  });

  it('gives one generic Turkish error for a wrong password', async () => {
    const res = await ctx
      .http()
      .post('/api/v1/admin/auth/login')
      .send({ email: 'editor@example.test', password: 'tamamen yanlış parola' })
      .expect(401);
    expect(res.body).toMatchObject({ code: 'STAFF_LOGIN_FAILED' });
    expect((res.body as { message: string }).message).toContain('hatalı');
  });

  it('keeps citizens and anonymous callers out of staff endpoints', async () => {
    await ctx.http().get('/api/v1/admin/auth/me').expect(401);
    await ctx.http().get('/api/v1/admin/auth/me').set('Authorization', 'Bearer not-a-token').expect(401);

    const { user } = await ctx.users.findOrCreateByPhone('+905321234567');
    const citizen = await ctx.app.get(TokenService).issue(user, null);
    const res = await ctx
      .http()
      .get('/api/v1/admin/auth/me')
      .set('Authorization', `Bearer ${citizen.accessToken}`)
      .expect(401);
    expect(res.body).toMatchObject({ code: 'UNAUTHENTICATED' });

    // Even a staff member's role in a citizen-scoped token does not open the panel.
    const smuggled = await ctx.app.get(TokenService).issue({ ...user, role: 'SUPER_ADMIN' }, null);
    await ctx.http().get('/api/v1/admin/auth/me').set('Authorization', `Bearer ${smuggled.accessToken}`).expect(401);
  });

  it('shuts a suspended staff member out at once, before the token expires', async () => {
    const { accessToken, userId } = await ctx.enrolStaff('suspended@example.test', 'STAFF');
    await ctx.http().get('/api/v1/admin/auth/me').set('Authorization', `Bearer ${accessToken}`).expect(200);
    ctx.users.users.get(userId)!.status = 'SUSPENDED';
    await ctx.http().get('/api/v1/admin/auth/me').set('Authorization', `Bearer ${accessToken}`).expect(401);
  });

  it('validates input before doing any work', async () => {
    const res = await ctx.http().post('/api/v1/admin/auth/login').send({ email: 'not-an-email', password: 'x' }).expect(400);
    expect(res.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    await ctx.http().post('/api/v1/admin/auth/login/totp').send({ mfaToken: 'x', code: '12ab56' }).expect(400);
  });

  it('records sign-ins in the audit log without secrets', () => {
    expect(ctx.audit.actions()).toEqual(
      expect.arrayContaining(['STAFF_INVITED', 'STAFF_ENROLLED', 'STAFF_LOGIN', 'STAFF_LOGIN_FAILED']),
    );
    expect(JSON.stringify(ctx.audit.rows)).not.toContain(TEST_STAFF_PASSWORD);
  });
});
