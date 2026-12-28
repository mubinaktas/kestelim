/**
 * Films of a guest report (K-279), checked by their bytes like photos (image-sanitizer.ts). MP4 and QuickTime only.
 * Phones write the place of the recording into the `udta` and `meta` boxes: these are turned into `free` boxes of the same
 * length and emptied, so every offset in the file stays right and nothing has to be encoded again.
 */
export type VideoMime = 'video/mp4' | 'video/quicktime';
export interface SanitizedVideo {
  mime: VideoMime;
  ext: 'mp4' | 'mov';
  data: Buffer;
  width: null;
  height: null;
}

export const isVideo = (b: Buffer) => b.length >= 12 && b.toString('latin1', 4, 8) === 'ftyp';

/** Still pictures (HEIC, AVIF) and sound files use the same container. */
const NOT_VIDEO = /^(heic|heix|hevc|hevx|heim|heis|mif1|msf1|avif|avis|M4A |M4B |M4P )$/;
/** Boxes that hold other boxes on the way to the metadata. */
const HOLDERS = new Set(['moov', 'trak', 'mdia', 'minf', 'moof', 'traf']);
/** `uuid` is XMP, `XMP_` too; the rest hold names, places and device data. */
const PRIVATE = new Set(['udta', 'meta', 'uuid', 'XMP_']);

/** Null when the bytes are not a well-formed MP4 or QuickTime film. */
export function sanitizeVideo(input: Buffer): SanitizedVideo | null {
  if (!isVideo(input)) return null;
  const brand = input.toString('latin1', 8, 12);
  if (NOT_VIDEO.test(brand)) return null;
  const data = Buffer.from(input);
  const seen = new Set<string>();
  if (!walk(data, 0, data.length, 0, seen) || !seen.has('moov') || !seen.has('mdat')) return null;
  return brand === 'qt  ' ? { mime: 'video/quicktime', ext: 'mov', data, width: null, height: null } : { mime: 'video/mp4', ext: 'mp4', data, width: null, height: null };
}

function walk(b: Buffer, from: number, to: number, depth: number, seen: Set<string>): boolean {
  let at = from;
  while (at < to) {
    // QuickTime may close a holder with four zero bytes.
    if (to - at < 8) return depth > 0 && b.subarray(at, to).every((x) => x === 0);
    let size = b.readUInt32BE(at);
    let head = 8;
    if (size === 1) {
      if (to - at < 16) return false;
      const big = b.readBigUInt64BE(at + 8);
      if (big > BigInt(to - at)) return false;
      size = Number(big);
      head = 16;
    } else if (size === 0) size = to - at;
    if (size < head || size > to - at) return false;
    const type = b.toString('latin1', at + 4, at + 8);
    if (depth === 0) seen.add(type);
    if (PRIVATE.has(type)) {
      b.write('free', at + 4, 'latin1');
      b.fill(0, at + head, at + size);
    } else if (HOLDERS.has(type) && (depth > 6 || !walk(b, at + head, at + size, depth + 1, seen))) return false;
    at += size;
  }
  return true;
}
