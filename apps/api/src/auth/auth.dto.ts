import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length, Matches, MaxLength, ValidateNested } from 'class-validator';
import type { Platform } from './auth.types';

export class RequestOtpDto {
  @ApiProperty({ example: '0532 123 45 67', description: 'Turkish mobile number in any common format' })
  @IsString()
  @MaxLength(32)
  phone!: string;
}

export class RequestOtpResponseDto {
  @ApiProperty({ example: '+905321234567' })
  phone!: string;

  @ApiProperty({ example: 300 })
  expiresInSeconds!: number;
}

export class DeviceInfoDto {
  @ApiProperty({ description: 'Stable random id generated once per app install' })
  @IsString()
  @Length(8, 64)
  installationId!: string;

  @ApiProperty({ enum: ['ANDROID', 'IOS', 'WEB'] })
  @IsIn(['ANDROID', 'IOS', 'WEB'])
  platform!: Platform;

  @ApiPropertyOptional({ example: '0.1.0' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  appVersion?: string;

  @ApiPropertyOptional({ example: 'Pixel 7' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  model?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(4096)
  fcmToken?: string;
}

export class VerifyOtpDto {
  @ApiProperty({ example: '0532 123 45 67' })
  @IsString()
  @MaxLength(32)
  phone!: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Matches(/^\d{6}$/)
  code!: string;

  @ApiProperty({ type: DeviceInfoDto })
  @ValidateNested()
  @Type(() => DeviceInfoDto)
  device!: DeviceInfoDto;
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  @Length(20, 200)
  refreshToken!: string;
}

export class TokenPairDto {
  @ApiProperty()
  accessToken!: string;

  @ApiProperty({ example: 900 })
  accessTokenExpiresIn!: number;

  @ApiProperty()
  refreshToken!: string;

  @ApiProperty({ example: '2027-01-06T08:00:00.000Z' })
  refreshTokenExpiresAt!: string;
}

export class LoginUserDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  isNewUser!: boolean;

  @ApiProperty()
  kvkkConsentRequired!: boolean;
}

export class LoginResponseDto extends TokenPairDto {
  @ApiProperty({ type: LoginUserDto })
  user!: LoginUserDto;
}
