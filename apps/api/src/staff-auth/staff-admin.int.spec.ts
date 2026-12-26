import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import type { Role } from '../auth/auth.types';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';

describeDb('Panel user & role management on real PostgreSQL', () => {
  let db: TestDatabase;
  let t: TestApp;
  let jwt: JwtService;
  let unitId: string;
  const http = () => request(t.app.getHttpServer());

  async function actor(role: Role) {
    const u = await db.prisma.user.create({ data: { role, fullName: `[ÖRNEK] ${role}` } });
    return { id: u.id, auth: { Authorization: `Bearer ${jwt.sign({ sub: u.id, role, typ: 'staff' })}` } };
  }

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
    jwt = t.app.get(JwtService);
    unitId = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Zabıta' } })).id;
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('admin creates staff with a one-time temporary password that works and must be changed', async () => {
    const admin = await actor('ADMIN');
    const res = await http()
      .post('/api/v1/admin/staff')
      .set(admin.auth)
      .send({ email: 'yeni@example.org', fullName: 'Yeni Personel', role: 'STAFF', unitIds: [unitId] })
      .expect(201);
    const body = res.body as { id: string; temporaryPassword: string; mustChangePassword: boolean; unitIds: string[] };
    expect(body).toMatchObject({ mustChangePassword: true, unitIds: [unitId] });
    expect(body.temporaryPassword).toMatch(/^[a-z2-7]{4}(-[a-z2-7]{4}){3}$/);
    await http().post('/api/v1/admin/auth/login').send({ email: 'yeni@example.org', password: body.temporaryPassword }).expect(200);

    const list = await http().get('/api/v1/admin/staff').set(admin.auth).expect(200);
    expect(JSON.stringify(list.body)).not.toContain(body.temporaryPassword);
    expect(await db.prisma.auditLog.count({ where: { action: 'STAFF_CREATED', entityId: body.id } })).toBe(1);
  });

  it('GET one account: same shape as the list, never secrets; 404 for citizens and unknown ids; admins only (K-103)', async () => {
    const admin = await actor('ADMIN');
    const created = await http()
      .post('/api/v1/admin/staff')
      .set(admin.auth)
      .send({ email: 'tek@example.org', fullName: 'Tek Personel', role: 'STAFF', unitIds: [unitId] })
      .expect(201);
    const id = (created.body as { id: string }).id;

    const one = await http().get(`/api/v1/admin/staff/${id}`).set(admin.auth).expect(200);
    const list = await http().get('/api/v1/admin/staff').set(admin.auth).expect(200);
    expect(one.body).toEqual((list.body as { id: string }[]).find((x) => x.id === id));
    expect(one.body).toMatchObject({ email: 'tek@example.org', role: 'STAFF', unitIds: [unitId], mustChangePassword: true });
    expect(Object.keys(one.body as object)).not.toContain('temporaryPassword');

    const citizen = await db.prisma.user.create({ data: { phoneE164: '+905389990011' } });
    await http().get(`/api/v1/admin/staff/${citizen.id}`).set(admin.auth).expect(404);
    await http().get('/api/v1/admin/staff/0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b').set(admin.auth).expect(404);
    await http().get('/api/v1/admin/staff/not-a-uuid').set(admin.auth).expect(400);
    await http().get(`/api/v1/admin/staff/${id}`).set((await actor('UNIT_MANAGER')).auth).expect(403);
  });

  it('role ceilings: ADMIN cannot create or touch admins; nobody changes their own role; non-admins get 403', async () => {
    const admin = await actor('ADMIN');
    const superAdmin = await actor('SUPER_ADMIN');
    await http().post('/api/v1/admin/staff').set(admin.auth).send({ email: 'a2@example.org', fullName: 'İkinci Admin', role: 'ADMIN', unitIds: [] }).expect(403);
    const created = await http().post('/api/v1/admin/staff').set(superAdmin.auth).send({ email: 'a3@example.org', fullName: 'Üçüncü Admin', role: 'ADMIN', unitIds: [] }).expect(201);
    const otherAdminId = (created.body as { id: string }).id;
    await http().post(`/api/v1/admin/staff/${otherAdminId}/reset-password`).set(admin.auth).expect(403);
    await http().patch(`/api/v1/admin/staff/${otherAdminId}`).set(admin.auth).send({ status: 'SUSPENDED' }).expect(403);

    // Before the token was issued: "now" can fall in the next second, and the token would then be refused as too old (401).
    await db.prisma.staffCredential.create({ data: { userId: superAdmin.id, email: 'sa@example.org', passwordHash: 'x', passwordChangedAt: new Date(Date.now() - 60_000) } });
    await http().patch(`/api/v1/admin/staff/${superAdmin.id}`).set(superAdmin.auth).send({ role: 'STAFF' }).expect(403);

    const staff = await actor('STAFF');
    await http().get('/api/v1/admin/staff').set(staff.auth).expect(403);
    await http().get('/api/v1/admin/audit-logs').set(staff.auth).expect(403);
  });

  it('suspending or changing the role revokes panel sessions; reset-2fa forces a new setup', async () => {
    const admin = await actor('ADMIN');
    const res = await http().post('/api/v1/admin/staff').set(admin.auth).send({ email: 'oturum@example.org', fullName: 'Oturum Deneme', role: 'STAFF', unitIds: [] }).expect(201);
    const id = (res.body as { id: string }).id;
    await db.prisma.refreshToken.create({
      data: { userId: id, familyId: '00000000-0000-7000-8000-0000000000f1', audience: 'STAFF', tokenHash: 'h1', expiresAt: new Date(Date.now() + 3600_000) },
    });
    await db.prisma.staffCredential.update({ where: { userId: id }, data: { totpSecretEnc: 'x', totpEnabledAt: new Date() } });

    const updated = await http().patch(`/api/v1/admin/staff/${id}`).set(admin.auth).send({ role: 'UNIT_MANAGER', unitIds: [unitId] }).expect(200);
    expect(updated.body).toMatchObject({ role: 'UNIT_MANAGER', unitIds: [unitId] });
    expect(await db.prisma.refreshToken.count({ where: { userId: id, revokedAt: null } })).toBe(0);

    const reset = await http().post(`/api/v1/admin/staff/${id}/reset-2fa`).set(admin.auth).expect(200);
    expect(reset.body).toMatchObject({ totpEnabled: false });
    await http().patch(`/api/v1/admin/staff/${id}`).set(admin.auth).send({ status: 'SUSPENDED' }).expect(200);
    await http().post('/api/v1/admin/auth/login').send({ email: 'oturum@example.org', password: 'whatever-Long-1' }).expect(401);
  });

  it('audit log viewer filters and pages newest first', async () => {
    const admin = await actor('ADMIN');
    const page = await http().get('/api/v1/admin/audit-logs?action=STAFF_CREATED&limit=1').set(admin.auth).expect(200);
    const body = page.body as { items: { action: string; id: string }[]; nextBefore: string | null };
    expect(body.items).toHaveLength(1);
    expect(body.items[0].action).toBe('STAFF_CREATED');
    expect(body.nextBefore).toBe(body.items[0].id);
    const next = await http().get(`/api/v1/admin/audit-logs?action=STAFF_CREATED&limit=1&before=${body.nextBefore}`).set(admin.auth).expect(200);
    expect((next.body as { items: { id: string }[] }).items[0].id < body.items[0].id).toBe(true);
  });

  it('unit manager lists their own unit’s team only, with a narrow shape (K-122)', async () => {
    const other = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] İmar' } })).id;
    const manager = await actor('UNIT_MANAGER');
    await db.prisma.staffMember.create({ data: { userId: manager.id, unitId } });
    const mk = async (role: Role, name: string, units: string[], status: 'ACTIVE' | 'SUSPENDED' | 'DELETED' = 'ACTIVE') => {
      const u = await db.prisma.user.create({ data: { role, fullName: name, status } });
      await db.prisma.staffCredential.create({ data: { userId: u.id, email: `${u.id}@example.org`, passwordHash: 'x', passwordChangedAt: new Date() } });
      for (const unit of units) await db.prisma.staffMember.create({ data: { userId: u.id, unitId: unit } });
      return u.id;
    };
    const mine = await mk('STAFF', '[ÖRNEK] Ayşe', [unitId, other]);
    const suspended = await mk('STAFF', '[ÖRNEK] Mehmet', [unitId], 'SUSPENDED');
    await mk('STAFF', '[ÖRNEK] Silinmiş', [unitId], 'DELETED');
    await mk('STAFF', '[ÖRNEK] Başka birim', [other]);
    await mk('CONTENT_EDITOR', '[ÖRNEK] Editör', [unitId]);
    await mk('ADMIN', '[ÖRNEK] Yönetici', [unitId]);

    const res = await http().get(`/api/v1/admin/staff?unitId=${unitId}`).set(manager.auth).expect(200);
    const team = res.body as { id: string; fullName: string; role: string; status: string }[];
    const names = team.map((m) => m.fullName);
    expect(names).toEqual(expect.arrayContaining(['[ÖRNEK] Ayşe', '[ÖRNEK] Mehmet']));
    for (const hidden of ['[ÖRNEK] Silinmiş', '[ÖRNEK] Başka birim', '[ÖRNEK] Editör', '[ÖRNEK] Yönetici']) expect(names).not.toContain(hidden);
    expect(team.every((m) => ['STAFF', 'UNIT_MANAGER', 'LIBRARY_STAFF'].includes(m.role))).toBe(true);
    expect(team.find((m) => m.id === mine)).toEqual({ id: mine, fullName: '[ÖRNEK] Ayşe', role: 'STAFF', status: 'ACTIVE' });
    expect(team.find((m) => m.id === suspended)?.status).toBe('SUSPENDED');
    const text = JSON.stringify(res.body);
    expect(text).not.toMatch(/example\.org|unitIds|totp|locked|mustChange/);

    await http().get('/api/v1/admin/staff').set(manager.auth).expect(400); // unitId is required for a manager
    await http().get(`/api/v1/admin/staff?unitId=${other}`).set(manager.auth).expect(404); // not their unit: does not exist for them
    await http().get('/api/v1/admin/staff?unitId=not-a-uuid').set(manager.auth).expect(400);
    await http().get(`/api/v1/admin/staff/${mine}`).set(manager.auth).expect(403); // the account detail stays admin-only
    const lib = await actor('LIBRARY_STAFF');
    await http().get(`/api/v1/admin/staff?unitId=${unitId}`).set(lib.auth).expect(403);
    const editor = await actor('CONTENT_EDITOR');
    await http().get(`/api/v1/admin/staff?unitId=${unitId}`).set(editor.auth).expect(403);

    // Administrators still get the full shape, optionally filtered by unit.
    const admin = await actor('ADMIN');
    const all = (await http().get(`/api/v1/admin/staff?unitId=${unitId}`).set(admin.auth).expect(200)).body as { email: string | null; role: string }[];
    expect(all.length).toBeGreaterThanOrEqual(5);
    expect(all.every((a) => 'email' in a && 'unitIds' in a)).toBe(true);
    const everyone = (await http().get('/api/v1/admin/staff').set(admin.auth).expect(200)).body as unknown[];
    expect(everyone.length).toBeGreaterThan(all.length - 1);
  });

  // ── Coverage gaps (K-129): reset-password, unlock, unit reassignment, audit filters ─────────────────────────────

  async function created(admin: { auth: Record<string, string> }, email: string, role: Role = 'STAFF', unitIds: string[] = []) {
    const res = await http().post('/api/v1/admin/staff').set(admin.auth).send({ email, fullName: `[ÖRNEK] ${email}`, role, unitIds }).expect(201);
    return res.body as { id: string; temporaryPassword: string };
  }
  const session = (userId: string, n: string) =>
    db.prisma.refreshToken.create({
      data: { userId, familyId: `00000000-0000-7000-8000-0000000001${n}`, audience: 'STAFF', tokenHash: `gap-${n}`, expiresAt: new Date(Date.now() + 3600_000) },
    });

  it('reset-password: new one-time password replaces the old one, must be changed, ends panel sessions, clears a lock; audited', async () => {
    const admin = await actor('ADMIN');
    const { id, temporaryPassword: first } = await created(admin, 'sifre@example.org');
    await session(id, '01');
    await db.prisma.staffCredential.update({ where: { userId: id }, data: { mustChangePassword: false, failedAttempts: 4, lockedUntil: new Date(Date.now() + 600_000) } });

    const res = await http().post(`/api/v1/admin/staff/${id}/reset-password`).set(admin.auth).expect(200);
    const second = (res.body as { temporaryPassword: string }).temporaryPassword;
    expect(second).toMatch(/^[a-z2-7]{4}(-[a-z2-7]{4}){3}$/);
    expect(second).not.toBe(first);

    const cred = await db.prisma.staffCredential.findUniqueOrThrow({ where: { userId: id } });
    expect(cred).toMatchObject({ mustChangePassword: true, failedAttempts: 0, lockedUntil: null });
    expect(await db.prisma.refreshToken.count({ where: { userId: id, revokedAt: null } })).toBe(0);
    await http().post('/api/v1/admin/auth/login').send({ email: 'sifre@example.org', password: first }).expect(401);
    await http().post('/api/v1/admin/auth/login').send({ email: 'sifre@example.org', password: second }).expect(200);

    const audit = await db.prisma.auditLog.findFirstOrThrow({ where: { action: 'STAFF_PASSWORD_RESET', entityId: id } });
    expect(audit.actorId).toBe(admin.id);
    expect(JSON.stringify(audit)).not.toContain(second); // the password is never written to the audit trail

    // Roles: non-admins 403; unknown / citizen 404.
    await http().post(`/api/v1/admin/staff/${id}/reset-password`).set((await actor('UNIT_MANAGER')).auth).expect(403);
    const citizen = await db.prisma.user.create({ data: { phoneE164: '+905389990021' } });
    await http().post(`/api/v1/admin/staff/${citizen.id}/reset-password`).set(admin.auth).expect(404);
  });

  it('unlock: clears failed attempts and the lock so the person can log in again; ADMIN cannot unlock an ADMIN', async () => {
    const admin = await actor('ADMIN');
    const { id, temporaryPassword } = await created(admin, 'kilit@example.org');
    await db.prisma.staffCredential.update({ where: { userId: id }, data: { failedAttempts: 5, lockedUntil: new Date(Date.now() + 600_000) } });
    expect((await http().get(`/api/v1/admin/staff/${id}`).set(admin.auth).expect(200)).body).toMatchObject({ locked: true });
    await http().post('/api/v1/admin/auth/login').send({ email: 'kilit@example.org', password: temporaryPassword }).expect(423);

    const res = await http().post(`/api/v1/admin/staff/${id}/unlock`).set(admin.auth).expect(200);
    expect(res.body).toMatchObject({ id, locked: false });
    expect(await db.prisma.staffCredential.findUniqueOrThrow({ where: { userId: id } })).toMatchObject({ failedAttempts: 0, lockedUntil: null });
    await http().post('/api/v1/admin/auth/login').send({ email: 'kilit@example.org', password: temporaryPassword }).expect(200);
    expect(await db.prisma.auditLog.count({ where: { action: 'STAFF_UNLOCKED', entityId: id } })).toBe(1);

    const superAdmin = await actor('SUPER_ADMIN');
    const other = await created(superAdmin, 'kilit-admin@example.org', 'ADMIN');
    await http().post(`/api/v1/admin/staff/${other.id}/unlock`).set(admin.auth).expect(403);
    await http().post(`/api/v1/admin/staff/${other.id}/unlock`).set(superAdmin.auth).expect(200);
  });

  it('unit reassignment replaces the unit list without revoking sessions; unknown units 404; ADMIN cannot grant ADMIN', async () => {
    const admin = await actor('ADMIN');
    const second = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Fen İşleri' } })).id;
    const { id } = await created(admin, 'birim@example.org', 'STAFF', [unitId]);
    await session(id, '02');

    const moved = await http().patch(`/api/v1/admin/staff/${id}`).set(admin.auth).send({ unitIds: [second], fullName: '  [ÖRNEK] Yeni Ad  ' }).expect(200);
    expect(moved.body).toMatchObject({ unitIds: [second], fullName: '[ÖRNEK] Yeni Ad' });
    expect(await db.prisma.staffMember.findMany({ where: { userId: id }, select: { unitId: true } })).toEqual([{ unitId: second }]);
    expect(await db.prisma.refreshToken.count({ where: { userId: id, revokedAt: null } })).toBe(1); // same role, still active

    await http().patch(`/api/v1/admin/staff/${id}`).set(admin.auth).send({ unitIds: [second, '0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b'] }).expect(404);
    expect((await http().patch(`/api/v1/admin/staff/${id}`).set(admin.auth).send({ role: 'ADMIN' }).expect(403)).body).toMatchObject({ code: 'ROLE_NOT_ALLOWED' });
    await http().patch(`/api/v1/admin/staff/${id}`).set(admin.auth).send({ unitIds: [] }).expect(200);
    expect(await db.prisma.staffMember.count({ where: { userId: id } })).toBe(0);
  });

  it('audit log viewer: actor, entity, entityId and time-window filters', async () => {
    const admin = await actor('ADMIN');
    const { id } = await created(admin, 'denetim@example.org');
    await http().post(`/api/v1/admin/staff/${id}/unlock`).set(admin.auth).expect(200);

    const byActor = (await http().get(`/api/v1/admin/audit-logs?actorId=${admin.id}`).set(admin.auth).expect(200)).body as { items: { actorId: string; action: string }[] };
    expect(byActor.items.map((i) => i.action).sort()).toEqual(['STAFF_CREATED', 'STAFF_UNLOCKED']);
    expect(byActor.items.every((i) => i.actorId === admin.id)).toBe(true);

    const byEntity = (await http().get(`/api/v1/admin/audit-logs?entity=user&entityId=${id}`).set(admin.auth).expect(200)).body as { items: unknown[]; nextBefore: string | null };
    expect(byEntity.items).toHaveLength(2);
    expect(byEntity.nextBefore).toBeNull();

    const future = new Date(Date.now() + 3600_000).toISOString();
    const empty = (await http().get(`/api/v1/admin/audit-logs?actorId=${admin.id}&from=${future}`).set(admin.auth).expect(200)).body as { items: unknown[] };
    expect(empty.items).toHaveLength(0);
    const past = new Date(Date.now() - 3600_000).toISOString();
    const none = (await http().get(`/api/v1/admin/audit-logs?actorId=${admin.id}&to=${past}`).set(admin.auth).expect(200)).body as { items: unknown[] };
    expect(none.items).toHaveLength(0);
  });
});
