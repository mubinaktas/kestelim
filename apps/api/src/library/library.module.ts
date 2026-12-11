import { Injectable, Module, OnModuleInit } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { JobRegistry } from '../jobs/job-registry';
import { MINUTE_MS } from '../jobs/job.types';
import { LibraryAdminService } from './library-admin.service';
import { AdminLibraryController, LibraryController } from './library.controller';
import { LibraryService } from './library.service';

/** Every minute: release unclaimed reservations, complete finished ones (K-033). */
@Injectable()
export class LibraryJobs implements OnModuleInit {
  constructor(
    private readonly registry: JobRegistry,
    private readonly library: LibraryService,
  ) {}

  onModuleInit(): void {
    this.registry.register({ name: 'library-housekeeping', everyMs: MINUTE_MS, run: () => this.library.housekeeping() });
  }
}

@Module({
  controllers: [LibraryController, AdminLibraryController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    LibraryService,
    LibraryAdminService,
    LibraryJobs,
  ],
  exports: [LibraryService],
})
export class LibraryModule {}
