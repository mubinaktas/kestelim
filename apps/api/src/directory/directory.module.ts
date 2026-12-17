import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { AdminDirectoryController, DirectoryController } from './directory.controllers';
import { DirectoryService } from './directory.service';

/** Local business directory "Esnaf rehberi" (CLAUDE.md §6.7, docs/KARARLAR.md K-120). */
@Module({
  controllers: [DirectoryController, AdminDirectoryController],
  providers: [{ provide: Clock, useClass: SystemClock }, DirectoryService],
})
export class DirectoryModule {}
