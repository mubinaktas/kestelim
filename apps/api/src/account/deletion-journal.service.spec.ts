import { DisabledObjectStorage } from '../storage/object-storage';
import { DeletionJournalService } from './deletion-journal.service';

describe('DeletionJournalService without object storage', () => {
  it('sync reports the storage as unavailable instead of throwing; record returns false', async () => {
    const svc = new DeletionJournalService(new DisabledObjectStorage(), null as never, null as never, null as never, null as never);
    await expect(svc.sync()).resolves.toEqual({ skipped: 'storage-unavailable' });
    await expect(svc.record('0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b', new Date())).resolves.toBe(false);
  });
});
