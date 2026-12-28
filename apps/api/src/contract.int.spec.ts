import type { OpenAPIObject } from '@nestjs/swagger';
import request from 'supertest';
import { buildOpenApiDocument } from './app.setup';
import { SlotGenerationService } from './appointments/slot-generation.service';
import { DEMO_IDS, seedDemo } from './demo/demo-seed';
import { StaffAuthService } from './staff-auth/staff-auth.service';
import { timeStep, totpAt } from './staff-auth/totp';
import { createDbTestApp, TestApp } from './testing/app';
import { seedReportTopics } from './complaints/report-topics';
import { film } from './complaints/testing/media';
import { createTestDatabase, describeDb, TestDatabase } from './testing/db';
import { validateAgainstSchema } from './testing/openapi-validator';

/**
 * JSON GET routes whose 200 answer has no schema in the OpenAPI document yet (K-173). The panel and the
 * mobile app cannot generate types for them. This list may only shrink: a new route must document its
 * response (`@ApiOkResponse({ type: … })`), and documenting one of these means removing it here.
 */
const UNDOCUMENTED_RESPONSES = [
  '/api/v1/admin/notifications',
  '/api/v1/admin/notifications/{id}',
  '/api/v1/admin/appointment-reports/summary',
  '/api/v1/library/units/{unitId}/resources',
  '/api/v1/library/units/{unitId}/availability',
  '/api/v1/library/units/{unitId}/occupancy',
  '/api/v1/library/reservations/mine',
  '/api/v1/library/reservations/{id}',
  '/api/v1/admin/library/units/{unitId}/reservations',
  '/api/v1/admin/library/units/{unitId}/rules',
  '/api/v1/admin/library/units/{unitId}/resources',
  '/api/v1/library/units/{unitId}/events',
  '/api/v1/library/events/{id}',
  '/api/v1/library/event-registrations/mine',
  '/api/v1/library/event-registrations/{id}',
  '/api/v1/admin/library/units/{unitId}/events',
  '/api/v1/admin/library/events/{id}',
  '/api/v1/admin/library/events/{id}/registrations',
  '/api/v1/admin/dashboard/summary',
  '/api/v1/admin/complaints',
  '/api/v1/admin/complaints/{id}',
  '/api/v1/admin/complaint-reply-templates',
  '/api/v1/admin/complaint-reports/summary',
  '/api/v1/admin/markets',
  '/api/v1/admin/markets/{id}',
  '/api/v1/admin/announcements',
  '/api/v1/admin/announcements/{id}',
  '/api/v1/admin/emergency-contacts',
  '/api/v1/admin/neighborhoods',
  '/api/v1/admin/gallery',
];

const GUEST_KEY = '00000000-0000-4000-8000-000000000279';

/** Not JSON (files, health probes): no schema expected. */
const NON_JSON = /(\.ics|\.csv|\.xlsx)$|^\/health/;

type Op = {
  parameters?: { in: string; name: string; required?: boolean }[];
  responses?: Record<string, { content?: Record<string, { schema?: unknown }> }>;
};

function okSchema(op: Op | undefined, status = '200'): unknown {
  return op?.responses?.[status]?.content?.['application/json']?.schema;
}

/**
 * K-173: the documented contract is what the server really sends. Every resolvable GET route is called on
 * a real PostgreSQL database with demo content (K-107), a real citizen session (SMS OTP) and a real panel
 * session (password + TOTP), plus records created through the API, and each answer is checked against
 * its OpenAPI schema: required fields present, types and formats right, no field the schema does not
 * mention (the clients would not see it, or it would be a leak).
 */
