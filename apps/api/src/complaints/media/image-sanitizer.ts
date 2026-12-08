/**
 * Validates citizen/staff photos by their bytes (never by the client's Content-Type or file name)
 * and removes metadata before anything is stored (CLAUDE.md §10.2: "vatandaş fotoğraflarından GPS
 * EXIF'i sil"). Pure TypeScript, no native image library: the container structure is walked and
 * metadata blocks are dropped; pixel data is copied unchanged.
 *
 *  - JPEG: drops APP1 (EXIF incl. GPS, XMP), APP2 except ICC_PROFILE, APP3–APP13, APP15 and COM.
 *  - PNG:  keeps only rendering chunks; drops eXIf, tEXt/zTXt/iTXt, tIME and unknown chunks.
 *  - WebP: drops EXIF and XMP chunks and clears their flags in VP8X.
 * Anything else (HEIC, GIF, SVG, PDF …) is rejected; the apps convert to JPEG before upload.
 * EXIF orientation is removed with the rest, so clients must upload pixels already upright.
 */

export type SanitizedMime = 'image/jpeg' | 'image/png' | 'image/webp';

export interface SanitizedImage {
  mime: SanitizedMime;
  ext: 'jpg' | 'png' | 'webp';
  data: Buffer;
  width: number | null;
  height: number | null;
}

export class UnsupportedImageError extends Error {
  constructor(reason: string) {
    super(`Unsupported or malformed image: ${reason}`);
  }
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export function sanitizeImage(input: Buffer): SanitizedImage {
  if (input.length >= 3 && input[0] === 0xff && input[1] === 0xd8 && input[2] === 0xff) return sanitizeJpeg(input);
  if (input.length >= 8 && input.subarray(0, 8).equals(PNG_SIGNATURE)) return sanitizePng(input);
  if (input.length >= 12 && input.toString('latin1', 0, 4) === 'RIFF' && input.toString('latin1', 8, 12) === 'WEBP') {
    return sanitizeWebp(input);
  }
  throw new UnsupportedImageError('unknown format');
}

// ───────────────────────────── JPEG ─────────────────────────────

const SOF_MARKERS = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

function keepJpegSegment(marker: number, payload: Buffer): boolean {
  if (marker === 0xe0) return true; // APP0 JFIF / JFXX
  if (marker === 0xe2) return payload.toString('latin1', 0, 12) === 'ICC_PROFILE\0'; // colour profile only
  if (marker === 0xee) return true; // APP14 Adobe: needed to decode colour transform correctly
  if (marker >= 0xe1 && marker <= 0xef) return false; // EXIF/GPS, XMP, IPTC, maker notes …
  if (marker === 0xfe) return false; // COM
  return true; // DQT, DHT, SOF, DRI, …
}

function sanitizeJpeg(input: Buffer): SanitizedImage {
  const out: Buffer[] = [input.subarray(0, 2)];
  let pos = 2;
  let width: number | null = null;
  let height: number | null = null;

  while (pos < input.length) {
    if (input[pos] !== 0xff) throw new UnsupportedImageError('JPEG marker expected');
    let markerPos = pos + 1;
    while (markerPos < input.length && input[markerPos] === 0xff) markerPos++; // fill bytes
    if (markerPos >= input.length) throw new UnsupportedImageError('JPEG truncated');
    const marker = input[markerPos];
    pos = markerPos + 1;

    if (marker === 0xd9) {
      out.push(Buffer.from([0xff, 0xd9]));
      return { mime: 'image/jpeg', ext: 'jpg', data: Buffer.concat(out), width, height };
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      out.push(Buffer.from([0xff, marker]));
      continue;
    }
    if (pos + 2 > input.length) throw new UnsupportedImageError('JPEG truncated');
    const length = input.readUInt16BE(pos);
    if (length < 2 || pos + length > input.length) throw new UnsupportedImageError('JPEG segment length');
    const payload = input.subarray(pos + 2, pos + length);

    if (SOF_MARKERS.has(marker) && payload.length >= 5) {
      height = payload.readUInt16BE(1);
      width = payload.readUInt16BE(3);
    }
    if (marker === 0xda) {
      // Start of scan: entropy-coded data up to EOI follows; metadata cannot appear inside it.
      out.push(input.subarray(markerPos - 1));
      if (width === null || height === null || width === 0 || height === 0) {
        throw new UnsupportedImageError('JPEG without frame header');
      }
      return { mime: 'image/jpeg', ext: 'jpg', data: Buffer.concat(out), width, height };
    }
    if (keepJpegSegment(marker, payload)) out.push(Buffer.from([0xff, marker]), input.subarray(pos, pos + length));
    pos += length;
  }
  throw new UnsupportedImageError('JPEG without image data');
}

// ───────────────────────────── PNG ─────────────────────────────

const PNG_KEEP = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'gAMA', 'cHRM', 'sRGB', 'iCCP', 'sBIT', 'pHYs', 'bKGD']);

