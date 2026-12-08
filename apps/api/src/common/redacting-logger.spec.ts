import { RedactingLogger, scrubError } from './redacting-logger';

/** CLAUDE.md §10.2: phones in logs are masked except the last two digits — also inside errors (K-101). */
describe('RedactingLogger', () => {
  let out: string[];
  let spies: jest.SpyInstance[];

  beforeEach(() => {
    out = [];
    const capture = (chunk: string | Uint8Array) => {
      out.push(String(chunk));
      return true;
    };
    spies = [jest.spyOn(process.stdout, 'write').mockImplementation(capture), jest.spyOn(process.stderr, 'write').mockImplementation(capture)];
  });
  afterEach(() => spies.forEach((s) => s.mockRestore()));

  it('masks phones in plain messages, objects and Error messages and stacks', () => {
    const logger = new RedactingLogger({ json: false, colors: false });
    logger.log('OTP sent to +905321234567');
    logger.warn({ phone: '+905321234567', note: 'aradı: 0532 123 45 67' });
    logger.error(new Error('duplicate key phone_e164=(+905321234567)'));
    const text = out.join('');
    expect(text).not.toMatch(/532\s?123/);
    expect(text).toContain('67');
    expect(text.match(/\*{5,}67/g)?.length).toBeGreaterThanOrEqual(4);
  });

  it('masks in JSON (production) mode too', () => {
    const logger = new RedactingLogger({ json: true, colors: false });
    logger.error({ err: 'insert failed for 05321234567', requestId: 'r-1' }, 'Unhandled error');
    const text = out.join('');
    expect(text).not.toContain('5321234567');
    expect(text).toContain('r-1');
  });

  it('scrubError keeps the name and stack shape', () => {
    const e = new TypeError('bad +905321234567');
    const s = scrubError(e);
    expect(s.name).toBe('TypeError');
    expect(s.message).not.toContain('5321234567');
    expect(s.stack).toContain('redacting-logger.spec');
    expect(s.stack).not.toContain('5321234567');
  });
});
