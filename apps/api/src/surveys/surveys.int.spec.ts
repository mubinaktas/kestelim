import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import type { Role } from '../auth/auth.types';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';

const HOUR = 3_600_000;
const iso = (ms: number) => new Date(Date.now() + ms).toISOString();

interface Detail {
  id: string;
  status: string;
  questions: { id: string; options: { id: string }[] }[];
}

describeDb('Surveys on real PostgreSQL (secret ballot, one vote, targeting, results)', () => {
  let db: TestDatabase;
  let t: TestApp;
  let editor: Record<string, string>;
  let hoodA: string;
  let hoodB: string;
  const http = () => request(t.app.getHttpServer());
  let seq = 0;

  async function staff(role: Role) {
    const u = await db.prisma.user.create({ data: { role, fullName: `[ÖRNEK] ${role}` } });
    return { Authorization: `Bearer ${t.app.get(JwtService).sign({ sub: u.id, role, typ: 'staff' })}` };
  }

  async function citizen(neighborhoodId: string | null) {
    seq += 1;
    const u = await db.prisma.user.create({ data: { phoneE164: `+90537${String(seq).padStart(7, '0')}`, neighborhoodId } });
    return { Authorization: `Bearer ${t.app.get(JwtService).sign({ sub: u.id, role: 'CITIZEN', typ: 'citizen' })}` };
  }

  const body = (over: Record<string, unknown> = {}) => ({
    title: '[ÖRNEK] Park anketi',
    description: '[ÖRNEK] Parka ne yapılsın?',
    opensAt: iso(-HOUR),
    closesAt: iso(48 * HOUR),
    questions: [
      { text: 'Öncelik ne olmalı?', kind: 'SINGLE', options: ['Oyun alanı', 'Spor aletleri'] },
      { text: 'Hangi saatlerde kullanırsınız?', kind: 'MULTI', maxChoices: 2, required: false, options: ['Sabah', 'Öğle', 'Akşam'] },
    ],
    ...over,
  });

  async function published(over: Record<string, unknown> = {}): Promise<Detail> {
    const s = (await http().post('/api/v1/admin/surveys').set(editor).send(body(over)).expect(201)).body as Detail;
    await http().post(`/api/v1/admin/surveys/${s.id}/publish`).set(editor).expect(200);
    return s;
  }

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
    editor = await staff('CONTENT_EDITOR');
    hoodA = (await db.prisma.neighborhood.create({ data: { name: '[ÖRNEK] A' } })).id;
    hoodB = (await db.prisma.neighborhood.create({ data: { name: '[ÖRNEK] B' } })).id;
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('drafts are hidden; one vote per account; choices are stored without the voter', async () => {
    const draft = (await http().post('/api/v1/admin/surveys').set(editor).send(body()).expect(201)).body as Detail;
    await http().get(`/api/v1/surveys/${draft.id}`).expect(404);
    const s = await published();
    const c = await citizen(hoodA);
    const [q1, q2] = s.questions;

    await http().post(`/api/v1/surveys/${s.id}/votes`).send({ answers: [] }).expect(401);
    const bad = await http().post(`/api/v1/surveys/${s.id}/votes`).set(c).send({ answers: [{ questionId: q1.id, optionIds: q1.options.map((o) => o.id) }] }).expect(400);
    expect((bad.body as { details: { questionIds: string[] } }).details.questionIds).toEqual([q1.id]);

    const vote = { answers: [{ questionId: q1.id, optionIds: [q1.options[0].id] }, { questionId: q2.id, optionIds: [q2.options[0].id, q2.options[2].id] }] };
    const [r1, r2] = await Promise.all([
      http().post(`/api/v1/surveys/${s.id}/votes`).set(c).send(vote),
      http().post(`/api/v1/surveys/${s.id}/votes`).set(c).send(vote),
    ]);
    expect([r1.status, r2.status].sort()).toEqual([201, 409]);
    expect(await db.prisma.surveyAnswer.count({ where: { surveyId: s.id } })).toBe(3);
    // The answers table has no user or ballot column at all.
    const columns = await db.prisma.$queryRaw<{ column_name: string }[]>`SELECT column_name FROM information_schema.columns WHERE table_name = 'survey_answers'`;
    expect(columns.map((x) => x.column_name).sort()).toEqual(['id', 'option_id', 'question_id', 'survey_id']);

    const mine = await http().get('/api/v1/me/survey-votes').set(c).expect(200);
    expect((mine.body as { surveyId: string }[]).map((v) => v.surveyId)).toEqual([s.id]);

    // Results stay hidden while voting; staff see them, with small neighborhoods folded into "Diğer".
    await http().get(`/api/v1/surveys/${s.id}/results`).expect(403);
    const staffView = await http().get(`/api/v1/admin/surveys/${s.id}/results`).set(editor).expect(200);
    expect(staffView.body).toMatchObject({ ballots: 1, byNeighborhood: [{ neighborhoodId: null, ballots: 1 }] });
    expect((staffView.body as { questions: { options: { percent: number }[] }[] }).questions[1].options.map((o) => o.percent)).toEqual([100, 0, 100]);
  });

  it('neighborhood targeting, closing, public results, edit rules after publishing', async () => {
    const s = await published({ neighborhoodIds: [hoodA] });
    const q1 = s.questions[0];
    const vote = { answers: [{ questionId: q1.id, optionIds: [q1.options[1].id] }] };
    expect((await http().post(`/api/v1/surveys/${s.id}/votes`).set(await citizen(hoodB)).send(vote).expect(403)).body).toMatchObject({
      code: 'SURVEY_NOT_ELIGIBLE',
    });
    await http().post(`/api/v1/surveys/${s.id}/votes`).set(await citizen(null)).send(vote).expect(403);
    await http().post(`/api/v1/surveys/${s.id}/votes`).set(await citizen(hoodA)).send(vote).expect(201);

    const forB = await http().get(`/api/v1/surveys?neighborhoodId=${hoodB}`).expect(200);
    expect((forB.body as { id: string }[]).some((x) => x.id === s.id)).toBe(false);

    await http().patch(`/api/v1/admin/surveys/${s.id}`).set(editor).send({ questions: body().questions }).expect(409);
    await http().patch(`/api/v1/admin/surveys/${s.id}`).set(editor).send({ title: '[ÖRNEK] Park anketi (güncel)' }).expect(200);
    await http().delete(`/api/v1/admin/surveys/${s.id}`).set(editor).expect(409);

    await http().post(`/api/v1/admin/surveys/${s.id}/close`).set(editor).expect(200);
    await http().post(`/api/v1/surveys/${s.id}/votes`).set(await citizen(hoodA)).send(vote).expect(409);
    const results = await http().get(`/api/v1/surveys/${s.id}/results`).expect(200);
    expect(results.body).toMatchObject({ ballots: 1 });
    expect(results.body).not.toHaveProperty('byNeighborhood');
    await http().delete(`/api/v1/admin/surveys/${s.id}`).set(editor).expect(204);

    const actions = (await db.prisma.auditLog.findMany({ where: { entity: 'survey', entityId: s.id }, orderBy: { createdAt: 'asc' } })).map((a) => a.action);
    expect(actions).toEqual(['SURVEY_CREATED', 'SURVEY_PUBLISHED', 'SURVEY_UPDATED', 'SURVEY_CLOSED', 'SURVEY_DELETED']);
  });

  it('validation: window, maxChoices on SINGLE, roles', async () => {
    await http().post('/api/v1/admin/surveys').set(await staff('STAFF')).send(body()).expect(403);
    await http().post('/api/v1/admin/surveys').set(editor).send(body({ closesAt: iso(-2 * HOUR) })).expect(400);
    await http()
      .post('/api/v1/admin/surveys')
      .set(editor)
      .send(body({ questions: [{ text: 'Tek mi?', kind: 'SINGLE', maxChoices: 2, options: ['a', 'b'] }] }))
      .expect(400);
    await http().post('/api/v1/admin/surveys').set(editor).send(body({ questions: [{ text: 'Tek seçenek', kind: 'SINGLE', options: ['a'] }] })).expect(400);
  });
});
