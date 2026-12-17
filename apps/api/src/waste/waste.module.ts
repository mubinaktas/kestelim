import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { AdminWasteController, WasteController } from './waste.controllers';
import { WasteService } from './waste.service';

/** Waste collection / street-cleaning days (CLAUDE.md §6.7, docs/KARARLAR.md K-085). */
@Module({
  controllers: [WasteController, AdminWasteController],
  providers: [{ provide: Clock, useClass: SystemClock }, WasteService],
})
export class WasteModule {}
