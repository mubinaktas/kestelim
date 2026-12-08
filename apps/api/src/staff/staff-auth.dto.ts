import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Length, Matches, MaxLength } from 'class-validator';
import { TokenPairDto } from '../auth/auth.dto';
import { USER_ROLES } from '../auth/auth.types';
import type { Role } from '../auth/auth.types';

export class StaffLoginDto {
  @ApiProperty({ example: 'personel@example.test' })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(256)
  password!: string;
}

export class StaffMfaChallengeDto {
  @ApiProperty({ description: 'Short-lived token for the code step; not a session' })
  mfaToken!: string;

  @ApiProperty({ example: 300 })
  mfaExpiresIn!: number;
}

export class StaffTotpLoginDto {
  @ApiProperty()
  @IsString()
  @MaxLength(2048)
  mfaToken!: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Matches(/^\d{6}$/)
  code!: string;
}

export class StaffEnrollStartDto {
  @ApiProperty({ description: 'One-time token from the invitation link' })
  @IsString()
  @Length(20, 128)
  token!: string;
}

export class StaffEnrollStartResponseDto {
  @ApiProperty()
  email!: string;

  @ApiProperty({ description: 'Base32 seed, for typing into the app if the QR cannot be scanned' })
  secret!: string;

  @ApiProperty({ example: 'otpauth://totp/KESTELIM%3A...' })
  otpauthUri!: string;
}

export class StaffEnrollConfirmDto extends StaffEnrollStartDto {
  @ApiProperty({ minLength: 12, maxLength: 128 })
  @IsString()
  @MaxLength(256)
  password!: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Matches(/^\d{6}$/)
  code!: string;
}

export class StaffProfileDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty({ nullable: true, type: String })
  fullName!: string | null;

  @ApiProperty({ enum: USER_ROLES })
  role!: Role;
}

export class StaffLoginResponseDto extends TokenPairDto {
  @ApiProperty({ type: StaffProfileDto })
  staff!: StaffProfileDto;
}
