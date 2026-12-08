import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator';
import { TokenPairDto } from '../auth/auth.dto';

export class StaffLoginDto {
  @ApiProperty({ example: 'personel@example.org' })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(256)
  password!: string;
}

export class LoginStepDto {
  @ApiProperty({ enum: ['TOTP_SETUP', 'TOTP_VERIFY'] }) next!: 'TOTP_SETUP' | 'TOTP_VERIFY';
  @ApiProperty() challengeToken!: string;
  @ApiProperty({ example: 300 }) challengeExpiresIn!: number;
}

export class ChallengeDto {
  @ApiProperty()
  @IsString()
  @MaxLength(2048)
  challengeToken!: string;
}

export class TotpSetupDto {
  @ApiProperty({ description: 'Base32 secret for manual entry' }) secret!: string;
  @ApiProperty({ description: 'otpauth:// URL — render as a QR code in the panel' }) otpauthUrl!: string;
}

export class TotpCodeDto extends ChallengeDto {
  @ApiProperty({ example: '123456' })
  @Matches(/^\d{6}$/)
  code!: string;
}

export class SecondFactorDto extends ChallengeDto {
  @ApiPropertyOptional({ example: '123456' })
  @IsOptional()
  @Matches(/^\d{6}$/)
  code?: string;

  @ApiPropertyOptional({ example: 'abcde-fghij' })
  @IsOptional()
  @IsString()
  @Length(10, 16)
  recoveryCode?: string;
}

export class StaffSessionDto extends TokenPairDto {
  @ApiPropertyOptional({ description: 'Only after a recovery-code login' }) recoveryCodesLeft?: number;
}

export class ActivatedSessionDto extends TokenPairDto {
  @ApiProperty({ type: [String], description: 'Shown once; store them offline' }) recoveryCodes!: string[];
}

export class ChangePasswordDto {
  @ApiProperty() @IsString() @MaxLength(256) currentPassword!: string;
  @ApiProperty({ minLength: 12, maxLength: 128 }) @IsString() @MaxLength(256) newPassword!: string;
}

export class TotpConfirmDto {
  @ApiProperty({ example: '123456' })
  @Matches(/^\d{6}$/)
  code!: string;
}

export class RecoveryCodesDto {
  @ApiProperty({ type: [String] }) recoveryCodes!: string[];
}

export class StaffMeDto {
  @ApiProperty() id!: string;
  @ApiProperty() email!: string;
  @ApiProperty({ nullable: true, type: String }) fullName!: string | null;
  @ApiProperty() role!: string;
  @ApiProperty({ type: [String] }) unitIds!: string[];
  @ApiProperty() totpEnabled!: boolean;
  @ApiProperty({ description: 'Temporary password issued by an admin: the panel must force a change' }) mustChangePassword!: boolean;
  @ApiProperty() recoveryCodesLeft!: number;
}
