// Drops operations that would end the scan's own identity before the active scan is done (K-123):
// with "DELETE /me" the citizen account is deleted in the first minutes and the rest of the run is
// anonymous. These routes are covered by the guest run (401 path) and by the API's own tests.
//   node infra/zap/filter-openapi.mjs <in.json> <out.json>
import { readFileSync, writeFileSync } from 'node:fs';

const SELF_DESTRUCTIVE = [
  ['delete', '/api/v1/me'],
  ['post', '/api/v1/auth/logout'],
  ['post', '/api/v1/auth/logout-all'],
  ['post', '/api/v1/admin/auth/logout'],
];

const [src, dst] = process.argv.slice(2);
if (!src || !dst) throw new Error('usage: filter-openapi.mjs <in.json> <out.json>');
const doc = JSON.parse(readFileSync(src, 'utf8'));
for (const [method, path] of SELF_DESTRUCTIVE) {
  if (doc.paths?.[path]?.[method]) {
    delete doc.paths[path][method];
    console.log(`filtered ${method.toUpperCase()} ${path}`);
  }
}
writeFileSync(dst, JSON.stringify(doc));
