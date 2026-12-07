import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AppConfigEntry, AppConfigRepository, FeatureFlagEntry } from '../app-config.repositories';

@Injectable()
export class PrismaAppConfigRepository extends AppConfigRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  listConfig(): Promise<AppConfigEntry[]> {
    return this.prisma.appConfig.findMany({ select: { key: true, value: true } });
  }

  listFeatureFlags(): Promise<FeatureFlagEntry[]> {
    return this.prisma.featureFlag.findMany({ select: { key: true, enabled: true }, orderBy: { key: 'asc' } });
  }
}
