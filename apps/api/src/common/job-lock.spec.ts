import { InProcessJobLock } from './job-lock';

describe('InProcessJobLock', () => {
  it('does not run the same job twice at once', async () => {
    const lock = new InProcessJobLock();
    let release!: () => void;
    const first = lock.runExclusive('j', () => new Promise<void>((r) => (release = r)));
    await expect(lock.runExclusive('j', () => Promise.resolve())).resolves.toBe(false);
    release();
    await expect(first).resolves.toBe(true);
    await expect(lock.runExclusive('j', () => Promise.resolve())).resolves.toBe(true);
  });
});
