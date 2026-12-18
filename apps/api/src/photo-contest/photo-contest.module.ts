import { Injectable, Module, OnModuleInit } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { CommunityMediaModule } from '../community-media/community-media.module';
import { ContentCacheInvalidator, LoggingContentCacheInvalidator } from '../content-admin/content-cache';
import { JobRegistry } from '../jobs/job-registry';
import { HOUR_MS } from '../jobs/job.types';
import { AdminPhotoContestsController, PhotoContestParticipationController, PhotoContestsController } from './photo-contest.controllers';
import { PhotoContestService } from './photo-contest.service';

/** Hourly: delete photos of rejected / withdrawn entries (K-089). */
@Injectable()
export class PhotoContestJobs implements OnModuleInit {
  constructor(
    private readonly registry: JobRegistry,
    private readonly contests: PhotoContestService,
  ) {}

  onModuleInit(): void {
    this.registry.register({ name: 'photo-contest-sweep', everyMs: HOUR_MS, run: () => this.contests.sweep() });
  }
}

/** "Hemşehri Objektifi" photo contest (CLAUDE.md §7, docs/KARARLAR.md K-089). */
@Module({
  imports: [CommunityMediaModule],
  controllers: [PhotoContestsController, PhotoContestParticipationController, AdminPhotoContestsController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: ContentCacheInvalidator, useClass: LoggingContentCacheInvalidator },
    PhotoContestService,
    PhotoContestJobs,
  ],
})
export class PhotoContestModule {}
