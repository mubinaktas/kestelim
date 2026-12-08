import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PushAudience, PushCampaignStatus, PushCategory } from '../../generated/prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
} from 'class-validator';

/** Screens the app can open from a push (deep link). Never carries personal data. */
export const PUSH_LINK_TYPES = ['announcement', 'event', 'market', 'pharmacy', 'appointments', 'emergency'] as const;

export class CampaignTargetDto {
  @ApiProperty({ enum: PushCategory, description: 'Decides which notification setting gates delivery (K-029)' })
  @IsEnum(PushCategory)
  category!: PushCategory;

  @ApiProperty({ enum: PushAudience }) @IsEnum(PushAudience) audience!: PushAudience;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsUUID('all', { each: true })
  neighborhoodIds?: string[];

  @ApiPropertyOptional({ type: [String], description: 'audience=USERS; at most 1000 people' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(1000)
  @IsUUID('all', { each: true })
  userIds?: string[];

  @ApiPropertyOptional() @IsOptional() @IsUUID() unitId?: string;
  @ApiPropertyOptional({ description: 'audience=UNIT_APPOINTMENTS: appointments starting from' }) @IsOptional() @IsDateString() windowFrom?: string;
  @ApiPropertyOptional({ description: 'audience=UNIT_APPOINTMENTS: appointments starting before' }) @IsOptional() @IsDateString() windowTo?: string;
}

export class CreateCampaignDto extends CampaignTargetDto {
  /** Lock-screen limits: longer texts are cut off on most phones. */
  @ApiProperty({ maxLength: 65 }) @IsString() @Length(3, 65) title!: string;
  @ApiProperty({ maxLength: 240 }) @IsString() @Length(3, 240) body!: string;
  @ApiPropertyOptional({ enum: PUSH_LINK_TYPES }) @IsOptional() @IsIn(PUSH_LINK_TYPES) linkType?: (typeof PUSH_LINK_TYPES)[number];
  @ApiPropertyOptional() @IsOptional() @IsUUID() linkId?: string;
  @ApiPropertyOptional({ description: 'Omit to send now; at most 30 days ahead' }) @IsOptional() @IsDateString() scheduledAt?: string;
}

export class ListCampaignsQueryDto {
  @ApiPropertyOptional({ enum: PushCampaignStatus }) @IsOptional() @IsEnum(PushCampaignStatus) status?: PushCampaignStatus;
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @ApiPropertyOptional({ default: 20 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize?: number;
}