function sanitizePng(input: Buffer): SanitizedImage {
  const out: Buffer[] = [PNG_SIGNATURE];
  let pos = 8;
  let width: number | null = null;
  let height: number | null = null;
  let sawIdat = false;

  while (pos + 12 <= input.length) {
    const length = input.readUInt32BE(pos);
    const type = input.toString('latin1', pos + 4, pos + 8);
    const end = pos + 12 + length;
    if (!/^[A-Za-z]{4}$/.test(type) || end > input.length) throw new UnsupportedImageError('PNG chunk');
    if (type === 'IHDR' && length >= 8) {
      width = input.readUInt32BE(pos + 8);
      height = input.readUInt32BE(pos + 12);
    }
    if (type === 'IDAT') sawIdat = true;
    if (PNG_KEEP.has(type)) out.push(input.subarray(pos, end));
    pos = end;
    if (type === 'IEND') {
      if (!sawIdat || !width || !height) throw new UnsupportedImageError('PNG without image data');
      return { mime: 'image/png', ext: 'png', data: Buffer.concat(out), width, height };
    }
  }
  throw new UnsupportedImageError('PNG truncated');
}

// ───────────────────────────── WebP ─────────────────────────────

function sanitizeWebp(input: Buffer): SanitizedImage {
  const chunks: Buffer[] = [];
  let pos = 12;
  let width: number | null = null;
  let height: number | null = null;
  let sawImage = false;

  while (pos + 8 <= input.length) {
    const fourcc = input.toString('latin1', pos, pos + 4);
    const size = input.readUInt32LE(pos + 4);
    const end = pos + 8 + size + (size % 2);
    if (end > input.length && pos + 8 + size !== input.length) throw new UnsupportedImageError('WebP chunk');
    const chunk = Buffer.from(input.subarray(pos, Math.min(end, input.length)));

    if (fourcc === 'VP8X' && size >= 10) {
      chunk[8] &= ~(0x08 | 0x04); // clear EXIF and XMP flags
      width = chunk.readUIntLE(12, 3) + 1;
      height = chunk.readUIntLE(15, 3) + 1;
    }
    if (fourcc === 'VP8 ' || fourcc === 'VP8L' || fourcc === 'ANIM') sawImage = true;
    if (fourcc !== 'EXIF' && fourcc !== 'XMP ') chunks.push(chunk);
    pos = end;
  }
  if (!sawImage) throw new UnsupportedImageError('WebP without image data');
  const body = Buffer.concat(chunks);
  const header = Buffer.alloc(12);
  header.write('RIFF', 0, 'latin1');
  header.writeUInt32LE(body.length + 4, 4);
  header.write('WEBP', 8, 'latin1');
  return { mime: 'image/webp', ext: 'webp', data: Buffer.concat([header, body]), width, height };
}
