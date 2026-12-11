import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock, SystemClock } from '../../common/clock';
import type { Env } from '../../config/env';
import { PushCampaignController } from './push-campaign.controller';
import { CAMPAIGN_JOBS_ENABLED, PushCampaignScheduler } from './push-campaign.scheduler';
import { CAMPAIGN_KICK_ON_CREATE, PushCampaignService } from './push-campaign.service';

const jobsOn = (config: ConfigService<Env, true>) =>
  config.get('JOBS_ENABLED', { infer: true }) && config.get('NODE_ENV', { infer: true }) !== 'test';

@Module({
  controllers: [PushCampaignController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: CAMPAIGN_JOBS_ENABLED, inject: [ConfigService], useFactory: jobsOn },
    { provide: CAMPAIGN_KICK_ON_CREATE, inject: [ConfigService], useFactory: jobsOn },
    PushCampaignService,
    PushCampaignScheduler,
  ],
  exports: [PushCampaignService],
})
export class PushCampaignsModule {}
