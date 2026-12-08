import { PushSender, RecordingPushSender } from '../notifications/push-sender';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { ReminderService } from './reminder.service';

const HOUR = 3_600_000;

describeDb('Appointment reminders on real PostgreSQL', () => {
  let db: TestDatabase;
  let t: TestApp;
  const push = new RecordingPushSender();
  let serviceId: string;
  let unitId: string;
  let seq = 0;

  async function appointment(startsInMs: number, opts: { status?: 'BOOKED' | 'CANCELLED_BY_USER'; remindersOff?: boolean } = {}) {
    seq += 1;
    const user = await db.prisma.user.create({
      data: {
        phoneE164: `+90536${String(seq).padStart(7, '0')}`,
        notifPrefs: opts.remindersOff ? { appointmentReminders: false } : {},
        devices: { create: { installationId: `inst-${seq}-rem`, platform: 'IOS', fcmToken: `tok-rem-${seq}` } },
      },
    });
    const startsAt = new Date(Date.now() + startsInMs + seq * 1000);
    const slot = await db.prisma.appointmentSlot.create({
      data: { serviceId, startsAt, endsAt: new Date(startsAt.getTime() + 20 * 60_000), capacity: 1, bookedCount: 1 },
    });
    return db.prisma.appointment.create({
      data: { userId: user.id, slotId: slot.id, serviceId, unitId, code: 'ACD347', status: opts.status ?? 'BOOKED' },
    });
  }

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url, {}, [[PushSender, push]]);
    unitId = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Birim' } })).id;
    serviceId = (await db.prisma.service.create({ data: { unitId, name: '[ÖRNEK] Hizmet', durationMinutes: 20 } })).id;
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('sends the day and the 2-hour reminder once each, never for cancelled ones or opted-out users', async () => {
    const tomorrow = await appointment(20 * HOUR);
    const soon = await appointment(HOUR);
    const later = await appointment(30 * HOUR);
    const cancelled = await appointment(20 * HOUR, { status: 'CANCELLED_BY_USER' });
    const optedOut = await appointment(20 * HOUR, { remindersOff: true });

    const service = t.app.get(ReminderService);
    const runs = await Promise.all([service.run(), service.run(), service.run()]);
    expect(runs.reduce((n, r) => n + r.day, 0)).toBe(2);
    expect(runs.reduce((n, r) => n + r.hour, 0)).toBe(1);

    const ids = push.sent.map((p) => p.message.data.id).sort();
    expect(ids).toEqual([tomorrow.id, soon.id].sort());
    expect(push.sent.find((p) => p.message.data.id === soon.id)?.message.title).toBe('Randevunuz yaklaşıyor');
    expect(push.sent.find((p) => p.message.data.id === tomorrow.id)?.message.title).toBe('Yarın randevunuz var');

    const rows = await db.prisma.appointment.findMany({ where: { id: { in: [later.id, cancelled.id, optedOut.id] } } });
    const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
    expect(byId[later.id].reminderDaySentAt).toBeNull();
    expect(byId[cancelled.id].reminderDaySentAt).toBeNull();
    expect(byId[optedOut.id].reminderDaySentAt).not.toBeNull(); // claimed, but no push sent

    push.sent.splice(0);
    expect(await service.run()).toEqual({ day: 0, hour: 0 });
    expect(push.sent).toHaveLength(0);
  });
});
