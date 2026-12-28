import { film, PLACE } from '../testing/media';
import { isVideo, sanitizeVideo } from './video-sanitizer';

describe('sanitizeVideo (K-279)', () => {
  it('empties what says where and with what it was recorded; everything else keeps its place', () => {
    const input = film();
    const out = sanitizeVideo(input)!;
    expect(out.mime).toBe('video/mp4');
    expect(out.data).toHaveLength(input.length);
    expect(input.includes(PLACE)).toBe(true); // the caller's bytes are left alone
    for (const gone of [PLACE, 'location', 'udta', 'meta']) expect(out.data.includes(gone)).toBe(false);
    expect(out.data.indexOf('mdat')).toBe(input.indexOf('mdat'));
    expect(out.data.subarray(input.indexOf('mdat')).equals(input.subarray(input.indexOf('mdat')))).toBe(true);
    expect(sanitizeVideo(film('qt  '))).toMatchObject({ mime: 'video/quicktime', ext: 'mov' });
  });

  it('refuses pictures and sound in the same container, broken boxes and films without content', () => {
    expect(sanitizeVideo(film('heic'))).toBeNull();
    expect(sanitizeVideo(film('M4A '))).toBeNull();
    const broken = film();
    broken.writeUInt32BE(0x7fffffff, broken.indexOf('moov') - 4);
    expect(sanitizeVideo(broken)).toBeNull();
    expect(sanitizeVideo(film().subarray(0, 60))).toBeNull();
    expect(sanitizeVideo(film('isom', [Buffer.from('<script>')]))).toBeNull();
    expect(isVideo(Buffer.from('RIFF....WEBPVP8 '))).toBe(false);
  });
});
