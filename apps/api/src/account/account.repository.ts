import type { Platform, Role } from '../auth/auth.types';

export interface ProfileRecord {
  id: string;
  phoneE164: string | null;
  fullName: string | null;
  neighborhood: { id: string; name: string } | null;
  role: Role;
  kvkkVersion: string | null;
  kvkkConsentAt: Date | null;
  notifPrefs: unknown;
  createdAt: Date;
}

export interface DeviceRecord {
  id: string;
  installationId: string;
  platform: Platform;
  appVersion: string | null;
  model: string | null;
  hasPushToken: boolean;
  lastSeenAt: Date;
  createdAt: Date;
}

export interface DeviceRegistration {
  installationId: string;
  platform: Platform;
  fcmToken: string | null;
  appVersion: string | null;
  model: string | null;
}

export interface ActivityExport {
  appointments: {
    id: string;
    status: string;
    service: string;
    unit: string;
    startsAt: string;
    channel: string;
    note: string | null;
    satisfactionScore: number | null;
    createdAt: string;
  }[];
  libraryReservations: { id: string; status: string; resource: string; startsAt: string; endsAt: string; satisfactionScore: number | null; createdAt: string }[];
  /** The citizen's complaints with what they wrote themselves (K-049). Staff-internal notes are not personal data of the citizen and stay out. */
  complaints: {
    trackingNo: string;
    kind: string;
    category: string;
    title: string;
    description: string;
    status: string;
    addressText: string | null;
    lat: number | null;
    lng: number | null;
    satisfactionScore: number | null;
    satisfactionNote: string | null;
    createdAt: string;
    resolvedAt: string | null;
    myComments: { text: string; createdAt: string }[];
    photoCount: number;
  }[];
  /** "Ben de yaşıyorum" supports given by the citizen. */
  complaintSupports: { trackingNo: string; createdAt: string }[];
  libraryEventRegistrations: { id: string; status: string; event: string; startsAt: string; seats: number; createdAt: string }[];
  /** Lost & found posts the citizen wrote (K-088), with the contact number they chose to share. */
  lostFoundPosts: {
    id: string;
    kind: string;
    category: string;
    title: string;
    description: string;
    status: string;
    eventDate: string;
    placeText: string | null;
    contactPhone: string | null;
    createdAt: string;
    photoCount: number;
  }[];
  /** Lost & found posts the citizen reported ("bildir", K-126). */
  lostFoundReports: { postId: string; reason: string; note: string | null; createdAt: string }[];
  /** Photo contest (K-089): the entries the citizen sent and the votes they cast. */
  photoContestEntries: { id: string; contest: string; title: string; caption: string | null; locationName: string | null; photographerName: string; status: string; galleryConsentAt: string | null; createdAt: string }[];
  photoContestVotes: { contest: string; entryId: string; votedAt: string }[];
}

/** Persistence for the citizen's own account (profile, consent, devices, deletion). */
export abstract class AccountRepository {
  /** Active accounts only. */
  abstract findProfile(userId: string): Promise<ProfileRecord | null>;
  abstract neighborhoodExists(id: string): Promise<boolean>;
  abstract updateProfile(userId: string, data: { fullName?: string; neighborhoodId?: string | null }): Promise<void>;
  abstract recordKvkkConsent(userId: string, version: string, at: Date): Promise<void>;
  abstract setNotificationPrefs(userId: string, prefs: Record<string, boolean>): Promise<void>;
  /**
   * Upserts the device by (user, installationId). A push token is moved, not copied: if another
   * account had the same token (shared phone, re-login), it is cleared there.
   */
  abstract registerDevice(userId: string, device: DeviceRegistration, at: Date): Promise<{ id: string }>;
  abstract listDevices(userId: string): Promise<DeviceRecord[]>;
  /**
   * In one transaction: status DELETED, phone moved to deleted_phone_e164 (freeing the number),
   * all refresh tokens revoked, devices (push tokens) removed, upcoming appointments and library
   * reservations cancelled (their seats freed). False if not an active account.
   */
  abstract markDeleted(userId: string, at: Date): Promise<boolean>;
  /** Deleted, not yet anonymized accounts whose deletion is older than `deletedBefore`. */
  abstract findDueForAnonymization(deletedBefore: Date, limit: number): Promise<string[]>;
  /**
   * Erases personal fields for good (idempotent). Complaints stay as municipal records but are
   * unlinked from the person; their own comment texts, rating note and supports are removed (K-049).
   */
  abstract anonymize(userId: string, at: Date): Promise<void>;
  /** The user's appointments and library reservations for "Verilerimi indir". */
  abstract exportActivity(userId: string): Promise<ActivityExport>;
  /** OTP rows are kept 24 h (CLAUDE.md §10.1). Returns how many were removed. */
  abstract purgeOtpRequests(createdBefore: Date): Promise<number>;
  /**
   * Refresh-token rows (hash only) whose expiry lies before `expiredBefore`, in batches of `batchSize` so a large
   * backlog never holds one long lock. Returns how many were removed (K-110).
   */
  abstract purgeExpiredRefreshTokens(expiredBefore: Date, batchSize: number): Promise<number>;
}
