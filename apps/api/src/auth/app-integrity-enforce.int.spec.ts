import { createDbTestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';

jest.setTimeout(30_000);

describeDb('APP_INTEGRITY_MODE=enforce without an adapter (K-122)', () => {
  let db: TestDatabase;

  beforeAll(async () => {
    db = await createTestDatabase();
  }, 90_000);

  afterAll(async () => {
    await db?.drop();
  });

  it('refuses to start, so a missing Play Integrity / App Attest adapter cannot lock every citizen out', async () => {
    await expect(createDbTestApp(db.url, { APP_INTEGRITY_MODE: 'enforce' })).rejects.toThrow(/needs an AppIntegrityVerifier/);
  });
});
