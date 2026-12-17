import { Body, Controller, HttpCode, HttpStatus, Ip, Post } from '@nestjs/common';
import { ApiAcceptedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CitizenAuth, CurrentPrincipal } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import {
  LoginResponseDto,
  RefreshTokenDto,
  RequestOtpDto,
  RequestOtpResponseDto,
  TokenPairDto,
  VerifyOtpDto,
} from './auth.dto';
import { AuthService, LoginResult } from './auth.service';
import { TokenPair } from './auth.types';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('otp/request')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiAcceptedResponse({ type: RequestOtpResponseDto })
  requestOtp(@Body() dto: RequestOtpDto, @Ip() ip: string): Promise<RequestOtpResponseDto> {
    return this.auth.requestOtp(dto.phone, ip || null, { token: dto.integrityToken, platform: dto.integrityPlatform });
  }

  @Post('otp/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: LoginResponseDto })
  verifyOtp(@Body() dto: VerifyOtpDto): Promise<LoginResult> {
    return this.auth.verifyOtp(dto.phone, dto.code, dto.device);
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

  /** CLAUDE.md §5.3 "Tüm cihazlardan çıkış": every citizen session of the caller ends (K-034). */
  @Post('logout-all')
  @CitizenAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Log out on every device: revokes all refresh tokens of the caller' })
  @ApiNoContentResponse()
  logoutAll(@CurrentPrincipal() p: Principal): Promise<void> {
    return this.auth.logoutAll(p.userId);
  }
}