describeDb('API contract: real responses match the OpenAPI document', () => {
  let db: TestDatabase;
  let t: TestApp;
  let doc: OpenAPIObject;
  const tokens = { staff: '', citizen: '' };
  const ids: Record<string, string> = {};
  const http = () => request(t.app.getHttpServer());
  const today = new Date().toISOString().slice(0, 10);

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
    doc = buildOpenApiDocument(t.app);
    const slots = t.app.get(SlotGenerationService);
    await seedReportTopics(db.prisma);
    await seedDemo(db.prisma, { now: new Date(), generateSlots: (id) => slots.generateForService(id) });

    // Panel session: SUPER_ADMIN sees every /admin route.
    const password = 'Masa-Lamba-Kalem-42'; // gitleaks:allow (test fixture)
    const { userId } = await t.app.get(StaffAuthService).createStaff({ email: 'kontrat@example.org', fullName: 'Sözleşme Deneme', role: 'SUPER_ADMIN', password });
    ids.staffUserId = userId;
    const login = await http().post('/api/v1/admin/auth/login').send({ email: 'kontrat@example.org', password }).expect(200);
    const challengeToken = (login.body as { challengeToken: string }).challengeToken;
    const setup = await http().post('/api/v1/admin/auth/totp/setup').send({ challengeToken }).expect(200);
    const activated = await http()
      .post('/api/v1/admin/auth/totp/activate')
      .send({ challengeToken, code: totpAt((setup.body as { secret: string }).secret, timeStep(new Date())) })
      .expect(200);
    tokens.staff = (activated.body as { accessToken: string }).accessToken;

    // Citizen session through SMS OTP.
    await http().post('/api/v1/auth/otp/request').send({ phone: '+905321112233' }).expect(202);
    const verified = await http()
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '+905321112233', code: t.sms.lastCode(), device: { installationId: 'contract-test', platform: 'ANDROID', appVersion: '0.1.0' } })
      .expect(200);
    tokens.citizen = (verified.body as { accessToken: string }).accessToken;
  }, 120_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  const as = (path: string) => `Bearer ${path.includes('/admin/') ? tokens.staff : tokens.citizen}`;

  function expectMatches(label: string, schema: unknown, body: unknown) {
    const r = validateAgainstSchema(doc, schema, body);
    expect({ route: label, errors: r.errors, undocumented: r.undocumented }).toEqual({ route: label, errors: [], undocumented: [] });
  }

  it('writes: booking an appointment and filing a complaint answer in their documented shape', async () => {
    const slotsRes = await http().get(`/api/v1/services/${DEMO_IDS.serviceA}/slots`).expect(200);
    const slot = (slotsRes.body as { id: string; state: string }[]).find((s) => s.state === 'AVAILABLE');
    expect(slot).toBeDefined();
    const booked = await http()
      .post('/api/v1/appointments')
      .set('Authorization', as('/appointments'))
      .set('Idempotency-Key', 'contract-booking-0001')
      .send({ slotId: slot!.id });
    expect([200, 201]).toContain(booked.status);
    expectMatches('POST /appointments', okSchema(doc.paths['/api/v1/appointments']?.post as Op, String(booked.status)), booked.body);
    ids.appointment = (booked.body as { id: string }).id;

    const filed = await http()
      .post('/api/v1/complaints')
      .set('Authorization', as('/complaints'))
      .set('Idempotency-Key', 'contract-complaint-0001')
      .send({ categoryId: DEMO_IDS.categories[0], title: 'Sokak lambası yanmıyor', description: 'Akşamları sokak tamamen karanlık kalıyor.', neighborhoodId: DEMO_IDS.neighborhoods[0] });
    expect([200, 201]).toContain(filed.status);
    expectMatches('POST /complaints', okSchema(doc.paths['/api/v1/complaints']?.post as Op, String(filed.status)), filed.body);
    const created = (filed.body as { complaint: { id: string; trackingNo: string } }).complaint;
    ids.complaint = created.id;
    ids.trackingNo = created.trackingNo;

    // Without an account (K-279): the topic is found by its name.
    const guest = await http()
      .post('/api/v1/complaints/guest')
      .set('X-Report-Key', GUEST_KEY)
      .field({ topic: 'Yol ve kaldırım', neighborhood: 'Yok Böyle', text: '[ÖRNEK] Kaldırım taşı kırık.', name: '[ÖRNEK] Vatandaş', lat: '40.2', lng: '29.21' })
      .attach('files', film(), 'a.mp4');
    expect(guest.status).toBe(201);
    expectMatches('POST /complaints/guest', okSchema(doc.paths['/api/v1/complaints/guest']?.post as Op, '201'), guest.body);
    const saved = await db.prisma.complaint.findUniqueOrThrow({ where: { trackingNo: (guest.body as { complaint: { trackingNo: string } }).complaint.trackingNo }, include: { category: true } });
    expect(saved).toMatchObject({ userId: null, channel: 'APP', contactName: '[ÖRNEK] Vatandaş', addressText: 'Yok Böyle', category: { name: 'Yol ve kaldırım' } });
    expect(saved.guestKey).not.toContain(GUEST_KEY);
  });

  /** Path parameters we can fill from the seed and the records created above. */
  function resolve(path: string): string | null {
    const rules: [RegExp, () => string | undefined][] = [
      [/\/library\/.*\{unitId\}/, () => DEMO_IDS.unitLibrary],
      [/\{unitId\}/, () => DEMO_IDS.unitDesk],
      [/\/units\/\{id\}\/services$/, () => DEMO_IDS.unitDesk],
      [/\/services\/\{id\}/, () => DEMO_IDS.serviceA],
      [/\/announcements\/\{id\}$/, () => DEMO_IDS.announcements[0]],
      [/\/markets\/\{id\}$/, () => DEMO_IDS.market],
      [/^\/api\/v1\/appointments\/\{id\}$/, () => ids.appointment],
      [/\/complaints\/\{trackingNo\}$/, () => ids.trackingNo],
      [/\/admin\/complaints\/\{id\}$/, () => ids.complaint],
      [/\/admin\/staff\/\{userId\}$/, () => ids.staffUserId],
    ];
    let out = path;
    for (const [re, value] of rules) {
      const v = value();
      if (re.test(out) && v) out = out.replace(/\{[A-Za-z]+\}/, v);
    }
    return out.includes('{') ? null : out;
  }

  function requiredQuery(op: Op): Record<string, string> {
    const values: Record<string, string> = {
      date: today,
      neighborhoodId: DEMO_IDS.neighborhoods[0],
      categoryId: DEMO_IDS.categories[0],
      lat: '40.20',
      lng: '29.21',
      startMinute: '600',
      endMinute: '720',
    };
    const q: Record<string, string> = {};
    for (const p of op.parameters ?? []) {
      if (p.in !== 'query' || !p.required) continue;
      if (!(p.name in values)) throw new Error(`contract test: add a value for required query "${p.name}"`);
      q[p.name] = values[p.name];
    }
    return q;
  }

  it('every JSON GET route documents its 200 schema, except the reviewed (shrinking) list', () => {
    const missing = Object.entries(doc.paths)
      .filter(([path, ops]) => !NON_JSON.test(path.replace('/api/v1', '')) && (ops as { get?: Op }).get && !okSchema((ops as { get: Op }).get))
      .map(([path]) => path)
      .sort();
    expect(missing).toEqual([...UNDOCUMENTED_RESPONSES].sort());
  });

  it('every resolvable GET route answers 200 in exactly its documented shape', async () => {
    const checked: string[] = [];
    for (const [path, ops] of Object.entries(doc.paths)) {
      const op = (ops as { get?: Op }).get;
      const schema = okSchema(op);
      if (!op || !schema) continue;
      const url = resolve(path);
      if (!url) continue;
      const res = await http().get(url).query(requiredQuery(op)).set('Authorization', as(path)).set('X-Report-Key', GUEST_KEY);
      expect({ route: path, status: res.status }).toEqual({ route: path, status: 200 });
      expectMatches(`GET ${path}`, schema, res.body);
      checked.push(path);
    }
    // Guard against the test silently checking nothing (e.g. a broken session or seed).
    expect(checked.length).toBeGreaterThanOrEqual(60);
    expect(checked).toEqual(expect.arrayContaining(['/api/v1/appointments/{id}', '/api/v1/complaints/{trackingNo}', '/api/v1/services/{id}']));
  });
});
