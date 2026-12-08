// Abstract class doubles as the Nest DI token; Prisma implementation in ./prisma,
// in-memory one (for tests) in ./testing.

export interface AppConfigEntry {
  key: string;
  value: unknown;
}

export interface FeatureFlagEntry {
  key: string;
  enabled: boolean;
}

export abstract class AppConfigRepository {
  abstract listConfig(): Promise<AppConfigEntry[]>;
  abstract listFeatureFlags(): Promise<FeatureFlagEntry[]>;
}
