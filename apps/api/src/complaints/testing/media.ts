/** Invented files for tests: a small JPEG and an MP4 skeleton, both with a place written into their metadata. */
export const PLACE = '+40.1987+029.2123/';

const box = (type: string, ...parts: Buffer[]) => {
  const body = Buffer.concat(parts);
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length + 8);
  head.write(type, 4, 'latin1');
  return Buffer.concat([head, body]);
};

export function film(brand = 'isom', extra: Buffer[] = []): Buffer {
  const place = box('udta', box('\u00a9xyz', Buffer.from(PLACE)));
  const apple = box('meta', box('keys', Buffer.from('com.apple.quicktime.location.ISO6709')), box('ilst', Buffer.from(PLACE)));
  return Buffer.concat([
    box('ftyp', Buffer.from(`${brand}\0\0\0\0`, 'latin1')),
    box('moov', box('mvhd', Buffer.alloc(100, 1)), box('trak', box('tkhd', Buffer.alloc(84, 2)), place, Buffer.alloc(4)), place, apple),
    box('mdat', Buffer.alloc(64, 3)),
    ...extra,
  ]);
}

export function jpegWithPlace(): Buffer {
  const exif = Buffer.from(`Exif\0\0${PLACE}`, 'latin1');
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1, 0, exif.length + 2]), exif]);
  const sof = Buffer.from([0xff, 0xc0, 0, 11, 8, 0, 2, 0, 3, 1, 1, 0x11, 0]);
  const sos = Buffer.from([0xff, 0xda, 0, 8, 1, 1, 0, 0, 63, 0, 0x12, 0x34, 0xff, 0xd9]);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app1, sof, sos]);
}
