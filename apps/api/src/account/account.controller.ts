import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Patch, Post, Put, Req } from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CitizenAuth, CurrentPrincipal } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import { USER_LIMITS, UserRateLimit } from '../rate-limit/user-rate-limit';
import {
  DeviceRegisteredDto,
  KvkkConsentDto,
  NotificationSettingsDto,
  NotificationSettingsResponseDto,
  ProfileDto,
  RegisterDeviceDto,
  UpdateProfileDto,
} from './account.dto';
import { AccountService, Profile, RequestMeta } from './account.service';
import type { NotificationSettings } from './notification-settings';

function meta(req: Request): RequestMeta {
  return { ip: req.ip ?? null, userAgent: req.header('user-agent') ?? null };
}

@ApiTags('me')
@Controller()
@CitizenAuth()
export class AccountController {
  constructor(private readonly account: AccountService) {}

  @Get('me')
  @ApiOkResponse({ type: ProfileDto })
  me(@CurrentPrincipal() p: Principal): Promise<Profile> {
    return this.account.getProfile(p.userId);
  }

  @Patch('me')
  @ApiOkResponse({ type: ProfileDto })
  update(@CurrentPrincipal() p: Principal, @Body() dto: UpdateProfileDto): Promise<Profile> {
    return this.account.updateProfile(p.userId, dto);
  }

  @Post('me/kvkk-consent')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Accept the current KVKK notice (409 KVKK_VERSION_MISMATCH if outdated)' })
  @ApiOkResponse({ type: ProfileDto })
  consent(@CurrentPrincipal() p: Principal, @Body() dto: KvkkConsentDto, @Req() req: Request): Promise<Profile> {
    return this.account.acceptKvkk(p.userId, dto.version, meta(req));
  }

  @Get('me/notification-settings')
  @ApiOkResponse({ type: NotificationSettingsResponseDto })
  getSettings(@CurrentPrincipal() p: Principal): Promise<NotificationSettings> {
    return this.account.getNotificationSettings(p.userId);
  }

  @Put('me/notification-settings')
  @ApiOkResponse({ type: NotificationSettingsResponseDto })
  putSettings(@CurrentPrincipal() p: Principal, @Body() dto: NotificationSettingsDto): Promise<NotificationSettings> {
    return this.account.setNotificationSettings(p.userId, { ...dto });
  }

  @Post('devices')
  @UserRateLimit(USER_LIMITS.deviceRegistration)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Register / refresh this install and its push token' })
  @ApiOkResponse({ type: DeviceRegisteredDto })
  device(@CurrentPrincipal() p: Principal, @Body() dto: RegisterDeviceDto): Promise<{ id: string }> {
    return this.account.registerDevice(p.userId, {
      installationId: dto.installationId,
      platform: dto.platform,
      fcmToken: dto.fcmToken ?? null,
      appVersion: dto.appVersion ?? null,
      model: dto.model ?? null,
    });
  }

  @Get('me/export')
  @UserRateLimit(USER_LIMITS.dataExport)
  @ApiOperation({ summary: 'KVKK: download all personal data (JSON)' })
  @ApiOkResponse({ schema: { type: 'object' } })
  export(@CurrentPrincipal() p: Principal, @Req() req: Request): Promise<Record<string, unknown>> {
    return this.account.exportData(p.userId, meta(req));
  }

  @Delete('me')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'KVKK / store requirement: delete my account (logs out everywhere)' })
  @ApiNoContentResponse()
  remove(@CurrentPrincipal() p: Principal, @Req() req: Request): Promise<void> {
    return this.account.deleteAccount(p.userId, meta(req));
  }
}
