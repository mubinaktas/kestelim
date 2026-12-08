import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, IsString, IsUUID, Length, Matches, MaxLength, ValidateIf } from 'class-validator';
import type { Platform } from '../auth/auth.types';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Ayşe Yılmaz', minLength: 2, maxLength: 100 })
  @IsOptional()
  @IsString()
  @Length(2, 100)
  @Matches(/^[\p{L}][\p{L}\s.'-]*$/u)
  fullName?: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true, description: 'null clears the neighborhood' })
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsUUID()
  neighborhoodId?: string | null;
}

export class KvkkConsentDto {
  @ApiProperty({ example: '1.0', description: 'The notice version the app showed to the user' })
  @IsString()
  @MaxLength(32)
  version!: string;
}

export class NotificationSettingsDto {
  @ApiProperty() @IsBoolean() appointmentReminders!: boolean;
  @ApiProperty() @IsBoolean() complaintUpdates!: boolean;
  @ApiProperty() @IsBoolean() announcements!: boolean;
  @ApiProperty() @IsBoolean() outages!: boolean;
  @ApiProperty() @IsBoolean() events!: boolean;
  @ApiProperty() @IsBoolean() marketDay!: boolean;
  @ApiProperty() @IsBoolean() pharmacyMorning!: boolean;
}

export class NotificationSettingsResponseDto extends NotificationSettingsDto {
  @ApiProperty({ description: 'Emergency alerts cannot be turned off', enum: [true] })
  emergency!: true;
}

export class RegisterDeviceDto {
  @ApiProperty({ description: 'Stable random id generated once per app install' })
  @IsString()
  @Length(8, 64)
  installationId!: string;

  @ApiProperty({ enum: ['ANDROID', 'IOS', 'WEB'] })
  @IsIn(['ANDROID', 'IOS', 'WEB'])
  platform!: Platform;

  @ApiPropertyOptional({ nullable: true, description: 'FCM registration token; null when push is off' })
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @MaxLength(4096)
  fcmToken?: string | null;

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
}

export class DeviceRegisteredDto {
  @ApiProperty() id!: string;
}

class NeighborhoodRefDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
}

class KvkkStatusDto {
  @ApiProperty({ example: '1.0' }) currentVersion!: string;
  @ApiProperty({ nullable: true, type: String }) acceptedVersion!: string | null;
  @ApiProperty({ nullable: true, type: String }) acceptedAt!: string | null;
  @ApiProperty() consentRequired!: boolean;
}

export class ProfileDto {
  @ApiProperty() id!: string;
  @ApiProperty({ nullable: true, type: String, example: '+905321234567' }) phone!: string | null;
  @ApiProperty({ nullable: true, type: String }) fullName!: string | null;
  @ApiProperty({ nullable: true, type: NeighborhoodRefDto }) neighborhood!: NeighborhoodRefDto | null;
  @ApiProperty({ type: KvkkStatusDto }) kvkk!: KvkkStatusDto;
  @ApiProperty({ type: NotificationSettingsResponseDto }) notificationSettings!: NotificationSettingsResponseDto;
  @ApiProperty() createdAt!: string;
}
