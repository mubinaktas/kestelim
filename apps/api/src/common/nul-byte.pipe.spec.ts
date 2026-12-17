import { ApiError } from './api-error';
import { RejectNulBytePipe } from './nul-byte.pipe';

describe('RejectNulBytePipe (K-123)', () => {
  const pipe = new RejectNulBytePipe();
  const NUL = String.fromCharCode(0);

  it('passes ordinary values through unchanged', () => {
    const body = { a: 'Kestel', n: 1, list: [{ b: 'çarşı' }], nil: null, file: Buffer.from([0, 1, 2]) };
    expect(pipe.transform(body)).toBe(body);
    expect(pipe.transform(undefined)).toBeUndefined();
  });

  it.each([
    ['string', `a${NUL}`],
    ['nested array', { list: [{ deep: [`x${NUL}`] }] }],
    ['object key', { [`k${NUL}`]: 'v' }],
  ])('refuses NUL in a %s', (_name, value) => {
    expect(() => pipe.transform(value)).toThrow(ApiError);
  });
});
