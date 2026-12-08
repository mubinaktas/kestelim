import { randomInt } from 'node:crypto';

/** No 0/O, 1/I/L, 2/Z, 5/S, 8/B: easy to read aloud and to type for older users (CLAUDE.md §9). */
const ALPHABET = 'ACDEFGHJKMNPQRTUVWXY34679';

export function generateAppointmentCode(length = 6): string {
  let s = '';
  for (let i = 0; i < length; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

/** QR content scanned at the desk: versioned, carries no personal data. */
export function qrPayload(appointmentId: string, code: string): string {
  return `KESTELIM:APPT:1:${appointmentId}:${code}`;
}

export function parseQrPayload(payload: string): { appointmentId: string; code: string } | null {
  const m = /^KESTELIM:APPT:1:([0-9a-f-]{36}):([A-Z0-9]{6})$/.exec(payload.trim());
  return m ? { appointmentId: m[1], code: m[2] } : null;
}
