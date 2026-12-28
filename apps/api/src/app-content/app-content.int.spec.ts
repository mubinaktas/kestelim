import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import type { Role } from '../auth/auth.types';
import { istanbulDate } from '../common/istanbul-time';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { truncate } from '../testing/truncate';
import type { AdminAppContentItemDto, AdminAppContentPageDto, AppContentPageDto } from './app-content.dto';
import { readSeed, seedAppContent } from './app-content.seed';

describeDb('App content on real PostgreSQL (K-276)', () => {
  let db: TestDatabase;
  let t: TestApp;
  let editor: Record<string, string>;
  const http = () => request(t.app.getHttpServer());
  const ADMIN = '/api/v1/admin/app-content';
  const today = istanbulDate(new Date());

  async function staff(role: Role) {
    const u = await db.prisma.user.create({ data: { role, fullName: `[ÖRNEK] ${role}` } });
    return { Authorization: `Bearer ${t.app.get(JwtService).sign({ sub: u.id, role, typ: 'staff' })}` };
  }
  const base = (over: Record<string, unknown> = {}) => ({ section: 'SUPPORT', title: '[ÖRNEK] Destek', body: 'Açıklama', source: '[ÖRNEK] müdürlük yazısı', sourceCheckedOn: today, ...over });
  const fields = (r: request.Response) => (r.body as { details: { fields: string[] } }).details.fields;

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
    editor = await staff('CONTENT_EDITOR');
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  beforeEach(() => truncate(db.prisma, ['app_content_items']));

  it('starts with everything the app carries, every entry valid by the panel’s own rules, and never overwrites a change', async () => {
    const seed = await readSeed();
    expect(await seedAppContent(db.prisma, seed)).toEqual({ added: seed.length, kept: 0 });
    const list = (await http().get(`${ADMIN}?limit=500`).set(editor).expect(200)).body as AdminAppContentPageDto;
    expect(list.total).toBe(seed.length);
    expect(list.sections.reduce((n, s) => n + s.total, 0)).toBe(seed.length);
    // Saving an entry as it stands must work, or staff could not correct it.
    for (const { id, key, sortOrder, updatedAt, ...item } of list.items) {
      const res = await http().patch(`${ADMIN}/${id}`).set(editor).send(item);
      expect({ key, sortOrder: sortOrder > 0, updatedAt: !!updatedAt, status: res.status }).toEqual({ key, sortOrder: true, updatedAt: true, status: 200 });
    }
    const first = list.items[0];
    await http().patch(`${ADMIN}/${first.id}`).set(editor).send({ title: 'Panelde değişti' }).expect(200);
    await http().delete(`${ADMIN}/${list.items[1].id}`).set(editor).expect(204);
    expect(await seedAppContent(db.prisma, seed)).toEqual({ added: 1, kept: seed.length - 1 });
    expect((await db.prisma.appContentItem.findUniqueOrThrow({ where: { id: first.id } })).title).toBe('Panelde değişti');
  }, 60_000);

  it('citizens see what is visible, by section and in order', async () => {
    const a = (await http().post(ADMIN).set(editor).send(base({ title: 'Birinci' })).expect(201)).body as AdminAppContentItemDto;
    await http().post(ADMIN).set(editor).send(base({ title: 'İkinci' })).expect(201);
    await http().post(ADMIN).set(editor).send(base({ title: 'En üstte', sortOrder: 0 })).expect(201);
    await http().post(ADMIN).set(editor).send(base({ section: 'FAQ', title: 'Soru?' })).expect(201);
    const seen = async (q = '') => ((await http().get(`/api/v1/app-content${q}`).expect(200)).body as AppContentPageDto).items.map((i) => i.title);
    expect(await seen('?section=SUPPORT')).toEqual(['En üstte', 'Birinci', 'İkinci']);
    expect(await seen()).toHaveLength(4);
    await http().patch(`${ADMIN}/${a.id}`).set(editor).send({ active: false }).expect(200);
    expect(await seen('?section=SUPPORT')).toEqual(['En üstte', 'İkinci']);
    const open = await http().get('/api/v1/app-content').expect(200);
    expect(open.headers['cache-control']).toContain('public');
    expect((open.body as AppContentPageDto).items[0]).not.toHaveProperty('source');
    await http().get('/api/v1/app-content?section=CASTLE').expect(400);
    const admin = (await http().get(`${ADMIN}?section=SUPPORT&active=false`).set(editor).expect(200)).body as AdminAppContentPageDto;
    expect(admin.items.map((i) => i.title)).toEqual(['Birinci']);
    expect(admin.sections).toContainEqual({ section: 'SUPPORT', total: 3, hidden: 1 });
    expect(((await http().get(`${ADMIN}?q=soru`).set(editor).expect(200)).body as AdminAppContentPageDto).total).toBe(1);
  });

  it('checks roles, source, links, dates and pictures', async () => {
    await http().get(ADMIN).expect(401);
    await http().post(ADMIN).set(await staff('STAFF')).send(base()).expect(403);
    const refused = async (over: Record<string, unknown>) => http().post(ADMIN).set(editor).send(base(over)).expect(400);
    await refused({ source: undefined });
    await refused({ imageUrl: 'http://example.org/a.jpg' });
    expect(fields(await refused({ sourceCheckedOn: '2099-01-01' }))).toEqual(['sourceCheckedOn']);
    expect(fields(await refused({ title: '    ' }))).toEqual(['title']);
    expect(fields(await refused({ links: 'Aç | javascript:alert(1)' }))).toEqual(['links']);
    expect(fields(await refused({ section: 'DAY' }))).toEqual(['startsOn']);
    expect(fields(await refused({ section: 'PHOTO' }))).toEqual(['imageUrl']);
    expect(fields(await refused({ startsOn: '2027-05-02', endsOn: '2027-05-01' }))).toEqual(['endsOn']);
    expect(fields(await refused({ startsOn: '2027-13-45' }))).toEqual(['startsOn']);
    await http().post(ADMIN).set(editor).send(base({ links: 'Talep | w/request\nSite | https://www.kestel.bel.tr/' })).expect(201);
  });

  it('a new text needs a checked-on day; every change is audited', async () => {
    const { id } = (await http().post(ADMIN).set(editor).send(base()).expect(201)).body as AdminAppContentItemDto;
    expect(fields(await http().patch(`${ADMIN}/${id}`).set(editor).send({ body: 'Yeni' }).expect(400))).toEqual(['sourceCheckedOn']);
    await http().patch(`${ADMIN}/${id}`).set(editor).send({ body: 'Yeni', phone: '0224 000 00 00', sourceCheckedOn: today }).expect(200);
    const cleared = (await http().patch(`${ADMIN}/${id}`).set(editor).send({ phone: null, sourceCheckedOn: today }).expect(200)).body as AdminAppContentItemDto;
    expect(cleared.phone).toBeNull();
    await http().delete(`${ADMIN}/${id}`).set(editor).expect(204);
    await http().delete(`${ADMIN}/${id}`).set(editor).expect(404);
    const actions = (await db.prisma.auditLog.findMany({ where: { entity: 'app_content', entityId: id }, orderBy: { createdAt: 'asc' } })).map((x) => x.action);
    expect(actions).toEqual(['APP_CONTENT_CREATED', 'APP_CONTENT_UPDATED', 'APP_CONTENT_UPDATED', 'APP_CONTENT_DELETED']);
  });
});
