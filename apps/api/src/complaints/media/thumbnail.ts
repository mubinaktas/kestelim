import * as jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

/** Longest edge of a thumbnail in pixels (list views on phones; ~2× a 160 dp cell). */
export const THUMB_MAX_EDGE = 320;
const THUMB_QUALITY = 75;

export interface Thumbnail {
  data: Buffer;
  mime: 'image/jpeg';
  width: number;
  height: number;
}

interface Rgba {
  width: number;
  height: number;
  data: Uint8Array;
}

/**
 * JPEG thumbnail of a sanitized JPEG or PNG (K-081). Pure JavaScript (jpeg-js BSD-3, pngjs MIT):
 * libvips/sharp is LGPL, which docs/LISANSLAR.md rules out. WebP returns null (no permissive
 * pure-JS decoder; the apps upload JPEG) and the client shows the full photo instead.
 * Decoding is bounded (resolution and memory) so a decompression bomb cannot exhaust the worker.
 */
export function makeThumbnail(data: Buffer, mime: string): Thumbnail | null {
  const image = decode(data, mime);
  if (!image) return null;
  const scale = Math.min(1, THUMB_MAX_EDGE / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const pixels = scale === 1 ? image.data : boxDownscale(image, width, height);
  const out = jpeg.encode({ data: flattenOnWhite(pixels), width, height }, THUMB_QUALITY);
  return { data: Buffer.from(out.data), mime: 'image/jpeg', width, height };
}

function decode(data: Buffer, mime: string): Rgba | null {
  if (mime === 'image/jpeg') {
    return jpeg.decode(data, { useTArray: true, formatAsRGBA: true, maxResolutionInMP: 50, maxMemoryUsageInMB: 512 });
  }
  if (mime === 'image/png') {
    const png = PNG.sync.read(data);
    if (png.width * png.height > 50_000_000) throw new Error('png too large');
    return { width: png.width, height: png.height, data: png.data };
  }
  return null;
}

/** Area-average downscale: every source pixel contributes to exactly one target pixel (no aliasing). */
export function boxDownscale(src: Rgba, width: number, height: number): Uint8Array {
  const out = new Uint8Array(width * height * 4);
  const sums = new Float64Array(width * 4);
  const counts = new Uint32Array(width);
  // Precompute which target column each source column lands in.
  const colOf = new Uint32Array(src.width);
  for (let x = 0; x < src.width; x++) colOf[x] = Math.min(width - 1, Math.floor((x * width) / src.width));

  let targetRow = 0;
  for (let y = 0; y < src.height; y++) {
    const ty = Math.min(height - 1, Math.floor((y * height) / src.height));
    if (ty !== targetRow) {
      flushRow(out, sums, counts, targetRow, width);
      targetRow = ty;
    }
    const rowOff = y * src.width * 4;
    for (let x = 0; x < src.width; x++) {
      const tx = colOf[x];
      const s = rowOff + x * 4;
      const d = tx * 4;
      sums[d] += src.data[s];
      sums[d + 1] += src.data[s + 1];
      sums[d + 2] += src.data[s + 2];
      sums[d + 3] += src.data[s + 3];
      counts[tx] += 1;
    }
  }
  flushRow(out, sums, counts, targetRow, width);
  return out;
}

function flushRow(out: Uint8Array, sums: Float64Array, counts: Uint32Array, row: number, width: number): void {
  for (let x = 0; x < width; x++) {
    const n = counts[x] || 1;
    const o = (row * width + x) * 4;
    for (let c = 0; c < 4; c++) out[o + c] = Math.round(sums[x * 4 + c] / n);
  }
  sums.fill(0);
  counts.fill(0);
}

/** JPEG has no alpha: blend transparent PNG pixels onto white instead of black. */
function flattenOnWhite(rgba: Uint8Array): Buffer {
  const out = Buffer.from(rgba);
  for (let i = 0; i < out.length; i += 4) {
    const a = out[i + 3];
    if (a === 255) continue;
    for (let c = 0; c < 3; c++) out[i + c] = Math.round((out[i + c] * a + 255 * (255 - a)) / 255);
    out[i + 3] = 255;
  }
  return out;
}
