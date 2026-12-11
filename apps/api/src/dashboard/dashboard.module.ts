import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  controllers: [DashboardController],
  providers: [{ provide: Clock, useClass: SystemClock }, DashboardService],
})
export class DashboardModule {}
