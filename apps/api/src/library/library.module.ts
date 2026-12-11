import { Injectable, Module, OnModuleInit } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { JobRegistry } from '../jobs/job-registry';
import { MINUTE_MS } from '../jobs/job.types';
import { LibraryAdminService } from './library-admin.service';
import { AdminLibraryEventsController, LibraryEventsController } from './library-events.controller';
import { LibraryEventsService } from './library-events.service';
import { AdminLibraryController, LibraryController } from './library.controller';
import { LibraryService } from './library.service';

/** Every minute: release unclaimed reservations, complete finished ones (K-033); event waiting lists (K-037). */
@Injectable()
export class LibraryJobs implements OnModuleInit {
  constructor(
    private readonly registry: JobRegistry,
    private readonly library: LibraryService,
    private readonly events: LibraryEventsService,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      name: 'library-housekeeping',
      everyMs: MINUTE_MS,
      run: async () => {
        await this.library.housekeeping();
        await this.events.housekeeping();
      },
    });
  }
}

@Module({
  controllers: [LibraryController, AdminLibraryController, LibraryEventsController, AdminLibraryEventsController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    LibraryService,
    LibraryAdminService,
    LibraryEventsService,
    LibraryJobs,
  ],
  exports: [LibraryService],
})
export class LibraryModule {}
