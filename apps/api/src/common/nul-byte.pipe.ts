import { HttpStatus, PipeTransform } from '@nestjs/common';
import { ApiError } from './api-error';

/**
 * Rejects any string containing U+0000 in body, query or route params with 400 VALIDATION_FAILED
 * (docs/KARARLAR.md K-123). PostgreSQL cannot store NUL in text: without this, such input reached
 * the database and came back as a 500 (found by the OWASP ZAP scan on POST /devices and the panel
 * search filters). No legitimate client sends NUL, so nothing is stripped or rewritten: refused.
 */
export class RejectNulBytePipe implements PipeTransform {
  transform(value: unknown): unknown {
    if (containsNul(value, 0)) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST);
    return value;
  }
}

function containsNul(v: unknown, depth: number): boolean {
  if (typeof v === 'string') return v.includes('\u0000');
  // Request bodies are small (100 kB, K-101) and shallow; the depth bound only guards odd shapes.
  if (depth > 20 || v === null || typeof v !== 'object') return false;
  if (Buffer.isBuffer(v)) return false; // uploaded file bytes are binary by nature
  if (Array.isArray(v)) return v.some((x) => containsNul(x, depth + 1));
  return Object.entries(v as Record<string, unknown>).some(([k, x]) => k.includes('\u0000') || containsNul(x, depth + 1));
}
