import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { Clock } from '../common/clock';
import { APP_TEXTS_TR } from '../common/messages.tr';
import { AppConfigRepository } from './app-config.repositories';
import { compareSemver, isSemver } from './semver';

export type ClientPlatform = 'ANDROID' | 'IOS';

/**
 * Known app_config keys. Values are JSON; a malformed value is ignored (and logged) instead of
 * breaking every client at start-up.
 */
export const APP_CONFIG_KEYS = {
  minVersionAndroid: 'min_version_android',
  minVersionIos: 'min_version_ios',
  latestVersionAndroid: 'latest_version_android',
  latestVersionIos: 'latest_version_ios',
  maintenance: 'maintenance',
} as const;

const versionSchema = z.string().refine(isSemver, 'must be MAJOR.MINOR.PATCH');
const maintenanceSchema = z.object({ enabled: z.boolean(), message: z.string().trim().max(500).optional() });

export interface PlatformVersions {
  /** Older versions must update before they can be used (security-only, CLAUDE.md §11). */
  min: string | null;
  /** Newest published version; older ones see a dismissible "update available" hint. */
  latest: string | null;
}

export interface AppConfigView {
  versions: { android: PlatformVersions; ios: PlatformVersions };
  maintenance: { enabled: boolean; message: string | null };
  features: Record<string, boolean>;
  /** Only when the client sent platform + version. */
  client: { platform: ClientPlatform; version: string; updateRequired: boolean; updateAvailable: boolean } | null;
  serverTime: string;
}

@Injectable()
export class AppConfigService {
  private readonly logger = new Logger(AppConfigService.name);

  constructor(
    private readonly repo: AppConfigRepository,
    private readonly clock: Clock,
  ) {}

  async get(client?: { platform: ClientPlatform; version: string }): Promise<AppConfigView> {
    const [entries, flags] = await Promise.all([this.repo.listConfig(), this.repo.listFeatureFlags()]);
    const raw = new Map(entries.map((e) => [e.key, e.value]));

    const read = <T>(key: string, schema: z.ZodType<T>): T | null => {
      if (!raw.has(key)) return null;
      const parsed = schema.safeParse(raw.get(key));
      if (parsed.success) return parsed.data;
      this.logger.warn(`Ignoring malformed app_config value for key=${key}`);
      return null;
    };

    const versions = {
      android: {
        min: read(APP_CONFIG_KEYS.minVersionAndroid, versionSchema),
        latest: read(APP_CONFIG_KEYS.latestVersionAndroid, versionSchema),
      },
      ios: {
        min: read(APP_CONFIG_KEYS.minVersionIos, versionSchema),
        latest: read(APP_CONFIG_KEYS.latestVersionIos, versionSchema),
      },
    };
    const m = read(APP_CONFIG_KEYS.maintenance, maintenanceSchema);
    const maintenance = m?.enabled
      ? { enabled: true, message: m.message || APP_TEXTS_TR.maintenanceDefault }
      : { enabled: false, message: null };

    let clientView: AppConfigView['client'] = null;
    if (client) {
      const v = client.platform === 'ANDROID' ? versions.android : versions.ios;
      clientView = {
        ...client,
        updateRequired: v.min !== null && compareSemver(client.version, v.min) < 0,
        updateAvailable: v.latest !== null && compareSemver(client.version, v.latest) < 0,
      };
    }

    return {
      versions,
      maintenance,
      features: Object.fromEntries(flags.map((f) => [f.key, f.enabled])),
      client: clientView,
      serverTime: this.clock.now().toISOString(),
    };
  }
}
