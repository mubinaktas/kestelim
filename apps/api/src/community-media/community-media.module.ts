import { Injectable, Module, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AlertNotifier, LogAlertNotifier } from '../common/alert-notifier';
import { Clock, SystemClock } from '../common/clock';
import { MediaProcessingService } from '../complaints/media/media-processing.service';
import { ClamdVirusScanner, NoVirusScanner, VirusScanner } from '../complaints/media/virus-scanner';
import type { Env } from '../config/env';
import { JobRegistry } from '../jobs/job-registry';
import { MINUTE_MS } from '../jobs/job.types';
import { ObjectStorage } from '../storage/object-storage';
import { CommunityMediaScanRepository } from './community-media-scan.repository';
import { CommunityMediaService } from './community-media.service';

const COMMUNITY_MEDIA_PROCESSOR = Symbol('COMMUNITY_MEDIA_PROCESSOR');

@Injectable()
class CommunityMediaJobs implements OnModuleInit {
  constructor(
    private readonly registry: JobRegistry,
    private readonly processor: MediaProcessingService,
  ) {}

  onModuleInit(): void {
    this.registry.register({ name: 'community-media-scan', everyMs: MINUTE_MS, run: () => this.processor.sweep() });
  }
}

/** Photos for lost & found and the photo contest, with the same virus scan / thumbnail job as complaints (K-088). */
@Module({
  providers: [
    { provide: Clock, useClass: SystemClock },
    CommunityMediaService,
    CommunityMediaScanRepository,
    {
      provide: VirusScanner,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): VirusScanner => {
        const host = config.get('CLAMAV_HOST', { infer: true });
        if (!host) return new NoVirusScanner();
        return new ClamdVirusScanner({
          host,
          port: config.get('CLAMAV_PORT', { infer: true }),
          timeoutMs: config.get('CLAMAV_TIMEOUT_MS', { infer: true }),
        });
      },
    },
    { provide: AlertNotifier, useClass: LogAlertNotifier },
    {
      provide: COMMUNITY_MEDIA_PROCESSOR,
      inject: [CommunityMediaScanRepository, ObjectStorage, VirusScanner, AlertNotifier, Clock],
      useFactory: (repo: CommunityMediaScanRepository, storage: ObjectStorage, scanner: VirusScanner, alerts: AlertNotifier, clock: Clock) =>
        new MediaProcessingService(repo, storage, scanner, alerts, clock),
    },
    {
      provide: CommunityMediaJobs,
      inject: [JobRegistry, COMMUNITY_MEDIA_PROCESSOR],
      useFactory: (registry: JobRegistry, processor: MediaProcessingService) => new CommunityMediaJobs(registry, processor),
    },
  ],
  exports: [CommunityMediaService],
})
export class CommunityMediaModule {}
