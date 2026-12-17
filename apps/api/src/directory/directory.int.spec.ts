import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import type { Role } from '../auth/auth.types';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';

const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);

interface Cat {
  id: string;
  businessCount: number;
}
interface Biz {
  id: string;
  phone: string | null;
  checkedOn: string;
}

// Several requests per test; leave room when the whole suite runs in parallel.
jest.setTimeout(30_000);

describeDb('Business directory on real PostgreSQL (source rules, visibility, audit)', () => {
  let db: TestDatabase;
  let t: TestApp;
  let editor: Record<string, string>;
  let officer: Record<string, string>;
  let citizen: Record<string, string>;
  let hood: string;
  const http = () => request(t.app.getHttpServer());

  async function staff(role: Role) {
    const u = await db.prisma.user.create({ data: { role, fullName: `[ÖRNEK] ${role}` } });
    return { Authorization: `Bearer ${t.app.get(JwtService).sign({ sub: u.id, role, typ: 'staff' })}` };
  }
  const biz = (categoryId: string, over: Record<string, unknown> = {}) => ({
    categoryId,
    name: '[ÖRNEK] Kestel Fırını',
    address: 'Çarşı Mah. 1. Sok. No:3',
    phone: '0224 371 12 34',
    sourceNote: '[ÖRNEK] İşletme sahibinin sözlü onayı',
    sourceCheckedOn: daysAgo(3),
    ...over,
  });

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
    editor = await staff('CONTENT_EDITOR');
    officer = await staff('STAFF');
    const u = await db.prisma.user.create({ data: { phoneE164: '+905391000001' } });
    citizen = { Authorization: `Bearer ${t.app.get(JwtService).sign({ sub: u.id, role: 'CITIZEN', typ: 'citizen' })}` };
    hood = (await db.prisma.neighborhood.create({ data: { name: '[ÖRNEK] Çarşı' } })).id;
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('only content roles manage the directory', async () => {
    await http().post('/api/v1/admin/directory/categories').send({ name: 'x' }).expect(401);
    await http().post('/api/v1/admin/directory/categories').set(citizen).send({ name: 'Fırın' }).expect(401);
    await http().post('/api/v1/admin/directory/categories').set(officer).send({ name: 'Fırın' }).expect(403);
  });

  it('categories: unique names, hidden when inactive, no delete while businesses exist', async () => {
    const cat = (await http().post('/api/v1/admin/directory/categories').set(editor).send({ name: '[ÖRNEK] Fırın', icon: 'bakery', sortOrder: 2 }).expect(201)).body as Cat;
    expect((await http().post('/api/v1/admin/directory/categories').set(editor).send({ name: '[ÖRNEK] Fırın' }).expect(409)).body).toMatchObject({ code: 'DIRECTORY_CATEGORY_EXISTS' });
    await http().post('/api/v1/admin/directory/categories').set(editor).send({ name: 'Bad icon', icon: 'Bad Icon!' }).expect(400);
    await http().post('/api/v1/admin/directory/businesses').set(editor).send(biz(cat.id)).expect(201);

    expect(((await http().get('/api/v1/directory/categories').expect(200)).body as Cat[]).find((c) => c.id === cat.id)?.businessCount).toBe(1);
    expect((await http().delete(`/api/v1/admin/directory/categories/${cat.id}`).set(editor).expect(409)).body).toMatchObject({ code: 'DIRECTORY_CATEGORY_NOT_EMPTY' });

    await http().patch(`/api/v1/admin/directory/categories/${cat.id}`).set(editor).send({ active: false }).expect(200);
    expect((await http().get('/api/v1/directory/categories').expect(200)).body).toEqual([]);
    expect(((await http().get('/api/v1/directory/businesses').expect(200)).body as { total: number }).total).toBe(0); // inactive category hides its businesses
    await http().patch(`/api/v1/admin/directory/categories/${cat.id}`).set(editor).send({ active: true }).expect(200);
  });

  it('a business needs a source and check date; phone is normalized; bad data is named', async () => {
    const cat = (await http().get('/api/v1/admin/directory/categories').set(editor).expect(200)).body as Cat[];
    const categoryId = cat[0].id;
    const bad = await http().post('/api/v1/admin/directory/businesses').set(editor).send(biz(categoryId, { phone: '12', website: 'javascript:1', lat: 41.0, lng: 29.2, sourceCheckedOn: '2999-01-01' })).expect(400);
    expect((bad.body as { details: { fields: string[] } }).details.fields).toEqual(['phone', 'website', 'lat', 'sourceCheckedOn']);
    await http().post('/api/v1/admin/directory/businesses').set(editor).send({ ...biz(categoryId), sourceNote: undefined }).expect(400);
    await http().post('/api/v1/admin/directory/businesses').set(editor).send(biz('00000000-0000-7000-8000-000000000000')).expect(400);
    await http().post('/api/v1/admin/directory/businesses').set(editor).send(biz(categoryId, { neighborhoodId: '00000000-0000-7000-8000-000000000000' })).expect(400);

    const ok = (await http().post('/api/v1/admin/directory/businesses').set(editor).send(biz(categoryId, { name: '[ÖRNEK] Çarşı Kırtasiye', neighborhoodId: hood, lat: 40.2, lng: 29.2, website: 'https://kirtasiye.example' })).expect(201)).body as Biz;
    expect(ok.phone).toBe('+902243711234');
    expect(ok.checkedOn).toBe(daysAgo(3));
    const audit = await db.prisma.auditLog.findMany({ where: { entity: 'business', entityId: ok.id } });
    expect(audit.map((a) => a.action)).toEqual(['BUSINESS_CREATED']);
  });

  it('public list: search, neighborhood filter, paging; source note stays private', async () => {
    const categoryId = ((await http().get('/api/v1/admin/directory/categories').set(editor).expect(200)).body as Cat[])[0].id;
    const list = (await http().get('/api/v1/directory/businesses?q=kırtas').expect(200)).body as { items: { name: string; neighborhoodName: string }[]; total: number };
    expect(list.total).toBe(1);
    expect(list.items[0]).toMatchObject({ name: '[ÖRNEK] Çarşı Kırtasiye', neighborhoodName: '[ÖRNEK] Çarşı' });
    expect(JSON.stringify(list)).not.toContain('sözlü onay');
    expect(((await http().get(`/api/v1/directory/businesses?neighborhoodId=${hood}`).expect(200)).body as { total: number }).total).toBe(1);
    expect(((await http().get(`/api/v1/directory/businesses?categoryId=${categoryId}&limit=1&page=2`).expect(200)).body as { items: unknown[] }).items).toHaveLength(1);
    await http().get('/api/v1/directory/businesses?q=a').expect(400);
  });

  it('changing a fact (phone, address, hours, web, name) needs a new check date that is not older', async () => {
    const categoryId = ((await http().get('/api/v1/admin/directory/categories').set(editor).expect(200)).body as Cat[])[0].id;
    const b = (await http().post('/api/v1/admin/directory/businesses').set(editor).send(biz(categoryId, { name: '[ÖRNEK] Berber', sourceCheckedOn: daysAgo(10) })).expect(201)).body as Biz;
    const url = `/api/v1/admin/directory/businesses/${b.id}`;

    await http().patch(url).set(editor).send({ phone: '0224 555 00 11' }).expect(400); // no new date
    await http().patch(url).set(editor).send({ phone: '0224 555 00 11', sourceCheckedOn: daysAgo(11) }).expect(400); // older
    await http().patch(url).set(editor).send({ phone: '0224 371 12 34' }).expect(200); // same number, other format of the same value: no change
    const changed = (await http().patch(url).set(editor).send({ phone: '0224 555 00 11', sourceCheckedOn: daysAgo(1) }).expect(200)).body as Biz;
    expect(changed).toMatchObject({ phone: '+902245550011', checkedOn: daysAgo(1) });
    await http().patch(url).set(editor).send({ active: false }).expect(200); // not a fact: allowed without a date
    await http().get(`/api/v1/directory/businesses/${b.id}`).expect(404); // hidden when inactive
    expect(((await http().get('/api/v1/admin/directory/businesses?inactiveOnly=true').set(editor).expect(200)).body as { total: number }).total).toBe(1);

    await http().delete(url).set(editor).expect(204);
    await http().get(url).set(editor).expect(404);
    await http().delete(url).set(editor).expect(404);
    const actions = (await db.prisma.auditLog.findMany({ where: { entity: 'business', entityId: b.id }, orderBy: { createdAt: 'asc' } })).map((a) => a.action);
    expect(actions).toEqual(['BUSINESS_CREATED', 'BUSINESS_UPDATED', 'BUSINESS_UPDATED', 'BUSINESS_UPDATED', 'BUSINESS_DELETED']);
    expect(today()).toBeTruthy();
  });
});
