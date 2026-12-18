/**
 * Reads the role lists of the API's panel endpoints straight from the NestJS sources (apps/api/src): every
 * `@Controller(prefix)` class, its `@Get/@Post/@Put/@Patch/@Delete(path)` methods and the `@StaffAuth(roles)` on the
 * method (or, failing that, on the class). Used only by tests (menu.contract.test.ts) to prove the panel menu never
 * offers a screen whose endpoints would answer 403 (K-071). Text-based on purpose: no Nest/TS compiler needed, and
 * a decorator form it cannot read makes the contract test fail loudly instead of passing silently.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

export type RouteRoles = Map<string, readonly string[]>;

const STAFF_ROLES = ['STAFF', 'UNIT_MANAGER', 'CONTENT_EDITOR', 'LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return walk(p);
    return p.endsWith('.ts') && !p.endsWith('.spec.ts') && !p.endsWith('.test.ts') ? [p] : [];
  });
}

const strings = (list: string) => [...list.matchAll(/'([A-Z_]+)'/g)].map((m) => m[1]);
const join2 = (a: string, b: string) => [a, b].filter(Boolean).join('/').replace(/\/+/g, '/');

export function readApiRoutes(apiSrc: string): RouteRoles {
  const files = walk(apiSrc).map((path) => ({ path, text: readFileSync(path, 'utf8') }));
  const constIn = (text: string, name: string) => new RegExp(`(?:^|\\n)\\s*(?:export\\s+)?const\\s+${name}\\b[^=]*=\\s*\\[([^\\]]*)\\]`).exec(text)?.[1];

  // An array literal: quoted roles plus `...NAME` spreads of other role lists (e.g. `['UNIT_MANAGER', ...ADMINS]`).
  const list = (body: string, text: string, where: string): readonly string[] => [
    ...strings(body),
    ...[...body.matchAll(/\.\.\.([A-Za-z_][A-Za-z0-9_]*)/g)].flatMap((m) => named(m[1], text, where)),
  ];
  const named = (name: string, text: string, where: string): readonly string[] => {
    const local = constIn(text, name);
    if (local !== undefined) return list(local, text, where);
    for (const f of files) {
      const exported = new RegExp(`export\\s+const\\s+${name}\\b[^=]*=\\s*\\[([^\\]]*)\\]`).exec(f.text)?.[1];
      if (exported !== undefined) return list(exported, f.text, f.path);
    }
    throw new Error(`cannot resolve role list "${name}" in ${where}`);
  };
  const resolve = (expr: string, text: string, where: string): readonly string[] => {
    const arg = expr.split(/,\s*\{/)[0].trim();
    // No list, or an empty one (`@StaffAuth([], { … })`): every staff role, as in the API's guard.
    if (arg === '' || /^\[\s*\]$/.test(arg)) return STAFF_ROLES;
    if (arg.startsWith('[')) return list(arg, text, where);
    return named(arg, text, where);
  };

  const routes: RouteRoles = new Map();
  for (const { path, text } of files) {
    if (!text.includes('@Controller(')) continue;
    const lines = text.split('\n');
    const classLines = lines.flatMap((l, i) => (/^\s*(?:export\s+)?class\s/.test(l) ? [i] : []));
    for (const [n, at] of classLines.entries()) {
      // Class decorators: the unbroken run of `@…` lines right above `class` (order of @Controller/@StaffAuth varies).
      let top = at;
      while (top > 0 && lines[top - 1].trim().startsWith('@')) top--;
      const head = lines.slice(top, at).join('\n');
      if (!head.includes('@Controller(')) continue;
      const prefix = /@Controller\(\s*'([^']*)'/.exec(head)?.[1] ?? '';
      const classAuth = /@StaffAuth\(([^)]*)\)/.exec(head)?.[1];
      const body = lines.slice(at + 1, classLines[n + 1] ?? lines.length);
      let method: string | null = null;
      let sub = '';
      let auth: string | undefined;
      for (const raw of body) {
        const line = raw.trim();
        const http = /^@(Get|Post|Put|Patch|Delete)\(\s*(?:'([^']*)')?/.exec(line);
        if (http) {
          method = http[1].toUpperCase();
          sub = http[2] ?? '';
          continue;
        }
        const sa = /^@StaffAuth\(([^)]*)\)/.exec(line);
        if (sa) {
          auth = sa[1];
          continue;
        }
        if (line.startsWith('@') || line === '') continue;
        if (method) {
          const expr = auth ?? classAuth;
          if (expr !== undefined) routes.set(`${method} ${join2(prefix, sub)}`, resolve(expr, text, path));
        }
        method = null;
        auth = undefined;
      }
    }
  }
  return routes;
}
