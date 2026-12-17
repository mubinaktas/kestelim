import { JobRegistry } from '../jobs/job-registry';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';

jest.setTimeout(30_000);

describeDb('Community content jobs are registered with the shared job registry (K-088, K-089)', () => {
  let db: TestDatabase;
  let t: TestApp;

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('scan, lost & found sweep and contest sweep are scheduled', () => {
    const registry = t.app.get(JobRegistry);
    for (const name of ['community-media-scan', 'lost-found-sweep', 'photo-contest-sweep']) {
      expect({ name, registered: registry.get(name) !== undefined }).toEqual({ name, registered: true });
    }
  });
});
