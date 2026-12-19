import 'reflect-metadata';
import { RequestMethod } from '@nestjs/common';
import { HEADERS_METADATA, METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { AUTH_REQUIREMENT, AuthRequirement } from '../authz/auth.decorators';
import { USER_RATE_LIMIT, UserRateLimitRule } from '../rate-limit/user-rate-limit';

/**
 * Every HTTP route of every controller, found by scanning the source tree (test helper, K-100, K-171).
 * Used by the authorization inventory and the HTTP policy audit so that a new route cannot ship
 * without a deliberate decision.
 */
export interface DiscoveredRoute {
  /** "GET /pharmacies/duty" (without the /api/v1 prefix). */
  key: string;
  method: string;
  file: string;
  requirement: AuthRequirement | undefined;
  /** Static response headers set with @Header(), lower-cased names. */
  headers: Record<string, string>;
  /** Per-account limit from @UserRateLimit (K-171). */
  userLimit: UserRateLimitRule | undefined;
}

const SRC = path.resolve(__dirname, '..');

function controllerFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return name === 'generated' ? [] : controllerFiles(full);
    return /\.controllers?\.ts$/.test(name) ? [full] : [];
  });
}

function join(...parts: (string | undefined)[]): string {
  const p = parts
    .flatMap((x) => (x ?? '').split('/'))
    .filter(Boolean)
    .join('/');
  return `/${p}`;
}

export function discoverRoutes(): DiscoveredRoute[] {
  const routes: DiscoveredRoute[] = [];
  for (const file of controllerFiles(SRC)) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require(file) as Record<string, unknown>;
    for (const exported of Object.values(mod)) {
      if (typeof exported !== 'function') continue;
      const ctrlPath = Reflect.getMetadata(PATH_METADATA, exported) as string | string[] | undefined;
      if (ctrlPath === undefined) continue;
      const prefixes = Array.isArray(ctrlPath) ? ctrlPath : [ctrlPath];
      const proto = (exported as { prototype: object }).prototype;
      for (const name of Object.getOwnPropertyNames(proto)) {
        const handler = (proto as Record<string, unknown>)[name];
        if (name === 'constructor' || typeof handler !== 'function') continue;
        const method = Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod | undefined;
        const routePath = Reflect.getMetadata(PATH_METADATA, handler) as string | string[] | undefined;
        if (method === undefined || routePath === undefined) continue;
        const requirement =
          (Reflect.getMetadata(AUTH_REQUIREMENT, handler) as AuthRequirement | undefined) ??
          (Reflect.getMetadata(AUTH_REQUIREMENT, exported) as AuthRequirement | undefined);
        const headerList = (Reflect.getMetadata(HEADERS_METADATA, handler) as { name: string; value: string }[] | undefined) ?? [];
        const userLimit = Reflect.getMetadata(USER_RATE_LIMIT, handler) as UserRateLimitRule | undefined;
        const headers = Object.fromEntries(headerList.map((h) => [h.name.toLowerCase(), String(h.value)]));
        for (const prefix of prefixes) {
          for (const p of Array.isArray(routePath) ? routePath : [routePath]) {
            const verb = RequestMethod[method];
            routes.push({ key: `${verb} ${join(prefix, p)}`, method: verb, file: path.relative(SRC, file), requirement, headers, userLimit });
          }
        }
      }
    }
  }
  return routes;
}
