import { Logger } from '@nestjs/common';
import type { OpenAPIObject } from '@nestjs/swagger';
import { buildOpenApiDocument } from './app.setup';
import { createDbTestApp, TestApp } from './testing/app';
import { createTestDatabase, describeDb, TestDatabase } from './testing/db';

/** K-103: the panel generates its types from these response schemas (packages/api-contract). */
describeDb('OpenAPI response schemas the panel relies on', () => {
  let db: TestDatabase;
  let t: TestApp;
  let doc: OpenAPIObject;

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
    doc = buildOpenApiDocument(t.app);
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  function schemaOf(path: string, method: 'get' | 'post' | 'put' | 'patch' | 'delete', status: string): unknown {
    const op = doc.paths[path]?.[method] as { responses?: Record<string, { content?: Record<string, { schema?: unknown }> }> } | undefined;
    return op?.responses?.[status]?.content?.['application/json']?.schema;
  }

  it.each([
    ['/api/v1/admin/staff', 'get', '200', { type: 'array', items: { $ref: '#/components/schemas/StaffAccountDto' } }],
    ['/api/v1/admin/staff', 'post', '201', { $ref: '#/components/schemas/CreatedStaffAccountDto' }],
    ['/api/v1/admin/staff/{userId}', 'get', '200', { $ref: '#/components/schemas/StaffAccountDto' }],
    ['/api/v1/admin/staff/{userId}', 'patch', '200', { $ref: '#/components/schemas/StaffAccountDto' }],
    ['/api/v1/admin/staff/{userId}/reset-password', 'post', '200', { $ref: '#/components/schemas/TemporaryPasswordDto' }],
    ['/api/v1/admin/audit-logs', 'get', '200', { $ref: '#/components/schemas/AuditLogPageDto' }],
    ['/api/v1/admin/units', 'get', '200', { type: 'array', items: { $ref: '#/components/schemas/AdminUnitDto' } }],
    ['/api/v1/admin/units/{unitId}/services', 'get', '200', { type: 'array', items: { $ref: '#/components/schemas/AdminServiceDto' } }],
    ['/api/v1/admin/units/{unitId}/appointments', 'get', '200', { type: 'array', items: { $ref: '#/components/schemas/DayListItemDto' } }],
    ['/api/v1/admin/services/{id}', 'get', '200', { $ref: '#/components/schemas/AdminServiceDto' }],
    ['/api/v1/admin/units/{unitId}/slot-exceptions', 'get', '200', { type: 'array', items: { $ref: '#/components/schemas/SlotExceptionViewDto' } }],
    ['/api/v1/admin/slot-exceptions/{id}', 'delete', '200', { $ref: '#/components/schemas/SlotExceptionDeletedDto' }],
    ['/api/v1/admin/services/{id}/templates', 'put', '200', { type: 'array', items: { $ref: '#/components/schemas/SlotTemplateViewDto' } }],
  ] as const)('%s %s → %s', (path, method, status, expected) => {
    expect(schemaOf(path, method, status)).toEqual(expected);
  });

  it('documents nullable fields and nested objects', () => {
    const day = doc.components?.schemas?.DayListItemDto as { properties: Record<string, unknown>; required: string[] };
    expect(day.properties.citizen).toEqual({ $ref: '#/components/schemas/DayListCitizenDto' });
    expect(day.properties.completedAt).toMatchObject({ nullable: true, type: 'string', format: 'date-time' });
    expect(day.required).toEqual(expect.arrayContaining(['id', 'status', 'code', 'startsAt', 'service', 'citizen']));
  });

  it('has no two DTO classes with the same name (one schema would silently replace the other)', () => {
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const staticWarn = jest.spyOn(Logger, 'warn').mockImplementation(() => undefined);
    try {
      buildOpenApiDocument(t.app);
      const messages = [...warn.mock.calls, ...staticWarn.mock.calls].map((c) => String(c[0]));
      expect(messages.filter((m) => m.includes('Duplicate DTO'))).toEqual([]);
    } finally {
      warn.mockRestore();
      staticWarn.mockRestore();
    }
  });
});
