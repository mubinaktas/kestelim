import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, Matches, ValidateIf } from 'class-validator';

export class AppConfigQueryDto {
  @ApiPropertyOptional({ enum: ['ANDROID', 'IOS'], description: 'Send together with version to get client.updateRequired' })
  @ValidateIf((o: AppConfigQueryDto) => o.version !== undefined || o.platform !== undefined)
  @IsIn(['ANDROID', 'IOS'])
  platform?: 'ANDROID' | 'IOS';

  @ApiPropertyOptional({ example: '0.1.0', description: 'App version as MAJOR.MINOR.PATCH' })
  @ValidateIf((o: AppConfigQueryDto) => o.version !== undefined || o.platform !== undefined)
  @Matches(/^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/)
  version?: string;
}

export class PlatformVersionsDto {
  @ApiProperty({ nullable: true, type: String, example: '0.1.0' }) min!: string | null;
  @ApiProperty({ nullable: true, type: String, example: '0.2.0' }) latest!: string | null;
}

export class VersionsDto {
  @ApiProperty({ type: PlatformVersionsDto }) android!: PlatformVersionsDto;
  @ApiProperty({ type: PlatformVersionsDto }) ios!: PlatformVersionsDto;
}

export class MaintenanceDto {
  @ApiProperty() enabled!: boolean;
  @ApiProperty({ nullable: true, type: String, description: 'Turkish text shown on the maintenance screen' })
  message!: string | null;
}

export class ClientVersionStatusDto {
  @ApiProperty({ enum: ['ANDROID', 'IOS'] }) platform!: string;
  @ApiProperty() version!: string;
  @ApiProperty({ description: 'Blocking "update required" screen' }) updateRequired!: boolean;
  @ApiProperty({ description: 'Dismissible "update available" hint' }) updateAvailable!: boolean;
}

export class AppConfigDto {
  @ApiProperty({ type: VersionsDto }) versions!: VersionsDto;
  @ApiProperty({ type: MaintenanceDto }) maintenance!: MaintenanceDto;
  @ApiProperty({ type: 'object', additionalProperties: { type: 'boolean' }, example: { library_booking: false } })
  features!: Record<string, boolean>;
  @ApiProperty({ nullable: true, type: ClientVersionStatusDto }) client!: ClientVersionStatusDto | null;
  @ApiProperty({ format: 'date-time' }) serverTime!: string;
}
