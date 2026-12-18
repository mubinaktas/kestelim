import { StreamableFile } from '@nestjs/common';
import type { Response } from 'express';

/**
 * A file download that is *returned* from the handler (with `@Res({ passthrough: true })`) instead of written to
 * `res`: the response then leaves only after interceptors finished — above all the audit interceptor's row. With
 * `@Res()` the file went out first and the audit write raced it (K-129).
 */
export function download(res: Response, body: Buffer, type: string, filename: string): StreamableFile {
  res.setHeader('Cache-Control', 'private, no-store');
  return new StreamableFile(body, { type, disposition: `attachment; filename="${filename}"` });
}
