import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  AccountRepository,
  ActivityExport,
  DeviceRecord,
  DeviceRegistration,
  ProfileRecord,
} from '../account.repository';

@Injectable()
export class PrismaAccountRepository extends AccountRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findProfile(userId: string): Promise<ProfileRecord | null> {
    const u = await this.prisma.user.findFirst({
      where: { id: userId, status: 'ACTIVE' },
      select: {
        id: true,
        phoneE164: true,
        fullName: true,
        role: true,
        kvkkVersion: true,
        kvkkConsentAt: true,
        notifPrefs: true,
        createdAt: true,
        neighborhood: { select: { id: true, name: true } },
      },
    });
    return u ?? null;
  }

  async neighborhoodExists(id: string): Promise<boolean> {
    return (await this.prisma.neighborhood.count({ where: { id } })) > 0;
  }

  async updateProfile(userId: string, data: { fullName?: string; neighborhoodId?: string | null }): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data });
  }

  async recordKvkkConsent(userId: string, version: string, at: Date): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { kvkkVersion: version, kvkkConsentAt: at } });
  }

  async setNotificationPrefs(userId: string, prefs: Record<string, boolean>): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { notifPrefs: prefs } });
  }

  async registerDevice(userId: string, d: DeviceRegistration, at: Date): Promise<{ id: string }> {
    return this.prisma.$transaction(async (tx) => {
      if (d.fcmToken) {
        await tx.device.updateMany({
          where: { fcmToken: d.fcmToken, NOT: { userId, installationId: d.installationId } },
          data: { fcmToken: null },
        });
      }
      const data = { platform: d.platform, fcmToken: d.fcmToken, appVersion: d.appVersion, model: d.model, lastSeenAt: at };
      return tx.device.upsert({
        where: { userId_installationId: { userId, installationId: d.installationId } },
        create: { userId, installationId: d.installationId, ...data },
        update: data,
        select: { id: true },
      });
    });
  }

  async listDevices(userId: string): Promise<DeviceRecord[]> {
    const rows = await this.prisma.device.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } });
    return rows.map((r) => ({
      id: r.id,
      installationId: r.installationId,
      platform: r.platform,
      appVersion: r.appVersion,
      model: r.model,
      hasPushToken: r.fcmToken !== null,
      lastSeenAt: r.lastSeenAt,
      createdAt: r.createdAt,
    }));
  }

  async markDeleted(userId: string, at: Date): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findFirst({ where: { id: userId, status: 'ACTIVE' }, select: { phoneE164: true } });
      if (!user) return false;
      const updated = await tx.user.updateMany({
        where: { id: userId, status: 'ACTIVE' },
        data: { status: 'DELETED', deletedAt: at, deletedPhoneE164: user.phoneE164, phoneE164: null },
      });
      if (updated.count !== 1) return false;
      await tx.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: at } });
      await tx.device.deleteMany({ where: { userId } });
      // Event reminders are only a convenience; nothing to keep (K-083).
      await tx.eventReminder.deleteMany({ where: { userId } });

      // Free the seats the person will never use (K-028).
      const upcoming = await tx.appointment.findMany({
        where: { userId, status: 'BOOKED', slot: { startsAt: { gt: at } } },
        select: { id: true, slotId: true },
      });
      if (upcoming.length) {
        await tx.appointment.updateMany({
          where: { id: { in: upcoming.map((a) => a.id) }, status: 'BOOKED' },
          data: { status: 'CANCELLED_BY_USER', cancelledAt: at, cancelReason: 'ACCOUNT_DELETED' },
        });
        await tx.$executeRaw`
          UPDATE appointment_slots SET booked_count = GREATEST(booked_count - c.n, 0), updated_at = ${at}
          FROM (SELECT slot_id, count(*)::int AS n FROM unnest(${upcoming.map((a) => a.slotId)}::uuid[]) AS slot_id GROUP BY slot_id) c
          WHERE appointment_slots.id = c.slot_id`;
      }
      await tx.libraryReservation.updateMany({
        where: { userId, status: { in: ['BOOKED', 'CHECKED_IN'] }, endsAt: { gt: at } },
        data: { status: 'CANCELLED', releasedAt: at },
      });
      // Event seats freed here go to the waiting list on the next library housekeeping run (K-037).
      await tx.libraryEventRegistration.updateMany({
        where: { userId, status: { in: ['REGISTERED', 'WAITLISTED'] }, event: { startsAt: { gt: at } } },
        data: { status: 'CANCELLED', cancelledAt: at },
      });
      // Lost & found: a deleted person's open posts come down at once, with the shared phone number and photos
      // (the photo files are deleted by the hourly sweep) — K-088.
      await tx.lostFoundPost.updateMany({
        where: { userId, status: { in: ['PENDING_REVIEW', 'PUBLISHED'] } },
        data: { status: 'CLOSED', closeReason: 'WITHDRAWN', closedAt: at, contactPhone: null },
      });
      // Photo contest (K-089): entries come down at once (files are deleted by the hourly sweep); votes cast for
      // them are deleted so those voters can vote again while voting is open. The person's own votes stay (counted).
      const mine = await tx.photoContestEntry.findMany({ where: { userId, status: { in: ['PENDING_REVIEW', 'APPROVED'] } }, select: { id: true } });
      if (mine.length) {
        await tx.photoContestVote.deleteMany({ where: { entryId: { in: mine.map((e) => e.id) } } });
        await tx.photoContestEntry.updateMany({ where: { id: { in: mine.map((e) => e.id) } }, data: { status: 'WITHDRAWN' } });
      }
      // Gallery copies of the person's contest photos (K-127) are hidden now and deleted by the hourly contest sweep.
      await tx.galleryPhoto.updateMany({ where: { contestEntry: { userId } }, data: { active: false } });
      return true;
    });
  }

  async exportActivity(userId: string): Promise<ActivityExport> {
    const [appointments, reservations, complaints, supports, eventRegistrations, lostFound, lostFoundReports, contestEntries, contestVotes] =
      await Promise.all([
      this.prisma.appointment.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          status: true,
          channel: true,
          note: true,
          satisfactionScore: true,
          createdAt: true,
          slot: { select: { startsAt: true } },
          service: { select: { name: true, unit: { select: { name: true } } } },
        },
      }),
      this.prisma.libraryReservation.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        select: { id: true, status: true, startsAt: true, endsAt: true, satisfactionScore: true, createdAt: true, resource: { select: { name: true } } },
      }),
      this.prisma.complaint.findMany({
        where: { userId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          trackingNo: true,
          kind: true,
          title: true,
          description: true,
          status: true,
          addressText: true,
          lat: true,
          lng: true,
          satisfactionScore: true,
          satisfactionNote: true,
          createdAt: true,
          resolvedAt: true,
          category: { select: { name: true } },
          events: {
            where: { actorId: userId, type: 'COMMENT', visibleToCitizen: true },
            orderBy: { createdAt: 'asc' },
            select: { payload: true, createdAt: true },
          },
          _count: { select: { media: { where: { uploadedBy: userId } } } },
        },
      }),
      this.prisma.complaintSupport.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true, complaint: { select: { trackingNo: true } } },
      }),
      this.prisma.libraryEventRegistration.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        select: { id: true, status: true, seats: true, createdAt: true, event: { select: { title: true, startsAt: true } } },
      }),
      this.prisma.lostFoundPost.findMany({
        where: { userId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { media: { where: { uploadedBy: userId } } } } },
      }),
      this.prisma.lostFoundReport.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        select: { postId: true, reason: true, note: true, createdAt: true },
      }),
      this.prisma.photoContestEntry.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: { contest: { select: { title: true } } },
      }),
      this.prisma.photoContestVote.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: { contest: { select: { title: true } } },
      }),
    ]);
    return {
      appointments: appointments.map((a) => ({
        id: a.id,
        status: a.status,
        service: a.service.name,
        unit: a.service.unit.name,
        startsAt: a.slot.startsAt.toISOString(),
        channel: a.channel,
        note: a.note,
        satisfactionScore: a.satisfactionScore,
        createdAt: a.createdAt.toISOString(),
      })),
      libraryReservations: reservations.map((r) => ({
        id: r.id,
        status: r.status,
        resource: r.resource.name,
        startsAt: r.startsAt.toISOString(),
        endsAt: r.endsAt.toISOString(),
        satisfactionScore: r.satisfactionScore,
        createdAt: r.createdAt.toISOString(),
      })),
      complaints: complaints.map((c) => ({
        trackingNo: c.trackingNo,
        kind: c.kind,
        category: c.category.name,
        title: c.title,
        description: c.description,
        status: c.status,
        addressText: c.addressText,
        lat: c.lat,
        lng: c.lng,
        satisfactionScore: c.satisfactionScore,
        satisfactionNote: c.satisfactionNote,
        createdAt: c.createdAt.toISOString(),
        resolvedAt: c.resolvedAt?.toISOString() ?? null,
        myComments: c.events.flatMap((e) => {
          const p = e.payload;
          const text = p && typeof p === 'object' && !Array.isArray(p) && typeof p.text === 'string' ? p.text : null;
          return text ? [{ text, createdAt: e.createdAt.toISOString() }] : [];
        }),
        photoCount: c._count.media,
      })),
      complaintSupports: supports.map((s) => ({ trackingNo: s.complaint.trackingNo, createdAt: s.createdAt.toISOString() })),
      libraryEventRegistrations: eventRegistrations.map((r) => ({
        id: r.id,
        status: r.status,
        event: r.event.title,
        startsAt: r.event.startsAt.toISOString(),
        seats: r.seats,
        createdAt: r.createdAt.toISOString(),
      })),
      lostFoundPosts: lostFound.map((p) => ({
        id: p.id,
        kind: p.kind,
        category: p.category,
        title: p.title,
        description: p.description,
        status: p.status,
        eventDate: p.eventDate.toISOString().slice(0, 10),
        placeText: p.placeText,
        contactPhone: p.contactPhone,
        createdAt: p.createdAt.toISOString(),
        photoCount: p._count.media,
      })),
      lostFoundReports: lostFoundReports.map((r) => ({ postId: r.postId, reason: r.reason, note: r.note, createdAt: r.createdAt.toISOString() })),
      photoContestEntries: contestEntries.map((e) => ({
        id: e.id,
        contest: e.contest.title,
        title: e.title,
        caption: e.caption,
        locationName: e.locationName,
        photographerName: e.photographerName,
        status: e.status,
        galleryConsentAt: e.galleryConsentAt?.toISOString() ?? null,
        createdAt: e.createdAt.toISOString(),
      })),
      photoContestVotes: contestVotes.map((v) => ({ contest: v.contest.title, entryId: v.entryId, votedAt: v.createdAt.toISOString() })),
    };
  }

  async findDueForAnonymization(deletedBefore: Date, limit: number): Promise<string[]> {
    const rows = await this.prisma.user.findMany({
      where: { status: 'DELETED', anonymizedAt: null, deletedAt: { lte: deletedBefore } },
      select: { id: true },
      orderBy: { deletedAt: 'asc' },
      take: limit,
    });
    return rows.map((r) => r.id);
  }

  async anonymize(userId: string, at: Date): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.user.updateMany({
        where: { id: userId, status: 'DELETED', anonymizedAt: null },
        data: {
          phoneE164: null,
          deletedPhoneE164: null,
          fullName: null,
          neighborhoodId: null,
          notifPrefs: {},
          kvkkVersion: null,
          kvkkConsentAt: null,
          lastLoginAt: null,
          anonymizedAt: at,
        },
      }),
      this.prisma.refreshToken.deleteMany({ where: { userId } }),
      this.prisma.device.deleteMany({ where: { userId } }),
      // Free-text notes may hold personal details; the booking facts stay for statistics.
      this.prisma.appointment.updateMany({ where: { userId }, data: { note: null, idempotencyKey: null } }),
      this.prisma.libraryReservation.updateMany({ where: { userId }, data: { idempotencyKey: null } }),
      // Complaints (K-049): the record stays for the municipality, the person does not.
      // Their own words in the timeline (comments, rating note, reopen reason) are blanked; the
      // event type and time stay so the case history remains readable.
      this.prisma.$executeRaw`
        UPDATE complaint_events SET actor_id = NULL,
          payload = CASE WHEN payload ? 'text' THEN jsonb_set(payload, '{text}', '"[kişisel veri silindi]"') ELSE payload END
        WHERE actor_id = ${userId}::uuid`,
      this.prisma.complaintMedia.updateMany({ where: { uploadedBy: userId }, data: { uploadedBy: null } }),
      this.prisma.complaintSupport.deleteMany({ where: { userId } }),
      this.prisma.complaint.updateMany({
        where: { userId },
        data: { userId: null, satisfactionNote: null, idempotencyKey: null, contactName: null, contactPhone: null },
      }),
      this.prisma.libraryEventRegistration.updateMany({ where: { userId }, data: { idempotencyKey: null } }),
      // Lost & found (K-088): free text may name people, so the text goes too; kind/category/dates stay for statistics.
      this.prisma.lostFoundPost.updateMany({
        where: { userId },
        data: { userId: null, contactPhone: null, idempotencyKey: null, title: '[silindi]', description: '[kişisel veri silindi]', placeText: null },
      }),
      this.prisma.communityMedia.updateMany({ where: { uploadedBy: userId }, data: { uploadedBy: null } }),
      // Reports on others' posts (K-126) keep counting for moderation, without the reporter or their note.
      this.prisma.lostFoundReport.updateMany({ where: { userId }, data: { userId: null, note: null } }),
      // Photo contest (K-089): entries were withdrawn at deletion; their text goes now. Votes stay as anonymous counts.
      this.prisma.photoContestEntry.updateMany({
        where: { userId },
        data: { userId: null, title: '[silindi]', caption: null, locationName: null, photographerName: '[silindi]', idempotencyKey: null },
      }),
      this.prisma.photoContestVote.updateMany({ where: { userId }, data: { userId: null } }),
    ]);
  }

  async purgeExpiredRefreshTokens(expiredBefore: Date, batchSize: number): Promise<number> {
    let total = 0;
    for (;;) {
      const n = await this.prisma.$executeRaw`
        DELETE FROM refresh_tokens WHERE id IN (
          SELECT id FROM refresh_tokens WHERE expires_at < ${expiredBefore} ORDER BY expires_at LIMIT ${batchSize}
        )`;
      total += n;
      if (n < batchSize) return total;
    }
  }

  async purgeOtpRequests(createdBefore: Date): Promise<number> {
    const { count } = await this.prisma.otpRequest.deleteMany({ where: { createdAt: { lt: createdBefore } } });
    return count;
  }
}
