import { AppConfigEntry, AppConfigRepository, FeatureFlagEntry } from '../app-config.repositories';

export class InMemoryAppConfigRepository extends AppConfigRepository {
  config: AppConfigEntry[] = [];
  flags: FeatureFlagEntry[] = [];

  listConfig(): Promise<AppConfigEntry[]> {
    return Promise.resolve(this.config);
  }

  listFeatureFlags(): Promise<FeatureFlagEntry[]> {
    return Promise.resolve(this.flags);
  }
}
