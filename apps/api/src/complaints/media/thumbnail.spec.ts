import * as jpeg from 'jpeg-js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { boxDownscale, makeThumbnail, THUMB_MAX_EDGE } from './thumbnail';

function halfRedHalfBlue(width: number, height: number): Buffer {
  const data = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const red = x < width / 2;
      data[i] = red ? 255 : 0;
      data[i + 2] = red ? 0 : 255;
      data[i + 3] = 255;
    }
  }
  return data;
}

const pixel = (img: { width: number; data: Uint8Array }, x: number, y: number) => {
  const i = (y * img.width + x) * 4;
  return [img.data[i], img.data[i + 1], img.data[i + 2]];
};

describe('makeThumbnail', () => {
  it('scales a large JPEG to the max edge, keeping aspect ratio and colours', () => {
    const src = Buffer.from(jpeg.encode({ data: halfRedHalfBlue(1000, 500), width: 1000, height: 500 }, 90).data);
    const thumb = makeThumbnail(src, 'image/jpeg')!;
    expect(thumb).toMatchObject({ mime: 'image/jpeg', width: THUMB_MAX_EDGE, height: 160 });
    expect(thumb.data.length).toBeLessThan(src.length);
    const decoded = jpeg.decode(thumb.data, { useTArray: true });
    expect([decoded.width, decoded.height]).toEqual([320, 160]);
    const [r1, , b1] = pixel(decoded, 20, 80);
    const [r2, , b2] = pixel(decoded, 300, 80);
    expect(r1).toBeGreaterThan(200);
    expect(b1).toBeLessThan(60);
    expect(b2).toBeGreaterThan(200);
    expect(r2).toBeLessThan(60);
  });

  it('keeps small images at their size and handles the real fixtures', () => {
    const jpg = readFileSync(join(__dirname, 'fixtures', 'with-gps.jpg'));
    const png = readFileSync(join(__dirname, 'fixtures', 'with-text.png'));
    expect(makeThumbnail(jpg, 'image/jpeg')).toMatchObject({ width: 16, height: 12 });
    expect(makeThumbnail(png, 'image/png')).toMatchObject({ width: 16, height: 12, mime: 'image/jpeg' });
  });

  it('flattens transparent PNG pixels onto white (JPEG has no alpha)', () => {
    const png = new PNG({ width: 4, height: 4 });
    png.data.fill(0); // fully transparent black
    const thumb = makeThumbnail(PNG.sync.write(png), 'image/png')!;
    const [r, g, b] = pixel(jpeg.decode(thumb.data, { useTArray: true }), 1, 1);
    expect(Math.min(r, g, b)).toBeGreaterThan(240);
  });

  it('returns null for WebP (no permissive pure-JS decoder) and throws on corrupt data', () => {
    const webp = readFileSync(join(__dirname, 'fixtures', 'with-exif.webp'));
    expect(makeThumbnail(webp, 'image/webp')).toBeNull();
    expect(() => makeThumbnail(Buffer.from('not a jpeg'), 'image/jpeg')).toThrow();
  });

  it('box downscale averages whole blocks', () => {
    // 4×2 → 2×1: left block (0,100,0,100) avg 50; right block all 200.
    const data = new Uint8Array(4 * 2 * 4);
    const set = (x: number, y: number, v: number) => data.set([v, v, v, 255], (y * 4 + x) * 4);
    set(0, 0, 0);
    set(1, 0, 100);
    set(0, 1, 0);
    set(1, 1, 100);
    for (const [x, y] of [[2, 0], [3, 0], [2, 1], [3, 1]]) set(x, y, 200);
    const out = boxDownscale({ width: 4, height: 2, data }, 2, 1);
    expect([...out]).toEqual([50, 50, 50, 255, 200, 200, 200, 255]);
  });
});
