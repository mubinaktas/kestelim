import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { AdminObituariesController, ObituariesController } from './obituaries.controllers';
import { ObituariesService } from './obituaries.service';

/** Obituary notices infrastructure, off by default (CLAUDE.md §6.7, docs/KARARLAR.md K-121). */
@Module({
  controllers: [ObituariesController, AdminObituariesController],
  providers: [{ provide: Clock, useClass: SystemClock }, ObituariesService],
})
export class ObituariesModule {}
