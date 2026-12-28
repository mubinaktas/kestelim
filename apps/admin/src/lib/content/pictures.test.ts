import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isPicture, pictureSrc } from './pictures.ts';

test('a picture is an https address or one of the app’s own', () => {
  for (const v of ['https://www.ornek.test/a.webp', 'places/sukraniye.jpg']) assert.ok(isPicture(v), v);
  for (const v of ['http://www.ornek.test/a.webp', 'places/../a.jpg', 'javascript:alert(1)', 'places/a.svg', 'https://a b']) assert.ok(!isPicture(v), v);
  assert.equal(pictureSrc('places/sukraniye.jpg'), '/app/places/sukraniye.jpg');
  assert.equal(pictureSrc('https://www.ornek.test/a.webp'), 'https://www.ornek.test/a.webp');
});

test('the panel holds the same pictures as the app', () => {
  const app = new URL('../../../../mobile/composeApp/src/commonMain/composeResources/files/places/', import.meta.url);
  const own = new URL('../../../public/app/places/', import.meta.url);
  const names = (u: URL) => readdirSync(u).filter((f) => f.endsWith('.jpg')).sort();
  assert.deepEqual(names(own), names(app));
  for (const f of names(app)) assert.ok(readFileSync(new URL(f, own)).equals(readFileSync(new URL(f, app))), f);
});
