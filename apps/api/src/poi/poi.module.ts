import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { AdminPoiController, PoiController } from './poi.controllers';
import { PoiService } from './poi.service';

/** Map and points of interest (CLAUDE.md §6.7, docs/KARARLAR.md K-084). */
@Module({
  controllers: [PoiController, AdminPoiController],
  providers: [{ provide: Clock, useClass: SystemClock }, PoiService],
})
export class PoiModule {}
