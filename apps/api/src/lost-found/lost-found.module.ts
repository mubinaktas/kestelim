import { Injectable, Module, OnModuleInit } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { CommunityMediaModule } from '../community-media/community-media.module';
import { JobRegistry } from '../jobs/job-registry';
import { HOUR_MS } from '../jobs/job.types';
import { AdminLostFoundController, LostFoundController, MyLostFoundController } from './lost-found.controllers';
import { LostFoundService } from './lost-found.service';

/** Hourly: expire old posts and delete photos of closed ones (K-088). */
@Injectable()
export class LostFoundJobs implements OnModuleInit {
  constructor(
    private readonly registry: JobRegistry,
    private readonly posts: LostFoundService,
  ) {}

  onModuleInit(): void {
    this.registry.register({ name: 'lost-found-sweep', everyMs: HOUR_MS, run: () => this.posts.sweep() });
  }
}

/** Lost & found board (CLAUDE.md §6.7, docs/KARARLAR.md K-088). */
@Module({
  imports: [CommunityMediaModule],
  controllers: [MyLostFoundController, LostFoundController, AdminLostFoundController],
  providers: [{ provide: Clock, useClass: SystemClock }, LostFoundService, LostFoundJobs],
})
export class LostFoundModule {}
