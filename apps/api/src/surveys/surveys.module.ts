import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { AdminSurveysController, SurveysController, SurveyVotesController } from './surveys.controllers';
import { SurveysService } from './surveys.service';

/** Citizen surveys (CLAUDE.md §6.7, docs/KARARLAR.md K-087). */
@Module({
  controllers: [SurveyVotesController, SurveysController, AdminSurveysController],
  providers: [{ provide: Clock, useClass: SystemClock }, SurveysService],
})
export class SurveysModule {}
