import { connect } from 'node:net';

export type ScanVerdict = { status: 'CLEAN' } | { status: 'INFECTED'; signature: string };

/**
 * Antivirus check for uploaded files (CLAUDE.md §10.2: "antivirüs taraması (ClamAV)"; K-081).
 * `configured: false` means there is no scanner at all: callers must record the file as
 * UNSCANNED and alert, never as CLEAN.
 */
export abstract class VirusScanner {
  abstract readonly configured: boolean;
  /** Throws when the scanner cannot give a verdict (down, timeout, size limit, protocol error). */
  abstract scan(data: Buffer): Promise<ScanVerdict>;
}

export class NoVirusScanner extends VirusScanner {
  readonly configured = false;
  scan(): Promise<ScanVerdict> {
    return Promise.reject(new Error('no virus scanner configured'));
  }
}

const CHUNK = 64 * 1024;

/**
 * clamd over TCP with the INSTREAM command: the bytes are streamed in length-prefixed chunks, so
 * nothing is written to a shared disk. Reply: "stream: OK", "stream: <signature> FOUND" or
 * "... ERROR" (e.g. StreamMaxLength exceeded) → thrown.
 */
export class ClamdVirusScanner extends VirusScanner {
  readonly configured = true;

  constructor(private readonly opts: { host: string; port: number; timeoutMs: number }) {
    super();
  }

  scan(data: Buffer): Promise<ScanVerdict> {
    return new Promise((resolve, reject) => {
      const socket = connect({ host: this.opts.host, port: this.opts.port });
      const replies: Buffer[] = [];
      let settled = false;
      const finish = (err: Error | null, verdict?: ScanVerdict) => {
        if (settled) return;
        settled = true;
        socket.destroy();
        if (err) reject(err);
        else resolve(verdict!);
      };
      socket.setTimeout(this.opts.timeoutMs, () => finish(new Error('clamd timeout')));
      socket.on('error', (err) => finish(err));
      socket.on('data', (chunk: Buffer) => replies.push(chunk));
      socket.on('end', () => {
        try {
          finish(null, parseClamdReply(Buffer.concat(replies).toString('utf8')));
        } catch (err) {
          finish(err as Error);
        }
      });
      socket.on('connect', () => {
        socket.write('zINSTREAM\0');
        for (let off = 0; off < data.length; off += CHUNK) {
          const part = data.subarray(off, off + CHUNK);
          const len = Buffer.alloc(4);
          len.writeUInt32BE(part.length);
          socket.write(len);
          socket.write(part);
        }
        socket.write(Buffer.alloc(4)); // zero-length chunk ends the stream
      });
    });
  }
}

export function parseClamdReply(raw: string): ScanVerdict {
  const reply = raw.replace(/\0/g, '').trim();
  if (/^stream: OK$/.test(reply)) return { status: 'CLEAN' };
  const found = /^stream: (.+) FOUND$/.exec(reply);
  if (found) return { status: 'INFECTED', signature: found[1] };
  throw new Error(`clamd: unexpected reply "${reply.slice(0, 200)}"`);
}

/** Test double. */
export class StubVirusScanner extends VirusScanner {
  verdict: ScanVerdict | Error = { status: 'CLEAN' };
  readonly scanned: number[] = [];
  constructor(readonly configured = true) {
    super();
  }
  scan(data: Buffer): Promise<ScanVerdict> {
    this.scanned.push(data.length);
    return this.verdict instanceof Error ? Promise.reject(this.verdict) : Promise.resolve(this.verdict);
  }
}
