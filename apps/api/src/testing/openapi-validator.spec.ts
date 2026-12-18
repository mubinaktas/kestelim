import type { OpenAPIObject } from '@nestjs/swagger';
import { validateAgainstSchema } from './openapi-validator';

const doc = {
  openapi: '3.0.0',
  info: { title: 't', version: '1' },
  paths: {},
  components: {
    schemas: {
      Item: {
        type: 'object',
        required: ['id', 'at', 'kind'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          at: { type: 'string', format: 'date-time' },
          kind: { type: 'string', enum: ['A', 'B'] },
          note: { type: 'string', nullable: true },
          count: { type: 'integer' },
        },
      },
      Page: { type: 'object', required: ['items'], properties: { items: { type: 'array', items: { $ref: '#/components/schemas/Item' } } } },
    },
  },
} as unknown as OpenAPIObject;

const page = { $ref: '#/components/schemas/Page' };
const good = { id: '0192f3a4-0000-7000-8000-000000000001', at: '2026-12-18T09:00:00.000Z', kind: 'A', note: null, count: 2 };

describe('validateAgainstSchema (K-173)', () => {
  it('accepts a matching body, nullable fields and refs', () => {
    expect(validateAgainstSchema(doc, page, { items: [good] })).toEqual({ errors: [], undocumented: [] });
  });

  it('reports missing, mistyped, out-of-enum and badly formatted fields with their path', () => {
    const r = validateAgainstSchema(doc, page, { items: [{ id: 'nope', at: '18.12.2026', kind: 'C', count: 1.5 }] });
    expect([...r.errors].sort()).toEqual(
      [
        '$.items[0].at: not an ISO date-time: 18.12.2026',
        '$.items[0].count: expected integer, got 1.5',
        '$.items[0].id: not a uuid: nope',
        '$.items[0].kind: "C" not in enum',
      ].sort(),
    );
  });

  it('null where the schema does not allow it is an error', () => {
    expect(validateAgainstSchema(doc, page, { items: [{ ...good, count: null }] }).errors).toEqual(['$.items[0].count: null but not nullable']);
  });

  it('lists fields the schema does not mention as undocumented', () => {
    expect(validateAgainstSchema(doc, page, { items: [{ ...good, phone: '+90…' }] }).undocumented).toEqual(['$.items[0].phone']);
  });

  it('a required field that is missing is reported', () => {
    expect(validateAgainstSchema(doc, page, {}).errors).toEqual(['$.items: required but missing']);
  });
});
