import { Inject, Injectable, Logger, Module, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock, SystemClock } from '../common/clock';
import { JobLock, PgAdvisoryJobLock } from '../common/job-lock';
import type { Env } from '../config/env';
import { LibraryAdminService } from './library-admin.service';
import { AdminLibraryEventsController, LibraryEventsController } from './library-events.controller';
import { LibraryEventsService } from './library-events.service';
import { AdminLibraryController, LibraryController } from './library.controller';
import { LibraryService } from './library.service';

const LIBRARY_JOBS_ENABLED = Symbol('LIBRARY_JOBS_ENABLED');

/** Every minute: release unclaimed reservations, complete finished ones (K-033); event waiting lists (K-037). */
@Injectable()
export class LibraryJobsScheduler implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(LibraryJobsScheduler.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly library: LibraryService,
    private readonly events: LibraryEventsService,
    private readonly lock: JobLock,
    @Inject(LIBRARY_JOBS_ENABLED) private readonly enabled: boolean,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.enabled) return;
    this.timer = setInterval(() => void this.tick(), 60_000);
    this.timer.unref();
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async tick(): Promise<void> {
    try {
      await this.lock.runExclusive('library-housekeeping', async () => {
        await this.library.housekeeping();
        await this.events.housekeeping();
      });
    } catch (err) {
      this.logger.error(`Library housekeeping failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}

@Module({
  controllers: [LibraryController, AdminLibraryController, LibraryEventsController, AdminLibraryEventsController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: JobLock, useClass: PgAdvisoryJobLock },
    {
      provide: LIBRARY_JOBS_ENABLED,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        config.get('JOBS_ENABLED', { infer: true }) && config.get('NODE_ENV', { infer: true }) !== 'test',
    },
    LibraryService,
    LibraryAdminService,
    LibraryEventsService,
    LibraryJobsScheduler,
  ],
  exports: [LibraryService],
})
export class LibraryModule {}
