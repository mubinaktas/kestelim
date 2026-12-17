import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import type { Role } from '../auth/auth.types';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';

// Several requests per test; leave room when the whole suite runs in parallel.
jest.setTimeout(30_000);

const DAY = 86_400_000;
const today = () => new Date().toISOString().slice(0, 10);

interface Notice {
  id: string;
  status: string;
  expiresAt: string | null;
  createdById: string;
}

describeDb('Obituary notices on real PostgreSQL (off by default, four eyes, expiry, withdrawal)', () => {
  let db: TestDatabase;
  let t: TestApp;
  let editor: Record<string, string>;
  let admin: Record<string, string>;
  let admin2: Record<string, string>;
  let officer: Record<string, string>;
  let citizen: Record<string, string>;
  const http = () => request(t.app.getHttpServer());

  async function staff(role: Role) {
    const u = await db.prisma.user.create({ data: { role, fullName: `[ÖRNEK] ${role}` } });
    return { Authorization: `Bearer ${t.app.get(JwtService).sign({ sub: u.id, role, typ: 'staff' })}` };
  }
  const body = (over: Record<string, unknown> = {}) => ({
    deceasedName: '[ÖRNEK] Ahmet Yılmaz',
    birthYear: 1948,
    message: '[ÖRNEK] Allah rahmet eylesin.',
    funeralAt: new Date(Date.now() + DAY).toISOString(),
    funeralPlace: '[ÖRNEK] Kestel Merkez Camii',
    condolencePlace: '[ÖRNEK] Kültür Merkezi',
    familyConsentNote: '[ÖRNEK] Aile başvurusu 2026/77',
    familyConsentOn: today(),
    ...over,
  });
  const enable = () => http().put('/api/v1/admin/obituaries/feature').set(admin).send({ enabled: true, approvalNote: '[ÖRNEK] Belediye yazısı 2026/12' });
  async function draft(over: Record<string, unknown> = {}): Promise<Notice> {
    return (await http().post('/api/v1/admin/obituaries').set(editor).send(body(over)).expect(201)).body as Notice;
  }

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
    editor = await staff('CONTENT_EDITOR');
    admin = await staff('ADMIN');
    admin2 = await staff('ADMIN');
    officer = await staff('STAFF');
    const u = await db.prisma.user.create({ data: { phoneE164: '+905391000002' } });
    citizen = { Authorization: `Bearer ${t.app.get(JwtService).sign({ sub: u.id, role: 'CITIZEN', typ: 'citizen' })}` };
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('is off by default: public list empty, detail 404, publishing refused; drafts can be prepared', async () => {
    expect((await http().get('/api/v1/obituaries').expect(200)).body).toEqual({ enabled: false, items: [] });
    const n = await draft();
    await http().get(`/api/v1/obituaries/${n.id}`).expect(404);
    expect((await http().post(`/api/v1/admin/obituaries/${n.id}/publish`).set(admin).expect(409)).body).toMatchObject({ code: 'OBITUARY_DISABLED' });
    expect((await http().get('/api/v1/admin/obituaries/feature').set(editor).expect(200)).body).toMatchObject({ enabled: false });
  });

  it('roles: only content roles manage drafts, only ADMIN switches the feature and publishes', async () => {
    await http().get('/api/v1/admin/obituaries').expect(401);
    await http().get('/api/v1/admin/obituaries').set(citizen).expect(401);
    await http().get('/api/v1/admin/obituaries').set(officer).expect(403);
    await http().put('/api/v1/admin/obituaries/feature').set(editor).send({ enabled: true, approvalNote: 'x y z' }).expect(403);
    await http().put('/api/v1/admin/obituaries/feature').set(admin).send({ enabled: true }).expect(400); // approval reference missing
    await http().put('/api/v1/admin/obituaries/feature').set(admin).send({ enabled: true, approvalNote: '   ' }).expect(400);
    await enable().expect(200);
    const n = await draft();
    await http().post(`/api/v1/admin/obituaries/${n.id}/publish`).set(editor).expect(403);
    expect((await http().get('/api/v1/admin/obituaries/feature').set(admin).expect(200)).body).toMatchObject({ enabled: true, approvalNote: '[ÖRNEK] Belediye yazısı 2026/12' });
    const audit = await db.prisma.auditLog.findMany({ where: { entity: 'feature_flag', entityId: 'obituaries' } });
    expect(audit.map((a) => a.action)).toEqual(['OBITUARIES_ENABLED']);
  });

  it('a draft needs the family request; contact details and insults are refused; a published notice is read-only', async () => {
    await enable().expect(200);
    const bad = await http().post('/api/v1/admin/obituaries').set(editor).send(body({ familyConsentNote: '   ', familyConsentOn: '2999-01-01', deceasedName: '   ', birthYear: 1900 })).expect(400);
    expect((bad.body as { details: { fields: string[] } }).details.fields).toEqual(['deceasedName', 'birthYear', 'familyConsentNote', 'familyConsentOn']);
    const phone = await http().post('/api/v1/admin/obituaries').set(editor).send(body({ message: 'Başsağlığı için 0532 123 45 67', condolencePlace: 'a@b.com' })).expect(400);
    expect((phone.body as { details: { fields: string[] } }).details.fields).toEqual(['message', 'condolencePlace']);
    await http().post('/api/v1/admin/obituaries').set(editor).send(body({ neighborhoodId: '00000000-0000-7000-8000-000000000000' })).expect(400);

    const n = await draft();
    await http().patch(`/api/v1/admin/obituaries/${n.id}`).set(editor).send({ funeralPlace: '[ÖRNEK] Hacı Bayram Camii' }).expect(200);
    await http().patch(`/api/v1/admin/obituaries/${n.id}`).set(editor).send({ message: 'Ara 0533 111 22 33' }).expect(400);
    await http().post(`/api/v1/admin/obituaries/${n.id}/publish`).set(admin2).expect(200);
    expect((await http().patch(`/api/v1/admin/obituaries/${n.id}`).set(editor).send({ funeralPlace: 'x yz' }).expect(409)).body).toMatchObject({ code: 'OBITUARY_NOT_DRAFT' });
    await http().delete(`/api/v1/admin/obituaries/${n.id}`).set(editor).expect(409);
  });

  it('four eyes: the author cannot publish their own notice; another admin can; expiry is set', async () => {
    await enable().expect(200);
    const mine = (await http().post('/api/v1/admin/obituaries').set(admin).send(body()).expect(201)).body as Notice;
    expect((await http().post(`/api/v1/admin/obituaries/${mine.id}/publish`).set(admin).expect(403)).body).toMatchObject({ code: 'OBITUARY_SELF_PUBLISH' });
    const published = (await http().post(`/api/v1/admin/obituaries/${mine.id}/publish`).set(admin2).expect(200)).body as Notice;
    expect(published.status).toBe('PUBLISHED');
    expect(+new Date(published.expiresAt!) - Date.now()).toBeGreaterThan(3 * DAY); // funeral tomorrow + 3 days
    await http().post(`/api/v1/admin/obituaries/${mine.id}/publish`).set(admin2).expect(409);

    const pub = (await http().get(`/api/v1/obituaries/${mine.id}`).expect(200)).body as { deceasedName: string };
    expect(pub.deceasedName).toBe('[ÖRNEK] Ahmet Yılmaz');
    const list = (await http().get('/api/v1/obituaries').expect(200)).body as { enabled: boolean; items: { id: string }[] };
    expect(list.enabled).toBe(true);
    expect(list.items.map((i) => i.id)).toContain(mine.id);
    // The family's written request is internal; it is not on the public notice.
    expect(JSON.stringify(list)).not.toContain('Aile başvurusu');
  });

  it('withdrawal removes the notice at once; expired notices are not shown; closing the feature hides everything', async () => {
    await enable().expect(200);
    const a = await draft();
    const b = await draft();
    await http().post(`/api/v1/admin/obituaries/${a.id}/publish`).set(admin).expect(200);
    await http().post(`/api/v1/admin/obituaries/${b.id}/publish`).set(admin).expect(200);

    await http().post(`/api/v1/admin/obituaries/${a.id}/withdraw`).set(editor).send({ reason: '' }).expect(400);
    await http().post(`/api/v1/admin/obituaries/${a.id}/withdraw`).set(editor).send({ reason: 'Aile talebiyle geri çekildi' }).expect(200);
    await http().get(`/api/v1/obituaries/${a.id}`).expect(404);
    await http().post(`/api/v1/admin/obituaries/${a.id}/withdraw`).set(editor).send({ reason: 'Tekrar' }).expect(409);

    await db.prisma.obituaryNotice.update({ where: { id: b.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await http().get(`/api/v1/obituaries/${b.id}`).expect(404);
    expect(((await http().get('/api/v1/obituaries').expect(200)).body as { items: { id: string }[] }).items.map((i) => i.id)).not.toContain(b.id);

    const c = await draft();
    await http().post(`/api/v1/admin/obituaries/${c.id}/publish`).set(admin).expect(200);
    await http().get(`/api/v1/obituaries/${c.id}`).expect(200);
    await http().put('/api/v1/admin/obituaries/feature').set(admin).send({ enabled: false }).expect(200);
    expect((await http().get('/api/v1/obituaries').expect(200)).body).toEqual({ enabled: false, items: [] });
    await http().get(`/api/v1/obituaries/${c.id}`).expect(404);

    const actions = (await db.prisma.auditLog.findMany({ where: { entity: 'obituary_notice', entityId: a.id }, orderBy: { createdAt: 'asc' } })).map((x) => x.action);
    expect(actions).toEqual(['OBITUARY_CREATED', 'OBITUARY_PUBLISHED', 'OBITUARY_WITHDRAWN']);
  });
});
