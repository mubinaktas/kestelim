import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { AppConfigController } from './app-config.controller';
import { AppConfigRepository } from './app-config.repositories';
import { AppConfigService } from './app-config.service';
import { PrismaAppConfigRepository } from './prisma/prisma-app-config.repository';

@Module({
  controllers: [AppConfigController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: AppConfigRepository, useClass: PrismaAppConfigRepository },
    AppConfigService,
  ],
  exports: [AppConfigService],
})
export class AppConfigModule {}
