import { AddressInfo, createServer, Server, Socket } from 'node:net';
import { ClamdVirusScanner, parseClamdReply } from './virus-scanner';

/** Minimal clamd: reads "zINSTREAM\0" + length-prefixed chunks, answers like the real daemon. */
function fakeClamd(answer: (payload: Buffer) => string | null): Promise<{ server: Server; port: number; payloads: Buffer[] }> {
  const payloads: Buffer[] = [];
  const server = createServer((socket: Socket) => {
    let buf = Buffer.alloc(0);
    socket.on('data', (chunk: Buffer) => {
      buf = Buffer.concat([buf, chunk]);
      const cmd = 'zINSTREAM\0';
      if (buf.length < cmd.length) return;
      let off = cmd.length;
      const parts: Buffer[] = [];
      while (off + 4 <= buf.length) {
        const len = buf.readUInt32BE(off);
        if (len === 0) {
          const payload = Buffer.concat(parts);
          payloads.push(payload);
          const reply = answer(payload);
          if (reply !== null) socket.end(`${reply}\0`);
          return;
        }
        if (off + 4 + len > buf.length) return;
        parts.push(buf.subarray(off + 4, off + 4 + len));
        off += 4 + len;
      }
    });
  });
  return new Promise((resolve) =>
    server.listen(0, '127.0.0.1', () => resolve({ server, port: (server.address() as AddressInfo).port, payloads })),
  );
}

describe('ClamAV adapter', () => {
  it('parses clamd replies; anything unexpected is an error, never CLEAN', () => {
    expect(parseClamdReply('stream: OK\0')).toEqual({ status: 'CLEAN' });
    expect(parseClamdReply('stream: Eicar-Test-Signature FOUND\0')).toEqual({ status: 'INFECTED', signature: 'Eicar-Test-Signature' });
    expect(() => parseClamdReply('INSTREAM size limit exceeded. ERROR\0')).toThrow(/unexpected reply/);
    expect(() => parseClamdReply('')).toThrow();
  });

  it('streams the whole file in chunks and reports the verdict', async () => {
    const eicar = 'EICAR-STANDARD-ANTIVIRUS-TEST-FILE';
    const { server, port, payloads } = await fakeClamd((p) => (p.includes(eicar) ? 'stream: Eicar-Test-Signature FOUND' : 'stream: OK'));
    try {
      const scanner = new ClamdVirusScanner({ host: '127.0.0.1', port, timeoutMs: 5000 });
      const big = Buffer.alloc(200 * 1024, 7); // > one 64 KiB chunk
      await expect(scanner.scan(big)).resolves.toEqual({ status: 'CLEAN' });
      expect(payloads[0].equals(big)).toBe(true);
      await expect(scanner.scan(Buffer.from(`xx${eicar}xx`))).resolves.toEqual({ status: 'INFECTED', signature: 'Eicar-Test-Signature' });
    } finally {
      server.close();
    }
  });

  it('fails on timeout and when the daemon is unreachable', async () => {
    const { server, port } = await fakeClamd(() => null); // never answers
    try {
      await expect(new ClamdVirusScanner({ host: '127.0.0.1', port, timeoutMs: 1000 }).scan(Buffer.from('x'))).rejects.toThrow(/timeout/);
    } finally {
      server.close();
    }
    await expect(new ClamdVirusScanner({ host: '127.0.0.1', port: 1, timeoutMs: 1000 }).scan(Buffer.from('x'))).rejects.toThrow();
  });
});
