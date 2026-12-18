import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { SatisfactionAdminController, VisitRatingController } from './satisfaction.controller';
import { SatisfactionService } from './satisfaction.service';

/** Visit satisfaction and the panel's satisfaction trend (K-115). */
@Module({
  controllers: [VisitRatingController, SatisfactionAdminController],
  providers: [{ provide: Clock, useClass: SystemClock }, SatisfactionService],
})
export class SatisfactionModule {}
