import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sanitizeImage, UnsupportedImageError } from './image-sanitizer';

/**
 * Fixtures were made with Pillow: a 16×12 image carrying EXIF (camera make/model and GPS
 * 40°11′N 29°12′E), a JPEG comment, a PNG text chunk — every value tagged "ORNEK".
 */
const fixture = (name: string) => readFileSync(join(__dirname, 'fixtures', name));
const leaks = (b: Buffer) => /ORNEK|Exif|GPS|XMP/.test(b.toString('latin1'));

describe('sanitizeImage', () => {
  it.each([
    ['with-gps.jpg', 'image/jpeg'],
    ['with-text.png', 'image/png'],
    ['with-exif.webp', 'image/webp'],
  ])('removes EXIF/GPS and text metadata from %s', (name, mime) => {
    const input = fixture(name);
    expect(leaks(input)).toBe(true);
    const out = sanitizeImage(input);
    expect(out.mime).toBe(mime);
    expect(leaks(out.data)).toBe(false);
    expect(out.data.length).toBeLessThan(input.length);
  });

  it('reads the dimensions', () => {
    expect(sanitizeImage(fixture('with-gps.jpg'))).toMatchObject({ width: 16, height: 12, ext: 'jpg' });
    expect(sanitizeImage(fixture('with-text.png'))).toMatchObject({ width: 16, height: 12, ext: 'png' });
  });

  it('keeps the JPEG pixel data byte for byte', () => {
    const input = fixture('with-gps.jpg');
    const out = sanitizeImage(input).data;
    const sos = (b: Buffer) => b.subarray(b.indexOf(Buffer.from([0xff, 0xda])));
    expect(sos(out).equals(sos(input))).toBe(true);
  });

  it('rejects other formats and disguised files by their bytes', () => {
    expect(() => sanitizeImage(fixture('plain.gif'))).toThrow(UnsupportedImageError);
    expect(() => sanitizeImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toThrow(UnsupportedImageError);
    expect(() => sanitizeImage(Buffer.from('%PDF-1.7'))).toThrow(UnsupportedImageError);
    expect(() => sanitizeImage(Buffer.alloc(0))).toThrow(UnsupportedImageError);
  });

  it('rejects truncated or corrupted images', () => {
    const jpg = fixture('with-gps.jpg');
    expect(() => sanitizeImage(jpg.subarray(0, 40))).toThrow(UnsupportedImageError);
    const broken = Buffer.from(jpg);
    broken[2] = 0xff;
    broken[3] = 0xe1;
    broken[4] = 0xff; // segment length far beyond the file
    broken[5] = 0xff;
    expect(() => sanitizeImage(broken)).toThrow(UnsupportedImageError);
    const png = fixture('with-text.png');
    expect(() => sanitizeImage(png.subarray(0, 30))).toThrow(UnsupportedImageError);
    const webp = fixture('with-exif.webp');
    expect(() => sanitizeImage(webp.subarray(0, 20))).toThrow(UnsupportedImageError);
  });
});
