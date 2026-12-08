import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Audit } from '../../audit/audit.interceptor';
import { CurrentPrincipal, StaffAuth } from '../../authz/auth.decorators';
import type { Principal } from '../../authz/principal';
import { CAMPAIGN_ROLES } from './campaign-rules';
import { CampaignTargetDto, CreateCampaignDto, ListCampaignsQueryDto } from './campaign.dto';
import { PushCampaignService } from './push-campaign.service';

/** Notification centre (CLAUDE.md §8.1, docs/KARARLAR.md K-036). */
@ApiTags('admin-notifications')
@Controller('admin/notifications')
export class PushCampaignController {
  constructor(private readonly campaigns: PushCampaignService) {}

  @Post('preview')
  @HttpCode(HttpStatus.OK)
  @StaffAuth(CAMPAIGN_ROLES)
  @ApiOperation({ summary: 'How many people/devices a campaign would reach, and how many opted out' })
  preview(@CurrentPrincipal() p: Principal, @Body() dto: CampaignTargetDto) {
    return this.campaigns.preview(p, dto);
  }

  @Post()
  @StaffAuth(CAMPAIGN_ROLES)
  @Audit({ action: 'PUSH_CAMPAIGN_CREATED', entity: 'push_campaign' })
  @ApiOperation({ summary: 'Send now or schedule a targeted push' })
  create(@CurrentPrincipal() p: Principal, @Body() dto: CreateCampaignDto) {
    return this.campaigns.create(p, dto);
  }

  @Get()
  @StaffAuth(CAMPAIGN_ROLES)
  list(@CurrentPrincipal() p: Principal, @Query() q: ListCampaignsQueryDto) {
    return this.campaigns.list(p, q);
  }

  @Get(':id')
  @StaffAuth(CAMPAIGN_ROLES)
  @ApiOperation({ summary: 'Campaign with its delivery report' })
  get(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string) {
    return this.campaigns.get(p, id);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @StaffAuth(CAMPAIGN_ROLES)
  @Audit({ action: 'PUSH_CAMPAIGN_CANCELLED', entity: 'push_campaign', idParam: 'id', includeBody: false })
  @ApiOperation({ summary: 'Cancel a scheduled campaign or stop one that is sending' })
  cancel(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string) {
    return this.campaigns.cancel(p, id);
  }
}
