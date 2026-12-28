import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { AdminAppContentController, AppContentController } from './app-content.controllers';
import { AppContentService } from './app-content.service';

/** The citizen app's own content, editable in the panel (docs/KARARLAR.md K-276). */
@Module({
  controllers: [AppContentController, AdminAppContentController],
  providers: [{ provide: Clock, useClass: SystemClock }, AppContentService],
})
export class AppContentModule {}
