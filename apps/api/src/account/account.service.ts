import { HttpStatus, Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { AUTH_CONFIG, AuthConfig } from '../auth/auth.types';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { maskPhone } from '../common/phone';
import { AccountRepository, DeviceRegistration, ProfileRecord } from './account.repository';
import { DeletionJournalService } from './deletion-journal.service';
import { NotificationSettings, NOTIFICATION_TOPICS, parseNotificationSettings } from './notification-settings';

export interface Profile {
  id: string;
  phone: string | null;
  fullName: string | null;
  neighborhood: { id: string; name: string } | null;
  kvkk: { currentVersion: string; acceptedVersion: string | null; acceptedAt: string | null; consentRequired: boolean };
  notificationSettings: NotificationSettings;
  createdAt: string;
}

export interface RequestMeta {
  ip: string | null;
  userAgent: string | null;
}

@Injectable()
export class AccountService {
  private readonly logger = new Logger(AccountService.name);

  constructor(
    private readonly repo: AccountRepository,
    private readonly audit: AuditService,
    private readonly clock: Clock,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
    @Optional() private readonly journal?: DeletionJournalService,
  ) {}

  async getProfile(userId: string): Promise<Profile> {
    return this.toProfile(await this.mustFind(userId));
  }

  async updateProfile(userId: string, patch: { fullName?: string; neighborhoodId?: string | null }): Promise<Profile> {
    await this.mustFind(userId);
    const data: { fullName?: string; neighborhoodId?: string | null } = {};
    if (patch.fullName !== undefined) data.fullName = patch.fullName.replace(/\s+/g, ' ').trim();
    if (patch.neighborhoodId !== undefined) {
      if (patch.neighborhoodId !== null && !(await this.repo.neighborhoodExists(patch.neighborhoodId))) {
        throw new ApiError('NEIGHBORHOOD_NOT_FOUND', HttpStatus.BAD_REQUEST);
      }
      data.neighborhoodId = patch.neighborhoodId;
    }
    if (Object.keys(data).length > 0) await this.repo.updateProfile(userId, data);
    return this.getProfile(userId);
  }

  /** The client must send the version it displayed; a stale screen cannot accept a newer notice. */
  async acceptKvkk(userId: string, version: string, meta: RequestMeta): Promise<Profile> {
    await this.mustFind(userId);
    if (version !== this.config.kvkkNoticeVersion) {
      throw new ApiError('KVKK_VERSION_MISMATCH', HttpStatus.CONFLICT, { currentVersion: this.config.kvkkNoticeVersion });
    }
    await this.repo.recordKvkkConsent(userId, version, this.clock.now());
    await this.audit.record({ actorId: userId, action: 'KVKK_CONSENT_GIVEN', entity: 'user', entityId: userId, diff: { version }, ...meta });
    return this.getProfile(userId);
  }

  async getNotificationSettings(userId: string): Promise<NotificationSettings> {
    return parseNotificationSettings((await this.mustFind(userId)).notifPrefs);
  }

  async setNotificationSettings(userId: string, input: Record<string, boolean>): Promise<NotificationSettings> {
    await this.mustFind(userId);
    const prefs: Record<string, boolean> = {};
    for (const topic of NOTIFICATION_TOPICS) prefs[topic] = input[topic] === true;
    await this.repo.setNotificationPrefs(userId, prefs);
    return parseNotificationSettings(prefs);
  }

  async registerDevice(userId: string, device: DeviceRegistration): Promise<{ id: string }> {
    await this.mustFind(userId);
    return this.repo.registerDevice(userId, device, this.clock.now());
  }

  /**
   * "Hesabımı sil" (CLAUDE.md §10.1, Play/App Store requirement): immediate logout everywhere,
   * the phone number is freed at once, personal data is anonymized after the grace period.
   */
  async deleteAccount(userId: string, meta: RequestMeta): Promise<void> {
    const profile = await this.mustFind(userId);
    const at = this.clock.now();
    if (!(await this.repo.markDeleted(userId, at))) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    // Outside the database too, so a restore from an older backup cannot bring the account back (K-114).
    await this.journal?.record(userId, at);
    await this.audit.record({ actorId: userId, action: 'ACCOUNT_DELETED', entity: 'user', entityId: userId, ...meta });
    this.logger.log(`Account deleted user=${userId} phone=${maskPhone(profile.phoneE164 ?? '')}`);
  }

  /** "Verilerimi indir": everything we hold about the user, as JSON. */
  async exportData(userId: string, meta: RequestMeta): Promise<Record<string, unknown>> {
    const record = await this.mustFind(userId);
    const [devices, activity] = await Promise.all([this.repo.listDevices(userId), this.repo.exportActivity(userId)]);
    await this.audit.record({ actorId: userId, action: 'PERSONAL_DATA_EXPORTED', entity: 'user', entityId: userId, ...meta });
    return {
      format: 'kestelim-personal-data/v1',
      generatedAt: this.clock.now().toISOString(),
      dataController: 'Veri sorumlusu bilgisi belediye ile sözleşme sonrası eklenecektir (docs/KVKK).',
      account: {
        id: record.id,
        phone: record.phoneE164,
        fullName: record.fullName,
        neighborhood: record.neighborhood,
        createdAt: record.createdAt.toISOString(),
      },
      kvkkConsent: {
        version: record.kvkkVersion,
        acceptedAt: record.kvkkConsentAt?.toISOString() ?? null,
      },
      notificationSettings: parseNotificationSettings(record.notifPrefs),
      devices: devices.map((d) => ({
        installationId: d.installationId,
        platform: d.platform,
        appVersion: d.appVersion,
        model: d.model,
        pushEnabled: d.hasPushToken,
        firstSeenAt: d.createdAt.toISOString(),
        lastSeenAt: d.lastSeenAt.toISOString(),
      })),
      appointments: activity.appointments,
      libraryReservations: activity.libraryReservations,
      complaints: activity.complaints,
      complaintSupports: activity.complaintSupports,
      libraryEventRegistrations: activity.libraryEventRegistrations,
      lostFoundPosts: activity.lostFoundPosts,
      lostFoundReports: activity.lostFoundReports,
      photoContestEntries: activity.photoContestEntries,
      photoContestVotes: activity.photoContestVotes,
    };
  }

  private async mustFind(userId: string): Promise<ProfileRecord> {
    const p = await this.repo.findProfile(userId);
    if (!p) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return p;
  }

  private toProfile(r: ProfileRecord): Profile {
    const current = this.config.kvkkNoticeVersion;
    return {
      id: r.id,
      phone: r.phoneE164,
      fullName: r.fullName,
      neighborhood: r.neighborhood,
      kvkk: {
        currentVersion: current,
        acceptedVersion: r.kvkkVersion,
        acceptedAt: r.kvkkConsentAt?.toISOString() ?? null,
        consentRequired: r.kvkkConsentAt === null || r.kvkkVersion !== current,
      },
      notificationSettings: parseNotificationSettings(r.notifPrefs),
      createdAt: r.createdAt.toISOString(),
    };
  }
}
