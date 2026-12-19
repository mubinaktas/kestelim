import type { OpenAPIObject } from '@nestjs/swagger';

/**
 * Minimal OpenAPI 3.0 response validator for contract tests (docs/KARARLAR.md K-173). Covers the subset
 * @nestjs/swagger emits: $ref, type, properties, required, items, nullable, enum, allOf/oneOf/anyOf,
 * additionalProperties and the date-time/uuid formats. No dependency: ajv does not understand 3.0's `nullable`.
 *
 * `undocumented` lists object fields the server sent that the schema does not mention: the panel and the
 * mobile app generate types from the schema, so such a field is invisible to them (or a leak).
 */
export interface ValidationResult {
  errors: string[];
  undocumented: string[];
}

type Schema = Record<string, unknown>;

const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateAgainstSchema(doc: OpenAPIObject, schema: unknown, value: unknown): ValidationResult {
  const out: ValidationResult = { errors: [], undocumented: [] };
  check(doc, schema as Schema | undefined, value, '$', out, 0);
  return out;
}

function resolve(doc: OpenAPIObject, schema: Schema): Schema {
  let s = schema;
  for (let i = 0; i < 20 && typeof s.$ref === 'string'; i++) {
    const name = s.$ref.replace('#/components/schemas/', '');
    const target = doc.components?.schemas?.[name] as Schema | undefined;
    if (!target) throw new Error(`unresolved $ref ${s.$ref}`);
    s = target;
  }
  return s;
}

function check(doc: OpenAPIObject, raw: Schema | undefined, value: unknown, at: string, out: ValidationResult, depth: number): void {
  if (!raw || depth > 40) return;
  const s = resolve(doc, raw);
  if (value === null) {
    if (s.nullable !== true && !(Array.isArray(s.oneOf) || Array.isArray(s.anyOf))) out.errors.push(`${at}: null but not nullable`);
    return;
  }
  if (Array.isArray(s.allOf)) for (const part of s.allOf as Schema[]) check(doc, part, value, at, out, depth + 1);
  for (const key of ['oneOf', 'anyOf'] as const) {
    const options = s[key] as Schema[] | undefined;
    if (!Array.isArray(options)) continue;
    const results = options.map((o) => {
      const r: ValidationResult = { errors: [], undocumented: [] };
      check(doc, o, value, at, r, depth + 1);
      return r;
    });
    const ok = results.find((r) => r.errors.length === 0);
    if (!ok) out.errors.push(`${at}: matches none of ${key} (${results.map((r) => r.errors[0]).join(' | ')})`);
    else out.undocumented.push(...ok.undocumented);
  }
  if (Array.isArray(s.enum) && !s.enum.includes(value)) out.errors.push(`${at}: ${JSON.stringify(value)} not in enum`);

  const type = s.type as string | undefined;
  switch (type) {
    case 'string':
      if (typeof value !== 'string') return void out.errors.push(`${at}: expected string, got ${typeof value}`);
      if (s.format === 'date-time' && !ISO_DATE_TIME.test(value)) out.errors.push(`${at}: not an ISO date-time: ${value}`);
      if (s.format === 'uuid' && !UUID.test(value)) out.errors.push(`${at}: not a uuid: ${value}`);
      return;
    case 'integer':
      if (!Number.isInteger(value)) out.errors.push(`${at}: expected integer, got ${JSON.stringify(value)}`);
      return;
    case 'number':
      if (typeof value !== 'number') out.errors.push(`${at}: expected number, got ${typeof value}`);
      return;
    case 'boolean':
      if (typeof value !== 'boolean') out.errors.push(`${at}: expected boolean, got ${typeof value}`);
      return;
    case 'array':
      if (!Array.isArray(value)) return void out.errors.push(`${at}: expected array, got ${typeof value}`);
      value.forEach((v, i) => check(doc, s.items as Schema | undefined, v, `${at}[${i}]`, out, depth + 1));
      return;
    default:
      break;
  }
  const props = s.properties as Record<string, Schema> | undefined;
  if (type === 'object' || props) {
    if (typeof value !== 'object' || Array.isArray(value)) return void out.errors.push(`${at}: expected object`);
    const obj = value as Record<string, unknown>;
    for (const req of (s.required as string[] | undefined) ?? []) {
      if (!(req in obj) || obj[req] === undefined) out.errors.push(`${at}.${req}: required but missing`);
    }
    const extra = s.additionalProperties as Schema | boolean | undefined;
    for (const [k, v] of Object.entries(obj)) {
      if (props?.[k]) check(doc, props[k], v, `${at}.${k}`, out, depth + 1);
      else if (extra && typeof extra === 'object') check(doc, extra, v, `${at}.${k}`, out, depth + 1);
      else if (extra !== true && props) out.undocumented.push(`${at}.${k}`);
    }
  }
}
