import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { tr } from '../../messages/tr.ts';
import { MENU } from '../nav/menu.ts';
import { APP_SCREENS, APP_SECTIONS, checkAppContent, isAppSection, SITE_PAGES } from './app-content.ts';

const root = join(import.meta.dirname, '../../../..');
const seed = JSON.parse(readFileSync(join(root, 'api/prisma/seed/app-content.json'), 'utf8')) as { section: string; title: string; body: string; imageUrl?: string; links?: string; startsOn?: string; endsOn?: string }[];

test('every screen of the app is looked after in the panel, or it says why not', () => {
  const kt = readFileSync(join(root, 'mobile/composeApp/src/commonMain/kotlin/app/kestelim/web/ui/WebShell.kt'), 'utf8');
  const routes = kt.slice(kt.indexOf('internal object Routes'), kt.indexOf('/** The page of a village'));
  const names = [...routes.matchAll(/const val (\w+) = "w\//g)].map((m) => m[1]);
  assert.ok(names.length > 40, String(names.length));
  assert.deepEqual(Object.keys(APP_SCREENS).sort(), names.sort());
  for (const [name, at] of Object.entries(APP_SCREENS)) {
    if (Array.isArray(at)) assert.ok(at.every(isAppSection), name);
    else if (typeof at === 'object') assert.ok(at.none, name);
    else assert.ok(isAppSection(at) || MENU.some((m) => m.key === at && m.ready), `${name}: ${at}`);
  }
});

test('the sections are the API’s, each with a name, and used by a screen', () => {
  const schema = readFileSync(join(root, 'api/prisma/schema.prisma'), 'utf8');
  const members = /enum AppContentSection \{([^}]*)\}/.exec(schema)![1].trim().split(/\s+/);
  assert.deepEqual([...APP_SECTIONS], members);
  assert.deepEqual(Object.keys(tr.content.app.sections).sort(), [...APP_SECTIONS].sort());
  for (const s of APP_SECTIONS) assert.ok(Object.values(APP_SCREENS).flat().includes(s), s);
});

test('what the app carries passes the form’s rules; only sections read from the site start empty', () => {
  for (const e of seed) assert.equal(checkAppContent({ imageUrl: '', links: '', startsOn: '', endsOn: '', ...e }), null, e.title);
  const filled = new Set(seed.map((e) => e.section));
  assert.deepEqual(APP_SECTIONS.filter((s) => !filled.has(s)), Object.keys(SITE_PAGES));
});

test('problems', () => {
  const ok = { section: 'SUPPORT', title: 'Ad', body: 'Metin', imageUrl: '', links: '', startsOn: '', endsOn: '' };
  assert.equal(checkAppContent(ok), null);
  assert.equal(checkAppContent({ ...ok, title: 'A' }), 'TITLE');
  assert.equal(checkAppContent({ ...ok, body: '' }), 'BODY');
  assert.equal(checkAppContent({ ...ok, imageUrl: 'http://x.org/a.jpg' }), 'IMAGE');
  assert.equal(checkAppContent({ ...ok, section: 'PHOTO' }), 'PHOTO');
  assert.equal(checkAppContent({ ...ok, links: 'Site' }), 'LINKS');
  assert.equal(checkAppContent({ ...ok, links: 'Aç | javascript:alert(1)' }), 'LINKS');
  assert.equal(checkAppContent({ ...ok, links: 'Ara | tel:0224 000 00 00\n\nÖde | pay\nTalep | w/request' }), null);
  assert.equal(checkAppContent({ ...ok, section: 'DAY' }), 'DAY');
  assert.equal(checkAppContent({ ...ok, startsOn: '2027-02-02', endsOn: '2027-02-01' }), 'DATES');
});
