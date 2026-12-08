import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { RefreshTokenDto, TokenPairDto } from '../auth/auth.dto';
import { TokenPair } from '../auth/auth.types';
import type { RequestMeta } from '../audit/audit.types';
import { ReqMeta } from '../common/request-meta.decorator';
import {
  StaffEnrollConfirmDto,
  StaffEnrollStartDto,
  StaffEnrollStartResponseDto,
  StaffLoginDto,
  StaffLoginResponseDto,
  StaffMfaChallengeDto,
  StaffProfileDto,
  StaffTotpLoginDto,
} from './staff-auth.dto';
import { StaffAuthService } from './staff-auth.service';
import { CurrentStaff, StaffGuard, StaffPrincipal } from './staff.guard';
import { StaffLoginResult, StaffProfile } from './staff.types';

/** Staff panel sign-in (CLAUDE.md §8.2). Separate from the citizen /auth routes and token scope. */
@ApiTags('admin-auth')
@Controller('admin/auth')
export class StaffAuthController {
  constructor(private readonly staffAuth: StaffAuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: StaffMfaChallengeDto })
  login(@Body() dto: StaffLoginDto, @ReqMeta() meta: RequestMeta): Promise<StaffMfaChallengeDto> {
    return this.staffAuth.login(dto.email, dto.password, meta);
  }

  @Post('login/totp')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: StaffLoginResponseDto })
  loginTotp(@Body() dto: StaffTotpLoginDto, @ReqMeta() meta: RequestMeta): Promise<StaffLoginResult> {
    return this.staffAuth.verifyCode(dto.mfaToken, dto.code, meta);
  }

  @Post('enroll')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: StaffEnrollStartResponseDto })
  enroll(@Body() dto: StaffEnrollStartDto): Promise<StaffEnrollStartResponseDto> {
    return this.staffAuth.startEnrollment(dto.token);
  }

  @Post('enroll/confirm')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: StaffLoginResponseDto })
  enrollConfirm(@Body() dto: StaffEnrollConfirmDto, @ReqMeta() meta: RequestMeta): Promise<StaffLoginResult> {
    return this.staffAuth.completeEnrollment(dto.token, dto.password, dto.code, meta);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: TokenPairDto })
  refresh(@Body() dto: RefreshTokenDto): Promise<TokenPair> {
    return this.staffAuth.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  logout(@Body() dto: RefreshTokenDto): Promise<void> {
    return this.staffAuth.logout(dto.refreshToken);
  }

  @Get('me')
  @UseGuards(StaffGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ type: StaffProfileDto })
  me(@CurrentStaff() staff: StaffPrincipal): Promise<StaffProfile> {
    return this.staffAuth.profile(staff.id);
  }
}
