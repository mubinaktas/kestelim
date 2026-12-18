import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { RefreshTokenDto, TokenPairDto } from '../auth/auth.dto';
import type { TokenPair } from '../auth/auth.types';
import { CurrentPrincipal, StaffAuth } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import {
  ActivatedSessionDto,
  ChallengeDto,
  ChangePasswordDto,
  LoginStepDto,
  RecoveryCodesDto,
  SecondFactorDto,
  StaffLoginDto,
  StaffMeDto,
  StaffSessionDto,
  TotpCodeDto,
  TotpConfirmDto,
  TotpSetupDto,
} from './staff-auth.dto';
import { LoginStep, RequestMeta, StaffAuthService } from './staff-auth.service';

function meta(req: Request): RequestMeta {
  return { ip: req.ip ?? null, userAgent: req.header('user-agent') ?? null };
}

/** Panel authentication (CLAUDE.md §8.2). Separate from citizen /auth; staff tokens only work on /admin. */
@ApiTags('admin-auth')
@Controller('admin/auth')
export class StaffAuthController {
  constructor(private readonly auth: StaffAuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Step 1: e-mail + password → challenge (TOTP setup on first login, else TOTP code)' })
  @ApiOkResponse({ type: LoginStepDto })
  login(@Body() dto: StaffLoginDto, @Req() req: Request): Promise<LoginStep> {
    return this.auth.login(dto.email, dto.password, meta(req));
  }

  @Post('totp/setup')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'First login: get the authenticator secret / otpauth URL' })
  @ApiOkResponse({ type: TotpSetupDto })
  setup(@Body() dto: ChallengeDto): Promise<TotpSetupDto> {
    return this.auth.beginTotpSetup(dto.challengeToken);
  }

  @Post('totp/activate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'First login: confirm a code → 2FA on, recovery codes (shown once), session' })
  @ApiOkResponse({ type: ActivatedSessionDto })
  activate(@Body() dto: TotpCodeDto, @Req() req: Request): Promise<ActivatedSessionDto> {
    return this.auth.activateTotp(dto.challengeToken, dto.code, meta(req));
  }

  @Post('totp/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Step 2: TOTP code (or one recovery code) → session' })
  @ApiOkResponse({ type: StaffSessionDto })
  verify(@Body() dto: SecondFactorDto, @Req() req: Request): Promise<StaffSessionDto> {
    return this.auth.verifySecondFactor(dto.challengeToken, { code: dto.code, recoveryCode: dto.recoveryCode }, meta(req));
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: TokenPairDto })
  refresh(@Body() dto: RefreshTokenDto): Promise<TokenPair> {
    return this.auth.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  logout(@Body() dto: RefreshTokenDto): Promise<void> {
    return this.auth.logout(dto.refreshToken);
  }

  @Get('me')
  @StaffAuth([], { allowPendingPasswordChange: true })
  @ApiOkResponse({ type: StaffMeDto })
  me(@CurrentPrincipal() p: Principal): Promise<StaffMeDto> {
    return this.auth.me(p.userId, p.unitIds);
  }

  @Post('password')
  @StaffAuth([], { allowPendingPasswordChange: true })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Change password; every panel session (this one too) is logged out' })
  @ApiNoContentResponse()
  changePassword(@CurrentPrincipal() p: Principal, @Body() dto: ChangePasswordDto, @Req() req: Request): Promise<void> {
    return this.auth.changePassword(p.userId, dto.currentPassword, dto.newPassword, meta(req));
  }

  @Post('totp/recovery-codes')
  @StaffAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'New recovery codes (old ones stop working); needs a current TOTP code' })
  @ApiOkResponse({ type: RecoveryCodesDto })
  recoveryCodes(@CurrentPrincipal() p: Principal, @Body() dto: TotpConfirmDto, @Req() req: Request): Promise<RecoveryCodesDto> {
    return this.auth.regenerateRecoveryCodes(p.userId, dto.code, meta(req));
  }
}
