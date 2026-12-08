import { FakeClock } from '../auth/testing/in-memory-repositories';
import type { NotificationTopic } from '../account/notification-settings';
import type { PushMessage } from '../notifications/push-sender';
import { UserNotifier } from '../notifications/user-notifier';
import { CitizenNotice, citizenPush, PushComplaintNotifier } from './complaint-notifier';
import { COMPLAINT_STATUSES, ComplaintRecord } from './complaint.types';
import { InMemoryComplaintRepository } from './testing/in-memory-complaint.repository';

class RecordingUserNotifier extends UserNotifier {
  readonly calls: { userIds: string[]; message: PushMessage; topic: NotificationTopic | null }[] = [];
  constructor() {
    super(null as never, null as never);
  }
  override notify(userIds: string[], message: PushMessage, topic: NotificationTopic | null): Promise<number> {
    this.calls.push({ userIds, message, topic });
    return Promise.resolve(1);
  }
}

const complaint = (over: Partial<ComplaintRecord> = {}) =>
  ({ id: 'c-1', trackingNo: 'KST-2026-000123', userId: 'u-1', title: 'Gizli başlık', description: 'Gizli metin', ...over }) as ComplaintRecord;

describe('PushComplaintNotifier (K-082)', () => {
  const clock = new FakeClock(new Date('2026-12-08T10:00:00Z'));

  it('has a Turkish text for every status and never includes complaint text', () => {
    for (const to of COMPLAINT_STATUSES) {
      const m = citizenPush(complaint(), { kind: 'STATUS_CHANGED', to });
      expect(m.body).toContain('KST-2026-000123');
      expect(m.body).not.toMatch(/undefined|Gizli/);
    }
    const notices: CitizenNotice[] = [{ kind: 'REPLY' }, { kind: 'MERGED' }];
    for (const n of notices) expect(citizenPush(complaint(), n).data).toEqual({ type: 'complaint', id: 'c-1', trackingNo: 'KST-2026-000123' });
  });

  it('pushes on the complaintUpdates topic and sets the in-app mark', async () => {
    const repo = new InMemoryComplaintRepository(clock);
    const users = new RecordingUserNotifier();
    const spy = jest.spyOn(repo, 'markCitizenUpdate');
    await new PushComplaintNotifier(users, repo, clock).notifyCitizen(complaint(), { kind: 'STATUS_CHANGED', to: 'RESOLVED' });
    expect(spy).toHaveBeenCalledWith('c-1', clock.now());
    expect(users.calls).toEqual([expect.objectContaining({ userIds: ['u-1'], topic: 'complaintUpdates' })]);
    expect(users.calls[0].message.body).toContain('puan');
  });

  it('skips complaints without an app user (entered by phone for a citizen without an account)', async () => {
    const repo = new InMemoryComplaintRepository(clock);
    const users = new RecordingUserNotifier();
    await new PushComplaintNotifier(users, repo, clock).notifyCitizen(complaint({ userId: null }), { kind: 'REPLY' });
    expect(users.calls).toEqual([]);
  });

  it('still pushes if the in-app mark cannot be written', async () => {
    const repo = new InMemoryComplaintRepository(clock);
    jest.spyOn(repo, 'markCitizenUpdate').mockRejectedValue(new Error('db down'));
    const users = new RecordingUserNotifier();
    await new PushComplaintNotifier(users, repo, clock).notifyCitizen(complaint(), { kind: 'MERGED' });
    expect(users.calls).toHaveLength(1);
  });
});
