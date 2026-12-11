import { createErrorReporter, NoopErrorReporter, SentryErrorReporter } from './error-reporter';

describe('ErrorReporter seam (K-102)', () => {
  it('is a no-op without a DSN and does not load the SDK', () => {
    const load = jest.fn();
    expect(createErrorReporter(undefined, 'production', load)).toBeInstanceOf(NoopErrorReporter);
    expect(load).not.toHaveBeenCalled();
  });

  it('falls back to no-op when the DSN is set but the SDK is missing', () => {
    const r = createErrorReporter('https://k@o.example.test/1', 'production', () => {
      throw new Error('Cannot find module');
    });
    expect(r).toBeInstanceOf(NoopErrorReporter);
  });

  it('initialises without PII and reports masked errors with route + request id only', () => {
    const sdk = { init: jest.fn(), captureException: jest.fn() };
    const r = createErrorReporter('https://k@o.example.test/1', 'staging', () => sdk);
    expect(r).toBeInstanceOf(SentryErrorReporter);
    expect(sdk.init).toHaveBeenCalledWith(expect.objectContaining({ dsn: 'https://k@o.example.test/1', environment: 'staging', sendDefaultPii: false }));

    r.capture(new Error('insert failed for +905321234567'), { requestId: 'r-1', method: 'POST', route: '/api/v1/complaints' });
    const [err, hint] = sdk.captureException.mock.calls[0] as [Error, { tags: Record<string, string>; extra: Record<string, unknown> }];
    expect(err.message).not.toContain('5321234567');
    expect(err.message).toContain('67');
    expect(hint).toEqual({ tags: { route: '/api/v1/complaints', method: 'POST' }, extra: { requestId: 'r-1' } });
  });
});
